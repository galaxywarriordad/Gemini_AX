async function refreshBoatWeatherFromSensor(sensorLat, sensorLon) {
  const res = await fetch(
    `/api/weather?lat=${encodeURIComponent(sensorLat)}&lon=${encodeURIComponent(sensorLon)}`
  );
  const data = await res.json();

  if (!Array.isArray(data.hourly) || data.hourly.length === 0) {
    console.warn('No forecast hours returned; keeping existing UI values', data);
    return null;
  }

  const now = data.hourly[0];
  const threeHoursAgo = data.hourly[Math.min(3, data.hourly.length - 1)];
  const baroDelta3h =
    typeof now.mslpHpa === 'number' && typeof threeHoursAgo.mslpHpa === 'number'
      ? +(now.mslpHpa - threeHoursAgo.mslpHpa).toFixed(1)
      : 0;

  return {
    ...now,
    baroDelta3h,
    stale: Boolean(data.stale),
    cached: Boolean(data.cached),
  };
}
