import {
  angularDiffDeg,
  clampNum,
  DEFAULT_DRAFT_M,
  DEFAULT_STW_KN,
  DEFAULT_WIND_DIR_DEG,
  DEFAULT_WIND_KN,
  degToRad,
  normalize360,
  radToDeg,
  safeNum,
  wrap180,
} from './marineMath';

export type NarrowsRiskLevel = 'NONE' | 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';

export interface NarrowsChannelProfile {
  id: string;
  name: string;
  /** Center / throat reference coordinates (decimal degrees). */
  latDeg: number;
  lonDeg: number;
  /** Radius in nautical miles around the throat where local narrows physics activates. */
  activationRadiusNm: number;
  /** Primary channel flood/ebb axis orientation in degrees true (0..360). */
  channelAxisDeg: number;
  /** Open-water approach cross-sectional area (m^2). */
  approachAreaM2: number;
  /** Constricted throat cross-sectional area (m^2). */
  throatAreaM2: number;
  /** Empirical discharge / friction loss coefficient in (0.1, 1.5], default 0.82. */
  dischargeCoeff?: number;
  /** Hard physical speed cap in knots for sanity guarding, default 14 kn. */
  maxCredibleDriftKn?: number;
  /** Optional hydraulic head gradient (m elevation delta per km), default 0. */
  headGradientMPerKm?: number;
  /** Optional AIS-derived calibration multiplier in [0.5, 1.5], default 1.0. */
  aisCalibrationFactor?: number;
}

export interface NarrowsPhysicsInput {
  profile: NarrowsChannelProfile;
  /** Vessel latitude in decimal degrees. */
  latDeg: unknown;
  /** Vessel longitude in decimal degrees. */
  lonDeg: unknown;
  /** Vessel heading in degrees true (0..360). */
  hdgDeg: unknown;
  /** Vessel speed through water in knots. */
  stwKn?: unknown;
  /** Baseline offshore/regional tidal stream set (direction flow moves TOWARD, 0..360). */
  baseSetDeg: unknown;
  /** Baseline offshore/regional tidal stream drift speed (knots). */
  baseDriftKn: unknown;
  /** True wind direction (direction wind blows FROM, 0..360). */
  windDirDeg?: unknown;
  /** True wind speed in knots. */
  windKn?: unknown;
  /** Vessel static draft in meters. */
  draftM?: number;
  /** Optional minutes until next slack water (if known upstream). */
  minutesToSlack?: number | null;
}

export interface NarrowsPhysicsResult {
  zoneId: string;
  zoneName: string;
  distanceNm: number | null;
  isWithinZone: boolean;
  constrictionRatio: number;
  amplifiedDriftKn: number;
  effectiveSetDeg: number;
  channelAlignmentDeg: number;
  /** Angle in degrees [0..180] between wind travel direction and tidal flow direction (180 = direct head-on opposition). */
  windOppositionDeg: number;
  overfallsIndex: number;
  dynamicSquatM: number;
  slackWindowMinutes: number;
  riskLevel: NarrowsRiskLevel;
  advisoryFlags: string[];
  notes: string[];
}

const EARTH_RADIUS_NM = 3440.065;

function hasValidCoords(latDeg: unknown, lonDeg: unknown): boolean {
  if (typeof latDeg === 'boolean' || typeof lonDeg === 'boolean') return false;
  if (latDeg === null || latDeg === undefined || lonDeg === null || lonDeg === undefined) {
    return false;
  }
  const lat = safeNum(latDeg, Number.NaN);
  const lon = safeNum(lonDeg, Number.NaN);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

/**
 * Computes great-circle distance in nautical miles between two WGS84 points
 * using marineMath angle helpers.
 */
export function haversineNm(
  lat1Deg: unknown,
  lon1Deg: unknown,
  lat2Deg: unknown,
  lon2Deg: unknown
): number {
  const lat1 = safeNum(lat1Deg, 0);
  const lon1 = safeNum(lon1Deg, 0);
  const lat2 = safeNum(lat2Deg, 0);
  const lon2 = safeNum(lon2Deg, 0);

  const dLat = degToRad(lat2 - lat1);
  const dLon = degToRad(lon2 - lon1);
  const rLat1 = degToRad(lat1);
  const rLat2 = degToRad(lat2);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return +(EARTH_RADIUS_NM * radToDeg(c) * (Math.PI / 180)).toFixed(2);
}

/**
 * Computes a normalized 0..100 overfalls / steep-sea risk index from
 * amplified stream speed, wind speed, and wind-vs-tide opposition angle.
 * windOppositionDeg = 180 means wind and tidal stream are directly opposed.
 */
export function computeOverfallsIndex(
  driftKn: number,
  windKn: number,
  windOppositionDeg: number
): number {
  const drift = Math.max(0, safeNum(driftKn, 0));
  const wind = Math.max(0, safeNum(windKn, 0));
  const opp = clampNum(safeNum(windOppositionDeg, 0), 0, 180);

  // Smoothly ramps from 0 at 90 deg cross-flow to 1 at 180 deg head-on opposition.
  const oppositionFactor = clampNum((opp - 90) / 90, 0, 1);
  const rawScore = drift * 12 + wind * 1.1 * (0.25 + 0.75 * oppositionFactor);

  return Math.round(clampNum(rawScore, 0, 100));
}

/**
 * Evaluates narrow-channel / headland hydraulics, overfalls risk, dynamic squat,
 * and transit slack-window guidance for a given channel profile.
 */
export function evaluateNarrowsPhysics({
  profile,
  latDeg,
  lonDeg,
  hdgDeg,
  stwKn = DEFAULT_STW_KN,
  baseSetDeg,
  baseDriftKn,
  windDirDeg = DEFAULT_WIND_DIR_DEG,
  windKn = DEFAULT_WIND_KN,
  draftM = DEFAULT_DRAFT_M,
  minutesToSlack = null,
}: NarrowsPhysicsInput): NarrowsPhysicsResult {
  const advisoryFlags: string[] = [];
  const notes: string[] = [];

  const coordsValid = hasValidCoords(latDeg, lonDeg);
  const distanceNm = coordsValid
    ? haversineNm(latDeg, lonDeg, profile.latDeg, profile.lonDeg)
    : null;

  if (!coordsValid) {
    advisoryFlags.push('COORDS_UNAVAILABLE');
    notes.push('Vessel coordinates missing or invalid; narrows zone activation skipped.');
  }

  const radiusNm = Math.max(0.1, safeNum(profile.activationRadiusNm, 2.0));
  const isWithinZone = distanceNm !== null && distanceNm <= radiusNm;

  const approachArea = Math.max(1, safeNum(profile.approachAreaM2, 1000));
  const throatArea = Math.max(1, safeNum(profile.throatAreaM2, approachArea));
  const constrictionRatio = +(approachArea / throatArea).toFixed(2);

  const cd = clampNum(safeNum(profile.dischargeCoeff, 0.82), 0.1, 1.5);
  const aisCal = clampNum(safeNum(profile.aisCalibrationFactor, 1.0), 0.5, 1.5);
  const headGradient = Math.max(0, safeNum(profile.headGradientMPerKm, 0));
  const maxDrift = Math.max(1, safeNum(profile.maxCredibleDriftKn, 14));

  const baseDrift = Math.max(0, safeNum(baseDriftKn, 0));
  const baseSet = normalize360(safeNum(baseSetDeg, 0));
  const channelAxis = normalize360(safeNum(profile.channelAxisDeg, baseSet));

  // Pick the flood or ebb end of channelAxis closer to baseSet, then blend toward it.
  const toAxisDeg = angularDiffDeg(baseSet, channelAxis);
  const toOppositeAxisDeg = angularDiffDeg(baseSet, normalize360(channelAxis + 180));
  const alignedAxisDeg =
    toAxisDeg <= toOppositeAxisDeg ? channelAxis : normalize360(channelAxis + 180);

  const axisBlend = isWithinZone ? 0.65 : 0.15;
  const deltaToAxis = wrap180(alignedAxisDeg - baseSet);
  const effectiveSetDeg = +normalize360(baseSet + deltaToAxis * axisBlend).toFixed(1);

  const headBoostKn = isWithinZone ? headGradient * 0.15 : 0;
  const rawAmplified = isWithinZone
    ? (baseDrift * constrictionRatio + headBoostKn) * cd * aisCal
    : baseDrift;

  if (rawAmplified > maxDrift) {
    advisoryFlags.push('DRIFT_CLAMPED');
    notes.push(
      `Amplified stream (${rawAmplified.toFixed(2)} kn) clamped to profile cap (${maxDrift} kn).`
    );
  }

  const amplifiedDriftKn = +clampNum(rawAmplified, 0, maxDrift).toFixed(2);
  const heading = normalize360(safeNum(hdgDeg, 0));
  const channelAlignmentDeg = +angularDiffDeg(heading, channelAxis).toFixed(1);

  // windDirDeg is direction wind blows FROM; windBlowsTowardDeg is direction wind travels TOWARD.
  // Opposition = 180 deg when wind travels directly against effectiveSetDeg (tidal flow direction).
  const wind = Math.max(0, safeNum(windKn, 0));
  const windFromDeg = normalize360(safeNum(windDirDeg, 0));
  const windBlowsTowardDeg = normalize360(windFromDeg + 180);
  const windOppositionDeg = +angularDiffDeg(windBlowsTowardDeg, effectiveSetDeg).toFixed(1);

  const overfallsIndex = computeOverfallsIndex(
    amplifiedDriftKn,
    wind,
    windOppositionDeg
  );

  const speedThroughWater = Math.max(0, safeNum(stwKn, DEFAULT_STW_KN));
  const effectiveDraft = Math.max(0.2, safeNum(draftM, DEFAULT_DRAFT_M));
  const dynamicSquatM = +clampNum(
    0.015 * speedThroughWater * (amplifiedDriftKn / Math.max(1, maxDrift)) * (effectiveDraft / 2.0),
    0,
    1.2
  ).toFixed(2);

  const slackWindowMinutes = Math.max(
    10,
    Math.round(60 / Math.max(0.5, amplifiedDriftKn))
  );

  if (isWithinZone) {
    advisoryFlags.push('NARROWS_ACTIVE');
    notes.push(
      `Inside ${profile.name} (${distanceNm} nm); constriction ratio ${constrictionRatio}x.`
    );
  }

  if (overfallsIndex >= 65) {
    advisoryFlags.push('OVERFALLS_RISK');
  } else if (overfallsIndex >= 35) {
    advisoryFlags.push('WIND_OVER_TIDE_CAUTION');
  }

  if (typeof minutesToSlack === 'number' && Number.isFinite(minutesToSlack)) {
    if (Math.abs(minutesToSlack) > slackWindowMinutes) {
      advisoryFlags.push('OUTSIDE_SLACK_WINDOW');
    }
  }

  let riskLevel: NarrowsRiskLevel = 'NONE';
  if (!isWithinZone && overfallsIndex < 35) {
    riskLevel = 'NONE';
  } else if (
    overfallsIndex >= 75 ||
    (isWithinZone && amplifiedDriftKn >= 6.0 && windOppositionDeg >= 135)
  ) {
    riskLevel = 'SEVERE';
  } else if (overfallsIndex >= 50 || (isWithinZone && amplifiedDriftKn >= 4.0)) {
    riskLevel = 'HIGH';
  } else if (overfallsIndex >= 25 || isWithinZone) {
    riskLevel = 'MODERATE';
  } else {
    riskLevel = 'LOW';
  }

  return {
    zoneId: profile.id,
    zoneName: profile.name,
    distanceNm,
    isWithinZone,
    constrictionRatio,
    amplifiedDriftKn,
    effectiveSetDeg,
    channelAlignmentDeg,
    windOppositionDeg,
    overfallsIndex,
    dynamicSquatM,
    slackWindowMinutes,
    riskLevel,
    advisoryFlags,
    notes,
  };
}
