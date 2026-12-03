import express from 'express';

const app = express();
const PORT = process.env.PORT || 3000;
const MET_OFFICE_API_KEY = process.env.MET_OFFICE_API_KEY;
// Replace with the exact Met Office DataHub endpoint URL you subscribe to in your account
const MET_OFFICE_SPOT_URL =
  process.env.MET_OFFICE_SPOT_URL ||
  'https://data.hub.api.metoffice.gov.uk/sitespecific/v0/point/hourly';

const cache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const WEATHER_CODE_MAP = {
  [-1]: { label: 'Trace rain', emoji: '🌦️' },
  0: { label: 'Clear night', emoji: '🌙' },
  1: { label: 'Sunny day', emoji: '☀️' },
  2: { label: 'Partly cloudy (night)', emoji: '🌥️' },
  3: { label: 'Partly cloudy (day)', emoji: '⛅' },
  4: { label: 'Reserved', emoji: '❓' },
  5: { label: 'Mist', emoji: '🌫️' },
  6: { label: 'Fog', emoji: '🌁' },
  7: { label: 'Cloudy', emoji: '☁️' },
  8: { label: 'Overcast', emoji: '☁️' },
  9: { label: 'Light rain shower (night)', emoji: '🌦️' },
  10: { label: 'Light rain shower (day)', emoji: '🌦️' },
  11: { label: 'Drizzle', emoji: '🌧️' },
  12: { label: 'Light rain', emoji: '🌧️' },
  13: { label: 'Heavy rain shower (night)', emoji: '🌧️' },
  14: { label: 'Heavy rain shower (day)', emoji: '🌧️' },
  15: { label: 'Heavy rain', emoji: '⛈️' },
  16: { label: 'Sleet shower (night)', emoji: '🌨️' },
  17: { label: 'Sleet shower (day)', emoji: '🌨️' },
  18: { label: 'Sleet', emoji: '🌨️' },
  19: { label: 'Hail shower (night)', emoji: '🌨️' },
  20: { label: 'Hail shower (day)', emoji: '🌨️' },
  21: { label: 'Hail', emoji: '🧊' },
  22: { label: 'Light snow shower (night)', emoji: '❄️' },
  23: { label: 'Light snow shower (day)', emoji: '❄️' },
  24: { label: 'Light snow', emoji: '❄️' },
  25: { label: 'Heavy snow shower (night)', emoji: '❄️' },
  26: { label: 'Heavy snow shower (day)', emoji: '❄️' },
  27: { label: 'Heavy snow', emoji: '❄️' },
  28: { label: 'Thunder shower (night)', emoji: '⛈️' },
  29: { label: 'Thunder shower (day)', emoji: '⛈️' },
  30: { label: 'Thunder', emoji: '⚡' },
};

function mapWeatherCode(code) {
  if (code === null || code === undefined || code === 'NA') {
    return { label: 'Unknown', emoji: '❔' };
  }
  return WEATHER_CODE_MAP[Number(code)] ?? { label: `Code ${code}`, emoji: '❔' };
}

function msToKnots(ms) {
  return typeof ms === 'number' && Number.isFinite(ms) ? +(ms * 1.94384).toFixed(1) : null;
}

function parseCoords(rawLat, rawLon) {
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return {
    lat: +lat.toFixed(4),
    lon: +lon.toFixed(4),
    // ~1-2 km bucket key to avoid burning free DataHub calls on tiny GPS jitter
    cacheKey: `${lat.toFixed(2)},${lon.toFixed(2)}`,
  };
}

app.get('/api/weather', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lon);
  if (!coords) {
    return res.status(400).json({ error: 'Valid numeric lat and lon query parameters are required' });
  }

  const cached = cache.get(coords.cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ ...cached.payload, cached: true, stale: false });
  }

  if (!MET_OFFICE_API_KEY) {
    if (cached) {
      return res.json({ ...cached.payload, cached: true, stale: true, error: 'Missing MET_OFFICE_API_KEY' });
    }
    return res.status(500).json({ error: 'MET_OFFICE_API_KEY is not configured on the server' });
  }

  try {
    const metUrl = new URL(MET_OFFICE_SPOT_URL);
    metUrl.searchParams.set('latitude', String(coords.lat));
    metUrl.searchParams.set('longitude', String(coords.lon));

    const marineUrl = new URL('https://marine-api.open-meteo.com/v1/marine');
    marineUrl.searchParams.set('latitude', String(coords.lat));
    marineUrl.searchParams.set('longitude', String(coords.lon));
    marineUrl.searchParams.set('hourly', 'wave_height,wave_direction,wave_period,swell_wave_height');
    marineUrl.searchParams.set('timezone', 'Europe/London');

    const [metRes, marineRes] = await Promise.all([
      fetch(metUrl.toString(), {
        headers: {
          apikey: MET_OFFICE_API_KEY,
          accept: 'application/json',
        },
      }),
      fetch(marineUrl.toString()),
    ]);

    if (!metRes.ok) {
      throw new Error(`Met Office HTTP ${metRes.status}`);
    }

    const metData = await metRes.json();
    const marineData = marineRes.ok ? await marineRes.json() : null;
    const series = metData?.features?.[0]?.properties?.timeSeries ?? [];

    const hourly = series.slice(0, 12).map((item) => {
      const wx = mapWeatherCode(item.significantWeatherCode);
      const mslpHpa =
        typeof item.mslp === 'number' ? +(item.mslp / 100).toFixed(1) : null; // Pa -> hPa if returned in Pa
      return {
        time: item.time,
        emoji: wx.emoji,
        weather: wx.label,
        windKn: msToKnots(item.windSpeed10m),
        gustKn: msToKnots(item.windGustSpeed10m),
        windDirDeg: item.windDirectionFrom10m ?? null,
        mslpHpa,
        visibility: item.visibility ?? null,
        precipMm: item.totalPrecipAmount ?? 0,
      };
    });

    const payload = {
      coords: { lat: coords.lat, lon: coords.lon },
      updatedAt: new Date().toISOString(),
      hourly,
      marine: marineData?.hourly ?? null,
      rawMetOffice: metData,
    };

    cache.set(coords.cacheKey, { fetchedAt: Date.now(), payload });
    return res.json({ ...payload, cached: false, stale: false });
  } catch (err) {
    if (cached) {
      return res.json({
        ...cached.payload,
        cached: true,
        stale: true,
        warning: `Upstream fetch failed (${err.message}); serving cached forecast`,
      });
    }
    return res.status(502).json({ error: `Weather fetch failed: ${err.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`Marine weather proxy listening on http://localhost:${PORT}`);
});
