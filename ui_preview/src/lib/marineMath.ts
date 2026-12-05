import type { NavProfile, TelemetryState } from '@/types/marineUi';

export type ChartOrientation = 'North-Up' | 'Course-Up' | 'Head-Up';

export const DEFAULT_CHART_ORIENTATION: ChartOrientation = 'North-Up';
export const DEFAULT_HDG_DEG = 252;
export const DEFAULT_COG_DEG = 242;
export const DEFAULT_STW_KN = 5.4;
export const DEFAULT_SOG_KN = 5.5;
export const DEFAULT_DEPTH_M = 12.8;
export const DEFAULT_DRAFT_M = 2.0;
export const DEFAULT_BUFFER_M = 0.8;
export const DEFAULT_FOUR_COLOUR_DEPTH = true;
export const DEFAULT_SOUNDINGS_S = true;

export const DEFAULT_BATTERY_V = 13.3;
export const DEFAULT_BATTERY_PCT = 84;
export const DEFAULT_NET_CURRENT_A = 6.8;
export const DEFAULT_SOLAR_W = 145;
export const DEFAULT_SOLAR_ARRAY_RATING_W = 280;
export const DEFAULT_FREEZER_TEMP_C = -18.0;
export const DEFAULT_TANK_PCT = 78;
export const DEFAULT_RO_PCT = 82;
export const DEFAULT_CHARGE_SOURCE: TelemetryState['chargeSource'] = 'solar';
export const DEFAULT_BILGE_DRY = true;

export const USABLE_BANK_WH_80_DOD = 2867;
export const TYPICAL_QUIET_OFFSHORE_WH_DAY = 675;
export const UK_SOLAR_YIELD_MIN = 2.55;
export const UK_SOLAR_YIELD_MAX = 3.4;
export const RO_LOAD_W_AT_12V8 = 245;

export const LOW_SOC_THRESHOLD_PCT = 35;
export const LOW_BATTERY_THRESHOLD_V = 12.4;

export const AIS_STALE_THRESHOLD_MS = 600_000;
export const GNSS_MAX_AGE_MS = 5_000;
export const NAV_MAX_AGE_MS = 2_000;
export const CPA_ALERT_THRESHOLD_NM = 1.0;

export function safeNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function clampNum(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalize360(deg: number): number {
  const res = safeNum(deg, 0) % 360;
  return res < 0 ? res + 360 : res;
}

export function wrap180(deg: number): number {
  const a = (((deg + 180) % 360) + 360) % 360 - 180;
  return a === -180 ? 180 : a;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function polarToSvg(
  cx: number,
  cy: number,
  r: number,
  bearingDeg: number
): { x: number; y: number } {
  const rad = degToRad(normalize360(bearingDeg) - 90);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function normalizeChartOrientation(
  raw: unknown,
  fallback: ChartOrientation = DEFAULT_CHART_ORIENTATION
): ChartOrientation {
  if (raw === 'North-Up' || raw === 'Course-Up' || raw === 'Head-Up') {
    return raw;
  }
  return fallback;
}

export function cycleChartOrientation(current: unknown): ChartOrientation {
  const norm = normalizeChartOrientation(current);
  if (norm === 'North-Up') return 'Course-Up';
  if (norm === 'Course-Up') return 'Head-Up';
  return 'North-Up';
}

export function inferBaroTrend(
  delta3h: number,
  explicitTrend?: TelemetryState['baroTrend']
): TelemetryState['baroTrend'] {
  if (explicitTrend) return explicitTrend;
  if (delta3h <= -1.5) return 'FALLING';
  if (delta3h >= 1.5) return 'RISING';
  return 'STEADY';
}

export function computeSafetyDepthM(
  navProfile?: Partial<NavProfile> | null
): number {
  const draft = safeNum(navProfile?.draftM, DEFAULT_DRAFT_M);
  const buf = safeNum(navProfile?.bufferM, DEFAULT_BUFFER_M);
  return +(draft + buf).toFixed(1);
}
