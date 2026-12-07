import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  alignTideToChartDatumLatM,
  angularDiffDeg,
  classifySquallRisk,
  computeSetDriftLeeway,
  computeUkcM,
  evaluateShoalCoupling,
  evaluateTideAdjustedUkc,
  resolveDepthBelowWaterlineM,
} from './marineMath.js';

describe('marineMath — vertical datum & UKC helpers', () => {
  it('aligns MSL positive datumOffsetM above Chart Datum (LAT)', () => {
    const res = alignTideToChartDatumLatM(1.2, {
      datumRef: 'MSL',
      datumOffsetM: 2.15,
    });
    assert.equal(res.tideAboveLatM, 3.35);
    assert.equal(res.effectiveDatumOffsetM, 2.15);
    assert.equal(res.warnings.length, 0);
  });

  it('keeps datumOffsetM = 0 for CHART_DATUM_LAT', () => {
    const res = alignTideToChartDatumLatM(0.85, {
      datumRef: 'CHART_DATUM_LAT',
      datumOffsetM: 0,
    });
    assert.equal(res.tideAboveLatM, 0.85);
    assert.equal(res.warnings.length, 0);
  });

  it('forces datumOffsetM = 0 and elevates UNVERIFIED datum UKC to at least CAUTION', () => {
    const res = evaluateTideAdjustedUkc({
      chartedDepthLatM: 12.0,
      astroHeightM: 2.0,
      datum: { datumRef: 'UNVERIFIED', datumOffsetM: 3.5 },
      draftM: 1.9,
      squatM: 0.6,
      bufferM: 1.0,
    });
    // depthBelowWaterlineM = 14.0, ukcM = 11.5 (would normally be SAFE), but UNVERIFIED forces CAUTION
    assert.equal(res.tideAboveLatM, 2.0);
    assert.equal(res.depthBelowWaterlineM, 14.0);
    assert.equal(res.ukcM, 11.5);
    assert.equal(res.status, 'CAUTION');
    assert.ok(res.warnings.length >= 1);
  });

  it('supports negative chartedDepthLatM drying heights and clamps water depth at 0', () => {
    const dryingOut = evaluateTideAdjustedUkc({
      chartedDepthLatM: -1.8, // 1.8m drying height above LAT
      astroHeightM: 0.9, // tide only 0.9m above LAT -> still drying
      datum: { datumRef: 'CHART_DATUM_LAT', datumOffsetM: 0 },
      draftM: 1.9,
      squatM: 0.2,
      bufferM: 1.0,
    });
    assert.equal(dryingOut.depthBelowWaterlineM, 0);
    assert.equal(dryingOut.ukcM, -2.1);
    assert.equal(dryingOut.status, 'HAZARD');

    const covered = evaluateTideAdjustedUkc({
      chartedDepthLatM: -1.8,
      astroHeightM: 4.5, // 2.7m water above drying height
      datum: { datumRef: 'CHART_DATUM_LAT', datumOffsetM: 0 },
      draftM: 1.9,
      squatM: 0.2,
      bufferM: 1.0,
    });
    assert.equal(covered.depthBelowWaterlineM, 2.7);
    assert.equal(covered.ukcM, 0.6);
    assert.equal(covered.status, 'CAUTION');
  });

  it('resolves transducer depth without double-counting draft or tide', () => {
    const belowXducer = resolveDepthBelowWaterlineM({
      rawSounderDepthM: 5.2,
      transducerBelowWaterlineM: 0.8,
      vesselDraftM: 1.9,
    });
    assert.equal(belowXducer.depthBelowWaterlineM, 6.0);
    assert.equal(belowXducer.ukcFromSounderM, 4.1);

    const belowKeel = resolveDepthBelowWaterlineM({
      rawSounderDepthM: 3.5,
      transducerBelowWaterlineM: 0.8,
      isBelowKeel: true,
      vesselDraftM: 1.9,
    });
    assert.equal(belowKeel.depthBelowWaterlineM, 5.4);
    assert.equal(belowKeel.ukcFromSounderM, 3.5);
  });

  it('preserves existing UKC, shoal coupling, set/drift, angular diff, and squall helpers', () => {
    assert.equal(computeUkcM(5.0, 1.9, 0.6), 2.5);
    assert.equal(evaluateShoalCoupling({ depthM: 2.0, draftM: 1.9, squatM: 0.2, bufferM: 1.0 }).status, 'HAZARD');
    assert.equal(angularDiffDeg(350, 10), 20);

    const sd = computeSetDriftLeeway({
      hdgDeg: 90,
      stwKn: 6,
      currentDirDeg: 90,
      currentSpeedKn: 1.5,
      leewayDeg: 0,
    });
    assert.equal(sd.sogKn, 7.5);
    assert.equal(sd.cogDeg, 90);

    const sq = classifySquallRisk({ windKn: 15, gustKn: 35, baroDelta3h: 0 });
    assert.equal(sq.level, 'SEVERE');
  });
});
