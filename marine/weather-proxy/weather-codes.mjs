export const WEATHER_CODE_MAP = {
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

export function getWeatherDisplay(code) {
  if (code === null || code === undefined || code === 'NA') {
    return { label: 'Unknown', emoji: '❔' };
  }
  return WEATHER_CODE_MAP[Number(code)] ?? { label: `Code ${code}`, emoji: '❔' };
}

export function msToKnots(ms) {
  return typeof ms === 'number' && Number.isFinite(ms) ? +(ms * 1.94384).toFixed(1) : null;
}

export function getPressureTrend3h(series, currentMslp) {
  // Expects oldest-to-newest array of hPa values; falls back safely if short
  if (!Array.isArray(series) || series.length < 2 || typeof currentMslp !== 'number') {
    return { deltaHpa: 0, arrow: '→', label: 'STEADY' };
  }
  const earlier = series[Math.max(0, series.length - 4)];
  const delta = +(currentMslp - earlier).toFixed(1);
  if (delta <= -1.5) return { deltaHpa: delta, arrow: '↘', label: 'FALLING' };
  if (delta >= 1.5) return { deltaHpa: delta, arrow: '↗', label: 'RISING' };
  return { deltaHpa: delta, arrow: '→', label: 'STEADY' };
}

export function getVisibilityFlag(vis) {
  if (typeof vis === 'number') {
    if (vis < 200) return { level: 'DENSE FOG', warn: true, text: `${vis} m` };
    if (vis < 1000) return { level: 'POOR VIS', warn: true, text: `${vis} m` };
    return { level: 'CLEAR', warn: false, text: `${(vis / 1000).toFixed(1)} km` };
  }
  if (vis === 'VP') return { level: 'VERY POOR (<1km)', warn: true, text: 'VP' };
  if (vis === 'PO') return { level: 'POOR (1-4km)', warn: true, text: 'PO' };
  return { level: String(vis || 'N/A'), warn: false, text: String(vis || 'N/A') };
}
