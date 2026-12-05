export const AIS_STALE_THRESHOLD_MS = 600_000;
export const GNSS_MAX_AGE_MS = 5_000;
export const NAV_MAX_AGE_MS = 2_000;
export const CPA_ALERT_THRESHOLD_NM = 1.0;

export const DEFAULT_DRAFT_M = 1.5;
export const DEFAULT_BUFFER_M = 0.5;
export const DEFAULT_DEPTH_M = 12.8;
export const DEFAULT_SOG_KN = 5.5;
export const DEFAULT_STW_KN = 5.4;
export const DEFAULT_HDG_DEG = 246;
export const DEFAULT_COG_DEG = 240;
export const DEFAULT_WIND_KN = 16.0;
export const DEFAULT_GUST_KN = 21.0;
export const DEFAULT_BATTERY_V = 12.8;
export const DEFAULT_BATTERY_PCT = 78;
export const DEFAULT_NET_CURRENT_A = 4.2;
export const DEFAULT_CHARGE_SOURCE = 'SOLAR';
export const DEFAULT_FREEZER_TEMP_C = -18;
export const DEFAULT_TANK_PCT = 84;
export const DEFAULT_BILGE_DRY = true;
export const DEFAULT_FOUR_COLOUR_DEPTH = true;
export const DEFAULT_SOUNDINGS_S = true;

export type ChartOrientation = 'North-Up' | 'Course-Up' | 'Heading-Up';
export type SquallRiskLevel = 'NONE' | 'WATCH' | 'SQUALL';
export type ShoalAlertLevel = 'CLEAR' | 'CAUTION' | 'WARNING';

export interface SquallEvaluation {
  level: SquallRiskLevel;
  spreadKn: number;
  baroDelta3h: number;
  reason: string;
}

export interface SetDriftLeewayResult {
  setDeg: number;
  driftKn: number;
  leewayDeg: number;
}

export interface ShoalCouplingResult {
  safetyDepthM: number;
  ukcM: number;
  alertLevel: ShoalAlertLevel;
  shoalContourBearingDeg: number;
  summary: string;
}

export function safeNum(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function normalize360(deg: number): number {
  const n = safeNum(deg, 0);
  return ((n % 360) + 360) % 360;
}

export function normalizeChartOrientation(
  val: unknown,
  fallback: ChartOrientation = 'North-Up'
): ChartOrientation {
  if (val === 'North-Up' || val === 'Course-Up' || val === 'Heading-Up') {
    return val;
  }
  return fallback;
}

export function cycleChartOrientation(current: ChartOrientation): ChartOrientation {
  if (current === 'North-Up') return 'Course-Up';
  if (current === 'Course-Up') return 'Heading-Up';
  return 'North-Up';
}

export function polarToSvg(
  cx: number,
  cy: number,
  radius: number,
  bearingDeg: number
): { x: number; y: number } {
  const rad = ((normalize360(bearingDeg) - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function computeSafetyDepthM(draftM: number, bufferM: number): number {
  return +(Math.max(0, safeNum(draftM, DEFAULT_DRAFT_M)) + Math.max(0, safeNum(bufferM, DEFAULT_BUFFER_M))).toFixed(1);
}

export function computeUkcM(depthM: number, draftM: number, bufferM: number): number {
  return +(safeNum(depthM, DEFAULT_DEPTH_M) - computeSafetyDepthM(draftM, bufferM)).toFixed(1);
}

export function computeGustSpreadKn(windKn: number, gustKn: number): number | null {
  const w = safeNum(windKn, NaN);
  const g = safeNum(gustKn, NaN);
  if (!Number.isFinite(w) || !Number.isFinite(g)) return null;
  return +(g - w).toFixed(1);
}

export function classifySquallRisk({
  windKn,
  gustKn,
  baroDelta3h,
}: {
  windKn: number;
  gustKn: number;
  baroDelta3h: number;
}): SquallEvaluation {
  const w = Math.max(0, safeNum(windKn, DEFAULT_WIND_KN));
  const g = Math.max(w, safeNum(gustKn, DEFAULT_GUST_KN));
  const spreadKn = +(g - w).toFixed(1);
  const dp = safeNum(baroDelta3h, 0);

  if ((g >= 34 || spreadKn >= 12) && dp <= -2.5) {
    return {
      level: 'SQUALL',
      spreadKn,
      baroDelta3h: dp,
      reason: `Gust ${g.toFixed(0)}kt (+${spreadKn.toFixed(0)}kt) with rapid pressure drop ${dp.toFixed(1)}hPa/3h`,
    };
  }
  if (g >= 25 || spreadKn >= 8 || dp <= -1.5) {
    return {
      level: 'WATCH',
      spreadKn,
      baroDelta3h: dp,
      reason: `Elevated gust/baro watch (${g.toFixed(0)}kt, +${spreadKn.toFixed(0)}kt spread, ${dp.toFixed(1)}hPa/3h)`,
    };
  }
  return {
    level: 'NONE',
    spreadKn,
    baroDelta3h: dp,
    reason: 'Steady wind & pressure trend',
  };
}

export function computeSetDriftLeeway({
  stw,
  hdg,
  sog,
  cog,
}: {
  stw: number;
  hdg: number;
  sog: number;
  cog: number;
}): SetDriftLeewayResult {
  const stwVal = Math.max(0, safeNum(stw, DEFAULT_STW_KN));
  const hdgVal = normalize360(hdg);
  const sogVal = Math.max(0, safeNum(sog, DEFAULT_SOG_KN));
  const cogVal = normalize360(cog);

  const hRad = (hdgVal * Math.PI) / 180;
  const cRad = (cogVal * Math.PI) / 180;

  const vxWater = stwVal * Math.sin(hRad);
  const vyWater = stwVal * Math.cos(hRad);
  const vxGround = sogVal * Math.sin(cRad);
  const vyGround = sogVal * Math.cos(cRad);

  const dvx = vxGround - vxWater;
  const dvy = vyGround - vyWater;
  const driftKn = +Math.hypot(dvx, dvy).toFixed(2);
  const setDeg = driftKn > 0.02 ? +normalize360((Math.atan2(dvx, dvy) * 180) / Math.PI).toFixed(0) : 0;

  let diff = ((cogVal - hdgVal + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  const leewayDeg = +diff.toFixed(0);

  return { setDeg, driftKn, leewayDeg };
}

export function evaluateShoalCoupling({
  depthM,
  draftM,
  bufferM,
  safetyDepthM,
  setDeg,
  driftKn,
  leewayDeg,
  cog,
  tideStatus,
}: {
  depthM: number;
  draftM: number;
  bufferM: number;
  safetyDepthM?: number;
  setDeg: number;
  driftKn: number;
  leewayDeg: number;
  cog: number;
  tideStatus?: string;
}): ShoalCouplingResult {
  const safeD =
    typeof safetyDepthM === 'number' && Number.isFinite(safetyDepthM)
      ? +safetyDepthM.toFixed(1)
      : computeSafetyDepthM(draftM, bufferM);
  const ukcM = +(safeNum(depthM, DEFAULT_DEPTH_M) - safeD).toFixed(1);
  const shoalContourBearingDeg = normalize360(
    driftKn > 0.1 ? setDeg : cog + leewayDeg
  );

  let alertLevel: ShoalAlertLevel = 'CLEAR';
  if (ukcM < 1.0) {
    alertLevel = 'WARNING';
  } else if (ukcM < 2.0 || (tideStatus && tideStatus !== 'Verified')) {
    alertLevel = 'CAUTION';
  }

  return {
    safetyDepthM: safeD,
    ukcM,
    alertLevel,
    shoalContourBearingDeg,
    summary: `UKC ${ukcM >= 0 ? '+' : ''}${ukcM.toFixed(1)}m vs Safe ${safeD.toFixed(1)}m (${alertLevel})`,
  };
}
