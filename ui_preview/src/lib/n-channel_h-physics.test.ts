import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOverfallsIndex,
  evaluateNarrowsPhysics,
  haversineNm,
  type NarrowsChannelProfile,
} from './n-channel_h-physics.js';

const HURST_NARROWS_PROFILE: NarrowsChannelProfile = {
  id: 'hurst-narrows',
  name: 'Hurst Narrows',
  latDeg: 50.706,
  lonDeg: -1.552,
  activationRadiusNm: 2.0,
  channelAxisDeg: 70, // ENE/WSW flood-ebb axis
  approachAreaM2: 18000,
  throatAreaM2: 6000, // 3.0x constriction ratio
  dischargeCoeff: 0.85,
  maxCredibleDriftKn: 9.0,
  headGradientMPerKm: 0.4,
  aisCalibrationFactor: 1.0,
};

describe('n-channel_h-physics — narrow-channel & overfalls evaluation', () => {
  it('computes accurate haversine distance in nautical miles', () => {
    // ~1.00 nm north along the same meridian
    const d = haversineNm(50.0, -1.5, 51.0, -1.5);
    assert.ok(d > 59.8 && d < 60.2, `Expected ~60 nm, got ${d}`);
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
      // Wind from 075 deg (blowing toward 255 deg) directly against ~73 deg stream
      windDirDeg: 75,
      windKn: 24,
      draftM: 1.9,
      minutesToSlack: 40,
    });

    assert.equal(res.isWithinZone, true);
    assert.equal(res.distanceNm, 0);
    assert.equal(res.constrictionRatio, 3.0);
    assert.ok(res.amplifiedDriftKn > 2.2);
    assert.ok(res.windOppositionDeg > 160);
    assert.ok(res.overfallsIndex >= 65);
    assert.ok(res.advisoryFlags.includes('NARROWS_ACTIVE'));
    assert.ok(res.advisoryFlags.includes('OVERFALLS_RISK'));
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

    assert.equal(res.isWithinZone, false);
    assert.equal(res.amplifiedDriftKn, 1.0);
    assert.equal(res.riskLevel, 'NONE');
    assert.ok(!res.advisoryFlags.includes('NARROWS_ACTIVE'));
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

    assert.equal(res.amplifiedDriftKn, 4.5);
    assert.ok(res.advisoryFlags.includes('DRIFT_CLAMPED'));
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

    assert.equal(res.distanceNm, null);
    assert.equal(res.isWithinZone, false);
    assert.ok(res.advisoryFlags.includes('COORDS_UNAVAILABLE'));
  });

  it('increases overfalls index monotonically with head-on wind opposition', () => {
    const beamWind = computeOverfallsIndex(3.0, 22, 90);
    const opposingWind = computeOverfallsIndex(3.0, 22, 180);
    assert.ok(opposingWind > beamWind);
  });
});
