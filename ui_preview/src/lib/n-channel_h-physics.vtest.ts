import { describe, expect, it } from 'vitest';
import {
  computeOverfallsIndex,
  evaluateNarrowsPhysics,
  haversineNm,
  type NarrowsChannelProfile,
} from './n-channel_h-physics';

const HURST_NARROWS_PROFILE: NarrowsChannelProfile = {
  id: 'hurst-narrows',
  name: 'Hurst Narrows',
  latDeg: 50.706,
  lonDeg: -1.552,
  activationRadiusNm: 2.0,
  channelAxisDeg: 70,
  approachAreaM2: 18000,
  throatAreaM2: 6000,
  dischargeCoeff: 0.85,
  maxCredibleDriftKn: 9.0,
  headGradientMPerKm: 0.4,
  aisCalibrationFactor: 1.0,
};

describe('n-channel_h-physics — narrow-channel & overfalls evaluation', () => {
  it('computes accurate haversine distance in nautical miles', () => {
    const d = haversineNm(50.0, -1.5, 51.0, -1.5);
    expect(d).toBeGreaterThan(59.8);
    expect(d).toBeLessThan(60.2);
  });

  it('activates Venturi amplification, axis alignment, and overfalls scoring inside narrows', () => {
    const res = evaluateNarrowsPhysics({
      profile: HURST_NARROWS_PROFILE,
      latDeg: 50.706,
      lonDeg: -1.552,
      hdgDeg: 250,
      stwKn: 6.0,
      baseSetDeg: 75,
      baseDriftKn: 2.2,
      windDirDeg: 75,
      windKn: 24,
      draftM: 1.9,
      minutesToSlack: 40,
    });

    expect(res.isWithinZone).toBe(true);
    expect(res.distanceNm).toBe(0);
    expect(res.constrictionRatio).toBe(3.0);
    expect(res.amplifiedDriftKn).toBeGreaterThan(2.2);
    expect(res.windOppositionDeg).toBeGreaterThan(160);
    expect(res.overfallsIndex).toBeGreaterThanOrEqual(65);
    expect(res.advisoryFlags).toContain('NARROWS_ACTIVE');
    expect(res.advisoryFlags).toContain('OVERFALLS_RISK');
  });

  it('stays outside narrows zone when vessel is beyond activationRadiusNm', () => {
    const res = evaluateNarrowsPhysics({
      profile: HURST_NARROWS_PROFILE,
      latDeg: 50.65,
      lonDeg: -1.62,
      hdgDeg: 70,
      stwKn: 6.0,
      baseSetDeg: 70,
      baseDriftKn: 1.0,
      windDirDeg: 225,
      windKn: 12,
    });

    expect(res.isWithinZone).toBe(false);
    expect(res.amplifiedDriftKn).toBe(1.0);
    expect(res.riskLevel).toBe('NONE');
    expect(res.advisoryFlags).not.toContain('NARROWS_ACTIVE');
  });

  it('clamps amplified drift to maxCredibleDriftKn and flags DRIFT_CLAMPED', () => {
    const res = evaluateNarrowsPhysics({
      profile: { ...HURST_NARROWS_PROFILE, maxCredibleDriftKn: 4.5 },
      latDeg: 50.706,
      lonDeg: -1.552,
      hdgDeg: 70,
      baseSetDeg: 70,
      baseDriftKn: 3.5,
      windDirDeg: 180,
      windKn: 10,
    });

    expect(res.amplifiedDriftKn).toBe(4.5);
    expect(res.advisoryFlags).toContain('DRIFT_CLAMPED');
  });

  it('flags COORDS_UNAVAILABLE when coordinates are invalid or missing', () => {
    const res = evaluateNarrowsPhysics({
      profile: HURST_NARROWS_PROFILE,
      latDeg: Number.NaN,
      lonDeg: null,
      hdgDeg: 90,
      baseSetDeg: 90,
      baseDriftKn: 1.2,
    });

    expect(res.distanceNm).toBeNull();
    expect(res.isWithinZone).toBe(false);
    expect(res.advisoryFlags).toContain('COORDS_UNAVAILABLE');
  });

  it('increases overfalls index monotonically with head-on wind opposition', () => {
    const beamWind = computeOverfallsIndex(3.0, 22, 90);
    const opposingWind = computeOverfallsIndex(3.0, 22, 180);
    expect(opposingWind).toBeGreaterThan(beamWind);
  });
});
