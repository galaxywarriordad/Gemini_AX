import express from 'express';
import {
  buildEdrPositionUrl,
  extractTimeSeriesFromCoverageJson,
  fetchEdrJson,
} from './edr-client.mjs';
import {
  getPressureTrend3h,
  getVisibilityFlag,
  getWeatherDisplay,
  msToKnots,
} from './weather-codes.mjs';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MET_OFFICE_API_KEY = process.env.MET_OFFICE_API_KEY;
const EDR_BASE_URL =
  process.env.MET_OFFICE_EDR_BASE_URL ||
  'https://data.hub.api.metoffice.gov.uk/mo-blended-prob-forecast-feature-svc/2.0.0';

const ROUTINE_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MINUTES || 30) * 60 * 1000;
const HAZARD_RESERVE = Number(process.env.HAZARD_RESERVE_REQUESTS || 7);
const AI_INTERVAL_MS = Number(process.env.AI_SPARE_POLL_MINUTES || 15) * 60 * 1000;
// Conservative daily cap guard (adjust to match your DataHub plan allowance)
const DAILY_QUOTA_CAP = Number(process.env.DAILY_QUOTA_CAP || 55);

const DEFAULT_MARINE_PARAMS = [
  'windSpeed10m',
  'windFromDirection10mMean',
  'windSpeedOfGust10mMaximumPt01h',
  'probabilityOfWindSpeedAboveThreshold10m',
  'probabilityOfWindSpeedOfGustAboveThreshold10mMaximumPt01H',
  'airPressureAtSeaLevel',
  'visibilityInAir1p5m',
  'rainfallRate',
  'weatherCodeMode1hourPt01h',
];

const forecastCache = new Map(); // key -> { fetchedAt, payload }
let lastAiPollAt = 0;

// Daily quota tracker resetting at 00:00 UTC
const quotaState = {
  dayUtc: currentUtcDay(),
  usedToday: 0,
};

function currentUtcDay() {
  return new Date().toISOString().slice(0, 10);
}

function syncUtcDay() {
  const today = currentUtcDay();
  if (quotaState.dayUtc !== today) {
    quotaState.dayUtc = today;
    quotaState.usedToday = 0;
  }
}

function remainingQuota() {
  syncUtcDay();
  return Math.max(0, DAILY_QUOTA_CAP - quotaState.usedToday);
}

function canSpendRequest(lane) {
  const rem = remainingQuota();
  if (rem <= 0) return { allowed: false, reason: 'Daily quota exhausted (00:00 UTC reset)' };

  if (lane === 'hazard') {
    // Hazard lane is allowed to dip into the reserved 7 calls
    return { allowed: true, reason: 'Hazard/changing-weather reserve permitted' };
  }

  // Routine and AI lanes must leave HAZARD_RESERVE untouched
  const nonReserveBudget = Math.max(0, rem - HAZARD_RESERVE);
  if (nonReserveBudget <= 0) {
    return {
      allowed: false,
      reason: `Protected ${HAZARD_RESERVE}-request hazard reserve`,
    };
  }

  if (lane === 'ai') {
    const elapsed = Date.now() - lastAiPollAt;
    if (elapsed < AI_INTERVAL_MS) {
      return {
        allowed: false,
        reason: `AI 15m cadence active (${Math.ceil((AI_INTERVAL_MS - elapsed) / 1000)}s left)`,
      };
    }
    if (nonReserveBudget < 2) {
      return {
        allowed: false,
        reason: 'Insufficient spare quota beyond routine + hazard reserve',
      };
    }
  }

  return { allowed: true, reason: 'Within budget' };
}

function parseCoords(rawLat, rawLon) {
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return {
    lat: +lat.toFixed(4),
    lon: +lon.toFixed(4),
    bucketKey: `${lat.toFixed(2)},${lon.toFixed(2)}`,
  };
}

function pickSeries(covJson, keys) {
  for (const key of keys) {
    const rows = extractTimeSeriesFromCoverageJson(covJson, key, '50');
    if (Array.isArray(rows) && rows.length > 0) return rows;
  }
  return [];
}

function toTimeValueMap(series) {
  const map = new Map();
  if (!Array.isArray(series)) return map;
  for (const row of series) {
    if (row && typeof row.time === 'string') {
      map.set(row.time, row.value ?? null);
    }
  }
  return map;
}

function isWeatherChangingOrDangerous(hourlyRows) {
  if (!Array.isArray(hourlyRows) || hourlyRows.length === 0) return false;
  const now = hourlyRows[0];
  const wind = now.windKn ?? 0;
  const gust = now.gustKn ?? 0;
  const visWarn = Boolean(now.visibilityFlag?.warn);
  const fallingFast = (now.pressureTrend?.deltaHpa ?? 0) <= -2.0;
  const severeWx = [13, 14, 15, 28, 29, 30].includes(Number(now.weatherCode));
  return wind >= 22 || gust >= 28 || visWarn || fallingFast || severeWx;
}

async function resolveCollectionAndInstance(apiKey) {
  if (process.env.MET_OFFICE_COLLECTION && process.env.MET_OFFICE_INSTANCE) {
    return {
      collection: process.env.MET_OFFICE_COLLECTION,
      instance: process.env.MET_OFFICE_INSTANCE,
    };
  }

  const cleanBase = EDR_BASE_URL.replace(/\/+$/, '');
  const preferredCol = process.env.MET_OFFICE_COLLECTION;

  let chosenColId = preferredCol;
  if (!chosenColId) {
    const colsRes = await fetchEdrJson({ url: `${cleanBase}/collections`, apiKey });
    const collections = Array.isArray(colsRes.data?.collections) ? colsRes.data.collections : [];
    const chosenCol =
      collections.find((c) => /global-spot|spot|blended/i.test(String(c?.id || ''))) ||
      collections[0];
    if (!chosenCol?.id) {
      throw new Error('No collections returned by Met Office EDR /collections');
    }
    chosenColId = String(chosenCol.id);
  }

  if (process.env.MET_OFFICE_INSTANCE) {
    return { collection: chosenColId, instance: process.env.MET_OFFICE_INSTANCE };
  }

  const instUrl = `${cleanBase}/collections/${encodeURIComponent(chosenColId)}/instances`;
  const instRes = await fetchEdrJson({ url: instUrl, apiKey });
  const instances = Array.isArray(instRes.data?.instances) ? instRes.data.instances : [];
  const chosenInst =
    instances.find((inst) => String(inst?.id || '') === 'blended') ||
    instances[instances.length - 1] ||
    instances[0];

  if (!chosenInst?.id) {
    throw new Error(`No instances found for collection ${chosenColId}`);
  }

  return { collection: chosenColId, instance: String(chosenInst.id) };
}

function normalizeEdrCoverage(covJson) {
  const windSeries = pickSeries(covJson, ['windSpeed10m', 'windSpeed10mMeanPt24h']);
  const dirSeries = pickSeries(covJson, ['windFromDirection10mMean']);
  const gustSeries = pickSeries(covJson, [
    'windSpeedOfGust10mMaximumPt01h',
    'windSpeedOfGust10mMaximumPt03h',
    'windSpeedOfGust10mMaximumPt24h',
  ]);
  const windProbSeries = pickSeries(covJson, [
    'probabilityOfWindSpeedAboveThreshold10m',
    'probabilityOfWindSpeedAboveThreshold10mMeanPt24H',
  ]);
  const gustProbSeries = pickSeries(covJson, [
    'probabilityOfWindSpeedOfGustAboveThreshold10mMaximumPt01H',
    'probabilityOfWindSpeedOfGustAboveThreshold10mMaximumPt03H',
    'probabilityOfWindSpeedOfGustAboveThreshold10mMaximumPt24H',
  ]);
  const mslpSeries = pickSeries(covJson, [
    'airPressureAtSeaLevel',
    'probabilityOfAirPressureAtSeaLevelAboveThreshold',
  ]);
  const visSeries = pickSeries(covJson, [
    'visibilityInAir1p5m',
    'probabilityOfVisibilityInAirBelowThreshold1p5m',
  ]);
  const rainSeries = pickSeries(covJson, [
    'rainfallRate',
    'thicknessOfRainfallAmountSumPt01h',
  ]);
  const codeSeries = pickSeries(covJson, [
    'weatherCodeMode1hourPt01h',
    'weatherCodePt01h',
  ]);

  const baseAxis =
    windSeries.length > 0
      ? windSeries
      : mslpSeries.length > 0
      ? mslpSeries
      : gustSeries.length > 0
      ? gustSeries
      : codeSeries;

  const dirMap = toTimeValueMap(dirSeries);
  const gustMap = toTimeValueMap(gustSeries);
  const windProbMap = toTimeValueMap(windProbSeries);
  const gustProbMap = toTimeValueMap(gustProbSeries);
  const mslpMap = toTimeValueMap(mslpSeries);
  const visMap = toTimeValueMap(visSeries);
  const rainMap = toTimeValueMap(rainSeries);
  const codeMap = toTimeValueMap(codeSeries);

  const slicedAxis = baseAxis.slice(0, 12);

  const mslpBySliceIndex = slicedAxis.map((pt) => {
    const raw = mslpMap.get(pt.time);
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
    return +(raw > 2000 ? raw / 100 : raw).toFixed(1);
  });

  return slicedAxis.map((pt, idx) => {
    const rawCode = codeMap.get(pt.time) ?? null;
    const wx = getWeatherDisplay(rawCode);
    const windKn = msToKnots(pt.value);
    const gustKn = msToKnots(gustMap.get(pt.time) ?? null);
    const mslpHpa = mslpBySliceIndex[idx];
    const prev3h = idx >= 3 ? mslpBySliceIndex[idx - 3] : mslpBySliceIndex[0];
    const pressureTrend =
      typeof mslpHpa === 'number' && typeof prev3h === 'number'
        ? getPressureTrend3h([prev3h, mslpHpa], mslpHpa)
        : { deltaHpa: 0, arrow: '→', label: 'STEADY' };
    const visibilityFlag = getVisibilityFlag(visMap.get(pt.time) ?? null);
    const rainRaw = rainMap.get(pt.time);
    const precipMm =
      typeof rainRaw === 'number' && Number.isFinite(rainRaw)
        ? +(rainRaw < 0.05 ? rainRaw * 3600 : rainRaw).toFixed(1)
        : 0;

    return {
      time: pt.time,
      weatherCode: rawCode,
      emoji: wx.emoji,
      weather: wx.label,
      windKn,
      gustKn,
      windDirDeg: dirMap.get(pt.time) ?? null,
      windProb: windProbMap.get(pt.time) ?? null,
      gustProb: gustProbMap.get(pt.time) ?? null,
      mslpHpa,
      pressureTrend,
      visibilityFlag,
      precipMm,
    };
  });
}

async function fetchMarineOpenMeteo(lat, lon) {
  const url = new URL('https://marine-api.open-meteo.com/v1/marine');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('hourly', 'wave_height,wave_direction,wave_period,swell_wave_height');
  url.searchParams.set('timezone', 'Europe/London');

  try {
    const res = await fetch(url.toString());
    if (!res.ok) return null;
    const json = await res.json();
    return json?.hourly ?? null;
  } catch {
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'marine-ax-weather-proxy',
    collection: process.env.MET_OFFICE_COLLECTION || 'global-spot-percentiles',
    instance: process.env.MET_OFFICE_INSTANCE || 'blended',
    quota: {
      dayUtc: quotaState.dayUtc,
      usedToday: quotaState.usedToday,
      remaining: remainingQuota(),
      reserve: HAZARD_RESERVE,
    },
  });
});

app.get('/api/weather', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lon);
  if (!coords) {
    return res.status(400).json({ error: 'Valid numeric lat and lon query parameters are required' });
  }

  const lane = req.query.lane === 'ai' ? 'ai' : req.query.lane === 'hazard' ? 'hazard' : 'routine';
  const cacheKey = `${coords.bucketKey}:${lane}`;
  const anyCached = forecastCache.get(cacheKey) || forecastCache.get(`${coords.bucketKey}:routine`);

  const freshEnough =
    anyCached &&
    Date.now() - anyCached.fetchedAt < (lane === 'ai' ? AI_INTERVAL_MS : ROUTINE_INTERVAL_MS);

  if (freshEnough && lane !== 'hazard') {
    return res.json({
      ...anyCached.payload,
      cached: true,
      stale: false,
      quota: {
        dayUtc: quotaState.dayUtc,
        usedToday: quotaState.usedToday,
        remaining: remainingQuota(),
        reserve: HAZARD_RESERVE,
      },
    });
  }

  if (!MET_OFFICE_API_KEY) {
    if (anyCached) {
      return res.json({ ...anyCached.payload, cached: true, stale: true });
    }
    return res.status(500).json({ error: 'MET_OFFICE_API_KEY is missing on server' });
  }

  const gate = canSpendRequest(lane);
  if (!gate.allowed) {
    if (anyCached) {
      return res.json({
        ...anyCached.payload,
        cached: true,
        stale: true,
        gateNote: gate.reason,
        quota: {
          dayUtc: quotaState.dayUtc,
          usedToday: quotaState.usedToday,
          remaining: remainingQuota(),
          reserve: HAZARD_RESERVE,
        },
      });
    }
    return res.status(429).json({
      error: gate.reason,
      quota: {
        dayUtc: quotaState.dayUtc,
        usedToday: quotaState.usedToday,
        remaining: remainingQuota(),
        reserve: HAZARD_RESERVE,
      },
    });
  }

  try {
    const { collection, instance } = await resolveCollectionAndInstance(MET_OFFICE_API_KEY);
    const paramNames = process.env.MET_OFFICE_PARAMS
      ? process.env.MET_OFFICE_PARAMS.split(',').map((s) => s.trim()).filter(Boolean)
      : DEFAULT_MARINE_PARAMS;

    const edrUrl = buildEdrPositionUrl({
      baseUrl: EDR_BASE_URL,
      collection,
      instance,
      lat: coords.lat,
      lon: coords.lon,
      parameterNames,
    });

    const [edrResult, marineHourly] = await Promise.all([
      fetchEdrJson({ url: edrUrl, apiKey: MET_OFFICE_API_KEY }),
      fetchMarineOpenMeteo(coords.lat, coords.lon),
    ]);

    quotaState.usedToday += 1;
    if (lane === 'ai') {
      lastAiPollAt = Date.now();
    }

    if (edrResult.noContent) {
      if (anyCached) {
        return res.json({
          ...anyCached.payload,
          cached: true,
          stale: true,
          warning: 'Met Office EDR returned 204 No Content; keeping last forecast',
        });
      }
      return res.status(204).end();
    }

    const hourly = normalizeEdrCoverage(edrResult.data);
    const hazardDetected = isWeatherChangingOrDangerous(hourly);

    const payload = {
      source: 'met-office-bpf-edr',
      collection,
      instance,
      coords: { lat: coords.lat, lon: coords.lon },
      updatedAt: new Date().toISOString(),
      hazardDetected,
      hourly,
      marine: marineHourly,
      quota: {
        dayUtc: quotaState.dayUtc,
        usedToday: quotaState.usedToday,
        remaining: remainingQuota(),
        reserve: HAZARD_RESERVE,
      },
    };

    forecastCache.set(cacheKey, { fetchedAt: Date.now(), payload });
    forecastCache.set(`${coords.bucketKey}:routine`, { fetchedAt: Date.now(), payload });

    return res.json({ ...payload, cached: false, stale: false });
  } catch (err) {
    if (anyCached) {
      return res.json({
        ...anyCached.payload,
        cached: true,
        stale: true,
        warning: `Upstream fetch error (${err.message}); serving cached forecast`,
      });
    }
    return res.status(err.status || 502).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Marine_AX EDR weather proxy listening on http://localhost:${PORT}`);
});
