export interface SquallRiskInput {
  windKn: number;
  gustKn: number;
  baroDelta3h: number;
}

export interface SquallRiskResult {
  level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  gustSpreadKn: number;
  baroDelta3h: number;
}

export type ChartOrientation = 'NORTH_UP' | 'HEAD_UP' | 'COURSE_UP';

export const CHART_ORIENTATIONS: readonly ChartOrientation[] = [
  'NORTH_UP',
  'HEAD_UP',
  'COURSE_UP',
] as const;

// Navigation, weather & repeater defaults
export const DEFAULT_HDG_DEG = 240;
export const DEFAULT_COG_DEG = 242;
export const DEFAULT_SOG_KN = 6.2;
export const DEFAULT_DEPTH_M = 14.5;
export const DEFAULT_WIND_KN = 16.0;
export const DEFAULT_GUST_KN = 20.5;
export const DEFAULT_DRAFT_M = 1.9;
export const DEFAULT_SQUAT_BUFFER_M = 0.6;
export const DEFAULT_CHART_ORIENTATION: ChartOrientation = 'NORTH_UP';

// Power, water & thermal defaults
export const DEFAULT_BATTERY_PCT = 85;
export const DEFAULT_BATTERY_V = 13.2;
export const DEFAULT_NET_CURRENT_A = -4.2;
export const DEFAULT_CHARGE_SOURCE = 'SOLAR / MPPT';
export const DEFAULT_BILGE_DRY = true;
export const DEFAULT_FREEZER_TEMP_C = -18;
export const DEFAULT_TANK_PCT = 78;
export const DEFAULT_RO_PCT = 90;
export const DEFAULT_SOLAR_W = 0;

export const RO_LOAD_W_AT_12V8 = 180;
export const TYPICAL_QUIET_OFFSHORE_WH_DAY = 620;
export const UK_SOLAR_YIELD_MIN = 250;
export const UK_SOLAR_YIELD_MAX = 1400;
export const USABLE_BANK_WH_80_DOD = 2867; // 12.8V * 280Ah * 0.80 DoD ≈ 2867.2 Wh

export function safeNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function clampNum(value: number, min: number, max: number): number {
  const v = safeNum(value, min);
  if (v < min) return min;
  if (v > max) return max;
  return v;
}

export function degToRad(deg: number): number {
  return (safeNum(deg, 0) * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (safeNum(rad, 0) * 180) / Math.PI;
}

export function normalize360(deg: number): number {
  const d = safeNum(deg, 0);
  return ((d % 360) + 360) % 360;
}

export function wrap180(deg: number): number {
  const norm = normalize360(deg);
  return norm > 180 ? norm - 360 : norm;
}

export function normalizeChartOrientation(value: unknown): ChartOrientation {
  if (typeof value === 'string') {
    const upper = value.toUpperCase();
    if (upper === 'NORTH_UP' || upper === 'HEAD_UP' || upper === 'COURSE_UP') {
      return upper;
    }
  }
  return DEFAULT_CHART_ORIENTATION;
}

export function cycleChartOrientation(current: unknown): ChartOrientation {
  const norm = normalizeChartOrientation(current);
  const idx = CHART_ORIENTATIONS.indexOf(norm);
  return CHART_ORIENTATIONS[(idx + 1) % CHART_ORIENTATIONS.length];
}

export function computeUkcM(
  depthM: unknown,
  draftM = DEFAULT_DRAFT_M,
  squatBufferM = DEFAULT_SQUAT_BUFFER_M
): number {
  const d = safeNum(depthM, DEFAULT_DEPTH_M);
  const draft = Math.max(0, safeNum(draftM, DEFAULT_DRAFT_M));
  const buffer = Math.max(0, safeNum(squatBufferM, DEFAULT_SQUAT_BUFFER_M));
  return +(d - (draft + buffer)).toFixed(2);
}

export function computeSafetyDepthM(
  draftM = DEFAULT_DRAFT_M,
  squatBufferM = DEFAULT_SQUAT_BUFFER_M,
  safetyMarginM = 1.0
): number {
  const draft = Math.max(0, safeNum(draftM, DEFAULT_DRAFT_M));
  const buffer = Math.max(0, safeNum(squatBufferM, DEFAULT_SQUAT_BUFFER_M));
  const margin = Math.max(0, safeNum(safetyMarginM, 1.0));
  return +(draft + buffer + margin).toFixed(2);
}

export function polarToSvg(
  cx: number,
  cy: number,
  radius: number,
  angleDegCwFromTop: number
): { x: number; y: number } {
  const rad = degToRad(normalize360(angleDegCwFromTop) - 90);
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function computeGustSpreadKn(windKn: unknown, gustKn: unknown): number | null {
  const w = safeNum(windKn, Number.NaN);
  const g = safeNum(gustKn, Number.NaN);
  if (!Number.isFinite(w) || !Number.isFinite(g)) return null;
  return Math.max(0, +(g - w).toFixed(1));
}

export function classifySquallRisk({
  windKn,
  gustKn,
  baroDelta3h,
}: SquallRiskInput): SquallRiskResult {
  const w = Math.max(0, safeNum(windKn, 0));
  const g = Math.max(w, safeNum(gustKn, w));
  const spread = computeGustSpreadKn(w, g) ?? 0;
  const drop = safeNum(baroDelta3h, 0);

  let level: SquallRiskResult['level'] = 'LOW';
  if (g >= 34 || spread >= 15 || drop <= -4.0) {
    level = 'SEVERE';
  } else if (g >= 25 || spread >= 10 || drop <= -2.5) {
    level = 'HIGH';
  } else if (g >= 18 || spread >= 6 || drop <= -1.2) {
    level = 'MODERATE';
  }

  return {
    level,
    gustSpreadKn: spread,
    baroDelta3h: +drop.toFixed(1),
  };
}
