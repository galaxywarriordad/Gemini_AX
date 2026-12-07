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

export type BaroTrendDirection = 'RISING_FAST' | 'RISING' | 'STEADY' | 'FALLING' | 'FALLING_FAST';

export type DatumReference =
  | 'CHART_DATUM_LAT'
  | 'MSL'
  | 'LOCAL_DATUM'
  | 'UNVERIFIED';

export type ShoalStatus = 'SAFE' | 'CAUTION' | 'HAZARD';

export interface VerticalDatumInput {
  /**
   * Offset in meters from Chart Datum (LAT) to the harmonic model reference.
   * Signed POSITIVE when the harmonic reference sits ABOVE Chart Datum (e.g., MSL > LAT).
   * Zero when already referenced to Chart Datum (LAT).
   */
  datumOffsetM?: number;
  datumRef: DatumReference;
}

export interface SounderDepthInput {
  /** Raw depth reading reported by the echo sounder in meters. */
  rawSounderDepthM: unknown;
  /**
   * Distance in meters from the static waterline down to the transducer face.
   * Positive when transducer is below waterline.
   */
  transducerBelowWaterlineM?: number;
  /**
   * Set true if the sounder is already configured to output clearance below keel
   * rather than below transducer face.
   */
  isBelowKeel?: boolean;
  /** Vessel static draft in meters (waterline to lowest keel point). */
  vesselDraftM?: number;
}

export interface SounderDepthResult {
  depthBelowWaterlineM: number;
  ukcFromSounderM: number;
  warnings: string[];
}

export interface TideAdjustedUkcInput {
  /**
   * Charted depth referenced to Chart Datum (LAT), in meters (positive downward;
   * negative values represent drying heights above Chart Datum).
   */
  chartedDepthLatM: unknown;
  /** Predicted astronomical tide height in meters relative to the harmonic model datum. */
  astroHeightM: unknown;
  /** Optional meteorological surge / barometric offset in meters (positive = higher water). */
  surgeOffsetM?: unknown;
  /** Vertical datum metadata for aligning astroHeightM with Chart Datum (LAT). */
  datum: VerticalDatumInput;
  /** Vessel static draft in meters (waterline to lowest keel point). */
  draftM?: number;
  /** Dynamic hydrodynamic squat allowance in meters (default DEFAULT_SQUAT_BUFFER_M). */
  squatM?: number;
  /** Minimum desired safety clearance margin under keel+squat in meters (default DEFAULT_BUFFER_M). */
  bufferM?: number;
}

export interface TideAdjustedUkcResult {
  /** Aligned height of tide above Chart Datum (LAT) in meters. */
  tideAboveLatM: number;
  /** Effective water depth below static waterline in meters (clamped >= 0). */
  depthBelowWaterlineM: number;
  /** Under-keel clearance in meters: depthBelowWaterlineM - (draftM + squatM). */
  ukcM: number;
  /** Minimum safe water depth below waterline in meters: draftM + squatM + bufferM. */
  safetyDepthM: number;
  /** Net margin above safetyDepthM in meters (ukcM - bufferM). */
  marginAboveBufferM: number;
  /** Hard safety classification aligned with evaluateShoalCoupling. */
  status: ShoalStatus;
  /** Explicit advisory/warning notes (e.g., UNVERIFIED datum fallback). */
  warnings: string[];
}

export interface SetDriftLeewayInput {
  hdgDeg: number;
  stwKn: number;
  currentDirDeg: number;
  currentSpeedKn: number;
  leewayDeg?: number;
}

export interface SetDriftLeewayResult {
  cogDeg: number;
  sogKn: number;
  trackDeg: number;
  setDeg: number;
  driftKn: number;
  leewayDeg: number;
}

export interface ShoalCouplingInput {
  depthM: number;
  draftM?: number;
  bufferM?: number;
  squatM?: number;
}

export interface ShoalCouplingResult {
  ukcM: number;
  safetyDepthM: number;
  status: ShoalStatus;
}

export const CHART_ORIENTATIONS: readonly ChartOrientation[] = [
  'NORTH_UP',
  'HEAD_UP',
  'COURSE_UP',
] as const;

// Freshness & staleness thresholds (ms)
export const GNSS_MAX_AGE_MS = 5_000;
export const NAV_MAX_AGE_MS = 2_000;
export const AIS_STALE_THRESHOLD_MS = 600_000;
export const BARO_HISTORY_WINDOW_MS = 3 * 60 * 60 * 1000;
export const DEFAULT_TELEMETRY_STALE_MS = 15_000;

// Alert & safety thresholds
export const CPA_ALERT_THRESHOLD_NM = 0.5;
export const TCPA_ALERT_THRESHOLD_SEC = 300;
export const MIN_SAFE_UKC_M = 1.5;
export const LOW_BATTERY_THRESHOLD_V = 12.2;
export const LOW_SOC_THRESHOLD_PCT = 25;

// Navigation, chart, depth & weather defaults
export const DEFAULT_HDG_DEG = 240;
export const DEFAULT_COG_DEG = 242;
export const DEFAULT_SOG_KN = 6.2;
export const DEFAULT_STW_KN = 6.0;
export const DEFAULT_LEEWAY_DEG = 0;
export const DEFAULT_CURRENT_DIR_DEG = 120;
export const DEFAULT_CURRENT_SPEED_KN = 0.8;
export const DEFAULT_DEPTH_M = 14.5;
export const DEFAULT_TRANSDUCER_BELOW_WL_M = 0;
export const DEFAULT_WIND_KN = 16.0;
export const DEFAULT_WIND_DIR_DEG = 225;
export const DEFAULT_GUST_KN = 20.5;
export const DEFAULT_BARO_HPA = 1016;
export const DEFAULT_BARO_DELTA_3H = 0;
export const DEFAULT_DRAFT_M = 1.9;
export const DEFAULT_BUFFER_M = 1.0;
export const DEFAULT_SQUAT_BUFFER_M = 0.6;
export const DEFAULT_FOUR_COLOUR_DEPTH = true;
export const DEFAULT_SOUNDINGS_S = true;
export const DEFAULT_CHART_SCALE_K = 25;
export const DEFAULT_CHART_ORIENTATION: ChartOrientation = 'NORTH_UP';

// Power, water & thermal defaults
export const DEFAULT_BATTERY_PCT = 85;
export const DEFAULT_BATTERY_V = 13.2;
export const DEFAULT_NET_CURRENT_A = -4.2;
export const DEFAULT_CHARGE_SOURCE = 'SOLAR / MPPT';
export const DEFAULT_BILGE_DRY = true;
export const DEFAULT_FREEZER_TEMP_C = -18;
export const DEFAULT_FRIDGE_TEMP_C = 4;
export const DEFAULT_TANK_PCT = 78;
export const DEFAULT_RO_PCT = 90;
export const DEFAULT_SOLAR_W = 0;
export const DEFAULT_SHORE_POWER = false;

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

export function angularDiffDeg(aDeg: unknown, bDeg: unknown): number {
  return Math.abs(wrap180(safeNum(aDeg, 0) - safeNum(bDeg, 0)));
}

export function knotsToMps(kn: unknown): number {
  return +(Math.max(0, safeNum(kn, 0)) * 0.514444).toFixed(2);
}

export function mpsToKnots(mps: unknown): number {
  return +(Math.max(0, safeNum(mps, 0)) / 0.514444).toFixed(2);
}

export function inferBaroTrend(delta3h: unknown): BaroTrendDirection {
  const d = safeNum(delta3h, 0);
  if (d >= 3.0) return 'RISING_FAST';
  if (d >= 1.0) return 'RISING';
  if (d <= -3.0) return 'FALLING_FAST';
  if (d <= -1.0) return 'FALLING';
  return 'STEADY';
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

/**
 * Resolves a live echo-sounder reading into depth below static waterline without
 * double-counting transducer offset or mixing in astronomical tide height.
 */
export function resolveDepthBelowWaterlineM({
  rawSounderDepthM,
  transducerBelowWaterlineM = DEFAULT_TRANSDUCER_BELOW_WL_M,
  isBelowKeel = false,
  vesselDraftM = DEFAULT_DRAFT_M,
}: SounderDepthInput): SounderDepthResult {
  const warnings: string[] = [];
  const rawDepth = safeNum(rawSounderDepthM, Number.NaN);
  const xducerBelowWl = Math.max(0, safeNum(transducerBelowWaterlineM, DEFAULT_TRANSDUCER_BELOW_WL_M));
  const draft = Math.max(0, safeNum(vesselDraftM, DEFAULT_DRAFT_M));

  if (!Number.isFinite(rawDepth) || rawDepth < 0) {
    warnings.push('Invalid or negative rawSounderDepthM; defaulting depthBelowWaterlineM to 0.');
    return {
      depthBelowWaterlineM: 0,
      ukcFromSounderM: +(-draft).toFixed(2),
      warnings,
    };
  }

  const depthBelowWaterlineM = isBelowKeel
    ? +(rawDepth + draft).toFixed(2)
    : +(rawDepth + xducerBelowWl).toFixed(2);

  const ukcFromSounderM = +(depthBelowWaterlineM - draft).toFixed(2);

  return {
    depthBelowWaterlineM,
    ukcFromSounderM,
    warnings,
  };
}

/**
 * Aligns astronomical tide height from its model datum to Chart Datum (LAT)
 * using datumOffsetM (signed positive when model datum sits above LAT).
 */
export function alignTideToChartDatumLatM(
  astroHeightM: unknown,
  datum: VerticalDatumInput,
  surgeOffsetM: unknown = 0
): {
  tideAboveLatM: number;
  effectiveDatumOffsetM: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  const astro = safeNum(astroHeightM, 0);
  const surge = safeNum(surgeOffsetM, 0);
  const rawOffset = safeNum(datum?.datumOffsetM, 0);
  const datumRef: DatumReference = datum?.datumRef ?? 'UNVERIFIED';

  if (datumRef === 'UNVERIFIED') {
    warnings.push(
      'Datum reference is UNVERIFIED; forcing datumOffsetM to 0 and elevating minimum status to CAUTION.'
    );
    return {
      tideAboveLatM: +(astro + surge).toFixed(2),
      effectiveDatumOffsetM: 0,
      warnings,
    };
  }

  if (datumRef === 'CHART_DATUM_LAT' && Math.abs(rawOffset) > 1e-6) {
    warnings.push(
      `datumRef is CHART_DATUM_LAT but non-zero datumOffsetM (${rawOffset}m) was supplied; applying offset explicitly.`
    );
  }

  return {
    tideAboveLatM: +(astro + rawOffset + surge).toFixed(2),
    effectiveDatumOffsetM: rawOffset,
    warnings,
  };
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
  safetyMarginM = DEFAULT_BUFFER_M
): number {
  const draft = Math.max(0, safeNum(draftM, DEFAULT_DRAFT_M));
  const buffer = Math.max(0, safeNum(squatBufferM, DEFAULT_SQUAT_BUFFER_M));
  const margin = Math.max(0, safeNum(safetyMarginM, DEFAULT_BUFFER_M));
  return +(draft + buffer + margin).toFixed(2);
}

export function evaluateShoalCoupling({
  depthM,
  draftM = DEFAULT_DRAFT_M,
  bufferM = DEFAULT_BUFFER_M,
  squatM = DEFAULT_SQUAT_BUFFER_M,
}: ShoalCouplingInput): ShoalCouplingResult {
  const d = safeNum(depthM, DEFAULT_DEPTH_M);
  const draft = Math.max(0, safeNum(draftM, DEFAULT_DRAFT_M));
  const squat = Math.max(0, safeNum(squatM, DEFAULT_SQUAT_BUFFER_M));
  const buffer = Math.max(0, safeNum(bufferM, DEFAULT_BUFFER_M));
  const ukcM = +(d - (draft + squat)).toFixed(2);
  const safetyDepthM = +(draft + squat + buffer).toFixed(2);

  let status: ShoalStatus = 'SAFE';
  if (ukcM <= 0) {
    status = 'HAZARD';
  } else if (d < safetyDepthM) {
    status = 'CAUTION';
  }

  return { ukcM, safetyDepthM, status };
}

/**
 * Computes tide-adjusted depth below waterline and Under-Keel Clearance (UKC)
 * from a datum-referenced chart sounding (LAT) and predicted tide/surge.
 * Preserves negative chartedDepthLatM (drying heights above LAT) before clamping
 * physical water depth below waterline at 0.
 */
export function evaluateTideAdjustedUkc({
  chartedDepthLatM,
  astroHeightM,
  surgeOffsetM = 0,
  datum,
  draftM = DEFAULT_DRAFT_M,
  squatM = DEFAULT_SQUAT_BUFFER_M,
  bufferM = DEFAULT_BUFFER_M,
}: TideAdjustedUkcInput): TideAdjustedUkcResult {
  const warnings: string[] = [];
  const chartedDepth = safeNum(chartedDepthLatM, 0);
  const buffer = Math.max(0, safeNum(bufferM, DEFAULT_BUFFER_M));
  const datumRef: DatumReference = datum?.datumRef ?? 'UNVERIFIED';

  const aligned = alignTideToChartDatumLatM(astroHeightM, { ...datum, datumRef }, surgeOffsetM);
  warnings.push(...aligned.warnings);

  const rawDepthBelowWaterlineM = chartedDepth + aligned.tideAboveLatM;
  const depthBelowWaterlineM = +Math.max(0, rawDepthBelowWaterlineM).toFixed(2);
  const shoal = evaluateShoalCoupling({
    depthM: depthBelowWaterlineM,
    draftM,
    bufferM: buffer,
    squatM,
  });

  const marginAboveBufferM = +(shoal.ukcM - buffer).toFixed(2);
  let status: ShoalStatus = shoal.status;

  if (datumRef === 'UNVERIFIED' && status === 'SAFE') {
    status = 'CAUTION';
  }

  return {
    tideAboveLatM: aligned.tideAboveLatM,
    depthBelowWaterlineM,
    ukcM: shoal.ukcM,
    safetyDepthM: shoal.safetyDepthM,
    marginAboveBufferM,
    status,
    warnings,
  };
}

export function computeSetDriftLeeway({
  hdgDeg,
  stwKn,
  currentDirDeg,
  currentSpeedKn,
  leewayDeg = 0,
}: SetDriftLeewayInput): SetDriftLeewayResult {
  const heading = normalize360(safeNum(hdgDeg, DEFAULT_HDG_DEG));
  const leeway = safeNum(leewayDeg, DEFAULT_LEEWAY_DEG);
  const trackDeg = normalize360(heading + leeway);
  const stw = Math.max(0, safeNum(stwKn, 0));
  const setDeg = normalize360(safeNum(currentDirDeg, DEFAULT_CURRENT_DIR_DEG));
  const driftKn = Math.max(0, safeNum(currentSpeedKn, DEFAULT_CURRENT_SPEED_KN));

  const vx = stw * Math.sin(degToRad(trackDeg)) + driftKn * Math.sin(degToRad(setDeg));
  const vy = stw * Math.cos(degToRad(trackDeg)) + driftKn * Math.cos(degToRad(setDeg));
  const sogKn = +Math.hypot(vx, vy).toFixed(2);
  const cogDeg =
    Math.hypot(vx, vy) > 1e-6 ? +normalize360(radToDeg(Math.atan2(vx, vy))).toFixed(1) : trackDeg;

  return {
    cogDeg,
    sogKn,
    trackDeg: +trackDeg.toFixed(1),
    setDeg: +setDeg.toFixed(1),
    driftKn: +driftKn.toFixed(2),
    leewayDeg: +leeway.toFixed(1),
  };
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
