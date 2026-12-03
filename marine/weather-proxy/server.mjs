// server.mjs — Marine EDR + Open-Meteo Marine normalizer, Sea Comfort & Waypoint cache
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
const DAILY_QUOTA_CAP = Number(process.env.DAILY_QUOTA_CAP || 55);

const forecastCache = new Map();
let lastAiPollAt = 0;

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
    return { allowed: true, reason: 'Hazard/changing-weather reserve permitted' };
  }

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
    const rows = extractTimeSeriesFromCoverageJson(covJson, key);
    if (Array.isArray(rows) && rows.length > 0) return rows;
  }
  return [];
}

function alignMarineAtTime(marineHourly, isoTime, idx) {
  const times = Array.isArray(marineHourly?.time) ? marineHourly.time : [];
  let mIdx = -1;

  if (typeof isoTime === 'string' && isoTime.length > 0 && times.length > 0) {
    const targetMs = Date.parse(isoTime);
    if (Number.isFinite(targetMs)) {
      mIdx = times.findIndex((t) => Date.parse(t) === targetMs);
      if (mIdx < 0) {
        // Nearest hour within 90 minutes
        let bestDiff = 90 * 60 * 1000;
        times.forEach((t, i) => {
          const d = Math.abs(Date.parse(t) - targetMs);
          if (Number.isFinite(d) && d <= bestDiff) {
            bestDiff = d;
            mIdx = i;
          }
        });
      }
    }
  }

  if (mIdx < 0) {
    mIdx = idx;
  }

  const numOrNull = (arr) => {
    if (!Array.isArray(arr) || mIdx < 0 || mIdx >= arr.length) return null;
    const v = Number(arr[mIdx]);
    return Number.isFinite(v) ? +v.toFixed(1) : null;
  };

  return {
    waveHeightM: numOrNull(marineHourly?.wave_height),
    wavePeriodS: numOrNull(marineHourly?.wave_period),
    waveDirectionDeg: numOrNull(marineHourly?.wave_direction),
    swellWaveHeightM: numOrNull(marineHourly?.swell_wave_height),
  };
}

function angularDiffDeg(a, b) {
  if (typeof a !== 'number' || typeof b !== 'number') return null;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const raw = Math.abs(((a - b) % 360) + 360) % 360;
  return raw > 180 ? 360 - raw : raw;
}

function computeSeaComfort({
  windKn,
  gustKn,
  windDirDeg,
  waveHeightM,
  wavePeriodS,
  tideStreamDeg = null,
}) {
  const wKn = typeof windKn === 'number' && Number.isFinite(windKn) ? windKn : 0;
  const gKn = typeof gustKn === 'number' && Number.isFinite(gustKn) ? gustKn : wKn;
  const gustSpreadKn = +(gKn - wKn).toFixed(1);
  const gustAlert = gustSpreadKn >= 8.0;

  // Short period relative to wave height: steepness ratio H / (1.56 * T^2) or T < 5.5s with H >= 0.8m
  const hM = typeof waveHeightM === 'number' && Number.isFinite(waveHeightM) ? waveHeightM : 0;
  const tS =
    typeof wavePeriodS === 'number' && Number.isFinite(wavePeriodS) && wavePeriodS > 0
      ? wavePeriodS
      : null;
  const steepness = tS ? hM / (1.56 * tS * tS) : 0;
  const shortPeriodChop =
    (tS !== null && hM >= 0.8 && tS <= 5.5) || (hM >= 0.6 && steepness >= 0.025);

  // Wind opposes tidal stream (~180 deg difference, within 145..180 deg) when wind >= 10 kn
  const streamOpposeDiff = angularDiffDeg(windDirDeg, tideStreamDeg);
  const windOverTide =
    wKn >= 10.0 && streamOpposeDiff !== null && streamOpposeDiff >= 145;

  const chopFlag = shortPeriodChop || windOverTide;

  let indexLabel = 'SMOOTH';
  let score = 92;
  if (windOverTide && gustSpreadKn >= 10) {
    indexLabel = 'ROUGH / OVERFALLS';
    score = 25;
  } else if (chopFlag || gustSpreadKn >= 10) {
    indexLabel = 'CHOPPY';
    score = 48;
  } else if (gustAlert || hM >= 1.2) {
    indexLabel = 'MODERATE';
    score = 70;
  }

  return {
    score,
    indexLabel,
    chopFlag,
    shortPeriodChop,
    windOverTide,
    streamOpposeDiff: streamOpposeDiff !== null ? Math.round(streamOpposeDiff) : null,
    gustSpreadKn,
    gustAlert,
  };
}

function isWeatherChangingOrDangerous(hourlyRows) {
  if (!Array.isArray(hourlyRows) || hourlyRows.length === 0) return false;
  const now = hourlyRows[0];
  const wind = now.windKn ?? 0;
  const gust = now.gustKn ?? 0;
  const visWarn = Boolean(now.visibilityFlag?.warn);
  const fallingFast = (now.pressureTrend?.deltaHpa ?? 0) <= -2.0;
  const severeWx = [13, 14, 15, 28, 29, 30].includes(Number(now.weatherCode));
  const severeSea = Boolean(
    now.seaComfort?.windOverTide || (now.seaComfort?.gustSpreadKn ?? 0) >= 10
  );
  return wind >= 22 || gust >= 28 || visWarn || fallingFast || severeWx || severeSea;
}

async function resolveCollectionAndInstance(apiKey) {
  if (process.env.MET_OFFICE_COLLECTION && process.env.MET_OFFICE_INSTANCE) {
    return {
      collection: process.env.MET_OFFICE_COLLECTION,
      instance: process.env.MET_OFFICE_INSTANCE,
    };
  }

  const cleanBase = EDR_BASE_URL.replace(/\/+$/, '');
  const colsRes = await fetchEdrJson({ url: `${cleanBase}/collections`, apiKey });
  const collections = Array.isArray(colsRes.data?.collections) ? colsRes.data.collections : [];
  const chosenCol =
    collections.find((c) => /uk|spot|blended/i.test(String(c?.id || ''))) || collections[0];

  if (!chosenCol?.id) {
    throw new Error('No collections returned by Met Office EDR /collections');
  }

  const instUrl = `${cleanBase}/collections/${encodeURIComponent(chosenCol.id)}/instances`;
  const instRes = await fetchEdrJson({ url: instUrl, apiKey });
  const instances = Array.isArray(instRes.data?.instances) ? instRes.data.instances : [];
  const chosenInst = instances[instances.length - 1] || instances[0];

  if (!chosenInst?.id) {
    throw new Error(`No instances found for collection ${chosenCol.id}`);
  }

  return { collection: chosenCol.id, instance: String(chosenInst.id) };
}

function normalizeEdrCoverage(covJson, marineHourly, tideStreamDeg = null) {
  const windSeries = pickSeries(covJson, ['windSpeed10m', 'windSpeed10m50thPercentile']);
  const gustSeries = pickSeries(covJson, ['windGustSpeed10m', 'windGustSpeed10m50thPercentile']);
  const dirSeries = pickSeries(covJson, [
    'windDirectionFrom10m',
    'windDirectionFrom10m50thPercentile',
  ]);
  const mslpSeries = pickSeries(covJson, ['mslp', 'pressureReducedToMeanSeaLevel']);
  const visSeries = pickSeries(covJson, ['visibility', 'visibilityInMetres']);
  const codeSeries = pickSeries(covJson, ['significantWeatherCode', 'weatherSymbol']);

  const baseAxis =
    windSeries.length > 0 ? windSeries : mslpSeries.length > 0 ? mslpSeries : codeSeries;

  const mslpByIndex = baseAxis.map((_, i) => {
    const raw = mslpSeries[i]?.value;
    return typeof raw === 'number' && Number.isFinite(raw)
      ? +(raw > 2000 ? raw / 100 : raw).toFixed(1)
      : null;
  });

  return baseAxis.slice(0, 12).map((pt, idx) => {
    const rawCode = codeSeries[idx]?.value ?? null;
    const wx = getWeatherDisplay(rawCode);
    const windKn = msToKnots(windSeries[idx]?.value);
    const rawGustKn = msToKnots(gustSeries[idx]?.value);
    const gustKn =
      typeof rawGustKn === 'number'
        ? rawGustKn
        : typeof windKn === 'number'
        ? +(windKn * 1.25).toFixed(1)
        : null;
    const windDirDeg =
      typeof dirSeries[idx]?.value === 'number' ? Number(dirSeries[idx].value) : null;
    const mslpHpa = mslpByIndex[idx];
    const prev3h = idx >= 3 ? mslpByIndex[idx - 3] : mslpByIndex[0];
    const pressureTrend =
      typeof mslpHpa === 'number' && typeof prev3h === 'number'
        ? getPressureTrend3h([prev3h, mslpHpa], mslpHpa)
        : { deltaHpa: 0, arrow: '→', label: 'STEADY' };
    const visibilityFlag = getVisibilityFlag(visSeries[idx]?.value ?? null);
    const marine = alignMarineAtTime(marineHourly, pt.time, idx);
    const seaComfort = computeSeaComfort({
      windKn,
      gustKn,
      windDirDeg,
      waveHeightM: marine.waveHeightM,
      wavePeriodS: marine.wavePeriodS,
      tideStreamDeg,
    });

    return {
      time: pt.time,
      weatherCode: rawCode,
      emoji: wx.emoji,
      weather: wx.label,
      windKn,
      gustKn,
      windDirDeg,
      mslpHpa,
      pressureTrend,
      visibilityFlag,
      marine,
      seaComfort,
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

async function fetchPointForecast({
  apiKey,
  paramNames,
  coords,
  lane,
  tideStreamDeg,
}) {
  const { collection, instance } = await resolveCollectionAndInstance(apiKey);
  const edrUrl = buildEdrPositionUrl({
    baseUrl: EDR_BASE_URL,
    collection,
    instance,
    lat: coords.lat,
    lon: coords.lon,
    parameterNames: paramNames,
  });

  const [edrResult, marineHourly] = await Promise.all([
    fetchEdrJson({ url: edrUrl, apiKey }),
    fetchMarineOpenMeteo(coords.lat, coords.lon),
  ]);

  quotaState.usedToday += 1;
  if (lane === 'ai') {
    lastAiPollAt = Date.now();
  }

  if (edrResult.noContent) {
    return { noContent: true, payload: null };
  }

  const hourly = normalizeEdrCoverage(edrResult.data, marineHourly, tideStreamDeg);
  const hazardDetected = isWeatherChangingOrDangerous(hourly);

  return {
    noContent: false,
    payload: {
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
    },
  };
}

app.get('/api/weather', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lon);
  if (!coords) {
    return res
      .status(400)
      .json({ error: 'Valid numeric lat and lon query parameters are required' });
  }

  const wpCoords = parseCoords(req.query.wpLat, req.query.wpLon);
  const wpLabel = typeof req.query.wpLabel === 'string' && req.query.wpLabel.trim()
    ? req.query.wpLabel.trim().slice(0, 24)
    : null;
  const tideStreamDeg =
    req.query.tideStreamDeg !== undefined && Number.isFinite(Number(req.query.tideStreamDeg))
      ? Number(req.query.tideStreamDeg)
      : null;

  const lane =
    req.query.lane === 'ai' ? 'ai' : req.query.lane === 'hazard' ? 'hazard' : 'routine';
  const cacheKey = `${coords.bucketKey}:${lane}`;
  const anyCached =
    forecastCache.get(cacheKey) || forecastCache.get(`${coords.bucketKey}:routine`);

  const wpCacheKey = wpCoords ? `wp:${wpCoords.bucketKey}:${lane}` : null;
  const wpCached = wpCoords
    ? forecastCache.get(wpCacheKey) || forecastCache.get(`wp:${wpCoords.bucketKey}:routine`)
    : null;

  const freshEnough =
    anyCached &&
    Date.now() - anyCached.fetchedAt < (lane === 'ai' ? AI_INTERVAL_MS : ROUTINE_INTERVAL_MS);

  if (freshEnough && lane !== 'hazard') {
    return res.json({
      ...anyCached.payload,
      waypointForecast: wpCached
        ? { label: wpLabel || 'WAYPOINT', ...wpCached.payload, cached: true }
        : null,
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
      return res.json({
        ...anyCached.payload,
        waypointForecast: wpCached
          ? { label: wpLabel || 'WAYPOINT', ...wpCached.payload, cached: true, stale: true }
          : null,
        cached: true,
        stale: true,
      });
    }
    return res.status(500).json({ error: 'MET_OFFICE_API_KEY is missing on server' });
  }

  const gate = canSpendRequest(lane);
  if (!gate.allowed) {
    if (anyCached) {
      return res.json({
        ...anyCached.payload,
        waypointForecast: wpCached
          ? { label: wpLabel || 'WAYPOINT', ...wpCached.payload, cached: true, stale: true }
          : null,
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
    const paramNames = process.env.MET_OFFICE_PARAMS
      ? process.env.MET_OFFICE_PARAMS.split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const primaryRes = await fetchPointForecast({
      apiKey: MET_OFFICE_API_KEY,
      paramNames,
      coords,
      lane,
      tideStreamDeg,
    });

    if (primaryRes.noContent || !primaryRes.payload) {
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

    const fetchedAt = Date.now();
    forecastCache.set(cacheKey, { fetchedAt, payload: primaryRes.payload });
    forecastCache.set(`${coords.bucketKey}:routine`, { fetchedAt, payload: primaryRes.payload });

    let waypointForecast = null;
    if (
      wpCoords &&
      wpCoords.bucketKey !== coords.bucketKey &&
      lane !== 'hazard' &&
      canSpendRequest(lane).allowed
    ) {
      const wpFresh =
        wpCached &&
        Date.now() - wpCached.fetchedAt <
          (lane === 'ai' ? AI_INTERVAL_MS : ROUTINE_INTERVAL_MS);

      if (wpFresh) {
        waypointForecast = {
          label: wpLabel || 'WAYPOINT',
          ...wpCached.payload,
          cached: true,
        };
      } else {
        const wpRes = await fetchPointForecast({
          apiKey: MET_OFFICE_API_KEY,
          paramNames,
          coords: wpCoords,
          lane,
          tideStreamDeg,
        });
        if (!wpRes.noContent && wpRes.payload) {
          forecastCache.set(wpCacheKey, { fetchedAt: Date.now(), payload: wpRes.payload });
          forecastCache.set(`wp:${wpCoords.bucketKey}:routine`, {
            fetchedAt: Date.now(),
            payload: wpRes.payload,
          });
          waypointForecast = {
            label: wpLabel || 'WAYPOINT',
            ...wpRes.payload,
            cached: false,
          };
        }
      }
    }

    return res.json({
      ...primaryRes.payload,
      waypointForecast,
      cached: false,
      stale: false,
    });
  } catch (err) {
    if (anyCached) {
      return res.json({
        ...anyCached.payload,
        waypointForecast: wpCached
          ? { label: wpLabel || 'WAYPOINT', ...wpCached.payload, cached: true, stale: true }
          : null,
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
