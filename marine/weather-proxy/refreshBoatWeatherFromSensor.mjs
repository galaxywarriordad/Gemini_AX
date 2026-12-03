// refreshBoatWeatherFromSensor.mjs (safe error handling + lane support)
export async function refreshBoatWeatherFromSensor(sensorLat, sensorLon, lane = 'routine') {
  try {
    const res = await fetch(
      `/api/weather?lat=${encodeURIComponent(sensorLat)}&lon=${encodeURIComponent(sensorLon)}&lane=${encodeURIComponent(lane)}`
    );
    const data = await res.json().catch(() => null);

    if (!res.ok || !data || !Array.isArray(data.hourly) || data.hourly.length === 0) {
      console.warn('Weather fetch returned no usable forecast; keeping existing UI values', data);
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
      hazardDetected: Boolean(data.hazardDetected),
      quota: data.quota ?? null,
      stale: Boolean(data.stale),
      cached: Boolean(data.cached),
    };
  } catch (err) {
    console.warn('Weather fetch error; keeping existing UI values', err);
    return null;
  }
}
