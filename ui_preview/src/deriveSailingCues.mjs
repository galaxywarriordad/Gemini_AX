export function computeWindShiftCue(hourlyRows, lookaheadHours = 6) {
  if (!Array.isArray(hourlyRows) || hourlyRows.length < 2) {
    return { trend: 'STEADY', deltaDeg: 0 };
  }
  const startDir = hourlyRows[0]?.windDirDeg;
  const endRow = hourlyRows[Math.min(lookaheadHours, hourlyRows.length - 1)];
  const endDir = endRow?.windDirDeg;

  if (typeof startDir !== 'number' || typeof endDir !== 'number') {
    return { trend: 'STEADY', deltaDeg: 0 };
  }

  // Shortest signed angular difference in [-180, 180]
  let delta = ((endDir - startDir + 540) % 360) - 180;
  delta = Math.round(delta);

  if (delta >= 15) return { trend: 'VEERING', deltaDeg: delta };
  if (delta <= -15) return { trend: 'BACKING', deltaDeg: delta };
  return { trend: 'STEADY', deltaDeg: delta };
}

export function classifyWindOverTide(windKn, windFromDeg, tideRateKn, tideSetDeg) {
  if (
    typeof windKn !== 'number' ||
    typeof windFromDeg !== 'number' ||
    typeof tideRateKn !== 'number' ||
    typeof tideSetDeg !== 'number'
  ) {
    return 'NEUTRAL';
  }
  if (windKn < 10 || tideRateKn < 0.8) return 'NEUTRAL';

  // Wind blows TOWARD (windFromDeg + 180) mod 360
  const windToDeg = (windFromDeg + 180) % 360;
  const diff = Math.abs((((tideSetDeg - windToDeg + 540) % 360) - 180));

  if (diff >= 120 && windKn >= 14 && tideRateKn >= 1.2) return 'OPPOSED_ROUGH';
  if (diff <= 50) return 'FAVOURABLE';
  return 'NEUTRAL';
}
