// refreshBoatWeatherFromSensor.mjs — sensor + waypoint support with safe fallback
export async function refreshBoatWeatherFromSensor(
  sensorLat,
  sensorLon,
  lane = 'routine',
  waypoint = null
) {
  try {
    const params = new URLSearchParams({
      lat: String(sensorLat),
      lon: String(sensorLon),
      lane: String(lane),
    });

    if (
      waypoint &&
      Number.isFinite(Number(waypoint.lat)) &&
      Number.isFinite(Number(waypoint.lon))
    ) {
      params.set('wpLat', String(waypoint.lat));
      params.set('wpLon', String(waypoint.lon));
      if (waypoint.label) {
        params.set('wpLabel', String(waypoint.label));
      }
    }

    const res = await fetch(`/api/weather?${params.toString()}`);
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
      updatedAt: data.updatedAt ?? null,
      hazardDetected: Boolean(data.hazardDetected),
      waypointForecast: data.waypointForecast ?? null,
      quota: data.quota ?? null,
      stale: Boolean(data.stale),
      cached: Boolean(data.cached),
    };
  } catch (err) {
    console.warn('Weather fetch error; keeping existing UI values', err);
    return null;
  }
}
