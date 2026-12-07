import { describe, expect, it } from 'vitest';
import {
  alignTideToChartDatumLatM,
  angularDiffDeg,
  classifySquallRisk,
  computeSetDriftLeeway,
  computeUkcM,
  evaluateShoalCoupling,
  evaluateTideAdjustedUkc,
  resolveDepthBelowWaterlineM,
} from './marineMath';

describe('marineMath — vertical datum & UKC helpers', () => {
  it('aligns MSL positive datumOffsetM above Chart Datum (LAT)', () => {
    const res = alignTideToChartDatumLatM(1.2, {
      datumRef: 'MSL',
      datumOffsetM: 2.15,
    });
    expect(res.tideAboveLatM).toBe(3.35);
    expect(res.effectiveDatumOffsetM).toBe(2.15);
    expect(res.warnings).toHaveLength(0);
  });

  it('keeps datumOffsetM = 0 for CHART_DATUM_LAT', () => {
    const res = alignTideToChartDatumLatM(0.85, {
      datumRef: 'CHART_DATUM_LAT',
      datumOffsetM: 0,
    });
    expect(res.tideAboveLatM).toBe(0.85);
    expect(res.warnings).toHaveLength(0);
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
    expect(res.tideAboveLatM).toBe(2.0);
    expect(res.depthBelowWaterlineM).toBe(14.0);
    expect(res.ukcM).toBe(11.5);
    expect(res.status).toBe('CAUTION');
    expect(res.warnings.length).toBeGreaterThanOrEqual(1);
  });

  it('supports negative chartedDepthLatM drying heights and clamps water depth at 0', () => {
    const dryingOut = evaluateTideAdjustedUkc({
      chartedDepthLatM: -1.8,
      astroHeightM: 0.9,
      datum: { datumRef: 'CHART_DATUM_LAT', datumOffsetM: 0 },
      draftM: 1.9,
      squatM: 0.2,
      bufferM: 1.0,
    });
    expect(dryingOut.depthBelowWaterlineM).toBe(0);
    expect(dryingOut.ukcM).toBe(-2.1);
    expect(dryingOut.status).toBe('HAZARD');

    const covered = evaluateTideAdjustedUkc({
      chartedDepthLatM: -1.8,
      astroHeightM: 4.5,
      datum: { datumRef: 'CHART_DATUM_LAT', datumOffsetM: 0 },
      draftM: 1.9,
      squatM: 0.2,
      bufferM: 1.0,
    });
    expect(covered.depthBelowWaterlineM).toBe(2.7);
    expect(covered.ukcM).toBe(0.6);
    expect(covered.status).toBe('CAUTION');
  });

  it('resolves transducer depth without double-counting draft or tide', () => {
    const belowXducer = resolveDepthBelowWaterlineM({
      rawSounderDepthM: 5.2,
      transducerBelowWaterlineM: 0.8,
      vesselDraftM: 1.9,
    });
    expect(belowXducer.depthBelowWaterlineM).toBe(6.0);
    expect(belowXducer.ukcFromSounderM).toBe(4.1);

    const belowKeel = resolveDepthBelowWaterlineM({
      rawSounderDepthM: 3.5,
      transducerBelowWaterlineM: 0.8,
      isBelowKeel: true,
      vesselDraftM: 1.9,
    });
    expect(belowKeel.depthBelowWaterlineM).toBe(5.4);
    expect(belowKeel.ukcFromSounderM).toBe(3.5);
  });

  it('preserves existing UKC, shoal coupling, set/drift, angular diff, and squall helpers', () => {
    expect(computeUkcM(5.0, 1.9, 0.6)).toBe(2.5);
    expect(
      evaluateShoalCoupling({ depthM: 2.0, draftM: 1.9, squatM: 0.2, bufferM: 1.0 }).status
    ).toBe('HAZARD');
    expect(angularDiffDeg(350, 10)).toBe(20);

    const sd = computeSetDriftLeeway({
      hdgDeg: 90,
      stwKn: 6,
      currentDirDeg: 90,
      currentSpeedKn: 1.5,
      leewayDeg: 0,
    });
    expect(sd.sogKn).toBe(7.5);
    expect(sd.cogDeg).toBe(90);

    const sq = classifySquallRisk({ windKn: 15, gustKn: 35, baroDelta3h: 0 });
    expect(sq.level).toBe('SEVERE');
  });
});
