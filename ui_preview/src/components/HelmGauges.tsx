import { useState } from 'react';
import type { TelemetryState } from '@/types/marineUi';

export type ShoalAlertLevel = 'NOMINAL' | 'CAUTION' | 'WARNING';

export interface SetDriftLeewayResult {
  waterN: number;
  waterE: number;
  groundN: number;
  groundE: number;
  driftN: number;
  driftE: number;
  driftKn: number;
  setDeg: number;
  leewayDeg: number;
}

export interface ShoalCouplingResult {
  keelClearanceM: number;
  driftTowardShoalKn: number;
  closingShoalByTrack: boolean;
  timeToTightenMin: number | null;
  isTideUnverified: boolean;
  alertLevel: ShoalAlertLevel;
  reasons: string[];
}

function safeNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function normalize360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function wrap180(deg: number): number {
  const a = (((deg + 180) % 360) + 360) % 360 - 180;
  return a === -180 ? 180 : a;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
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
  const sTw = Math.max(0, safeNum(stw, 0));
  const hDg = normalize360(safeNum(hdg, 0));
  const sOg = Math.max(0, safeNum(sog, 0));
  const cOg = normalize360(safeNum(cog, 0));

  const waterN = sTw * Math.cos(toRad(hDg));
  const waterE = sTw * Math.sin(toRad(hDg));
  const groundN = sOg * Math.cos(toRad(cOg));
  const groundE = sOg * Math.sin(toRad(cOg));

  const driftN = groundN - waterN;
  const driftE = groundE - waterE;
  const driftKn = Math.hypot(driftN, driftE);
  const setDeg = driftKn < 0.03 ? 0 : normalize360(toDeg(Math.atan2(driftE, driftN)));
  const leewayDeg = wrap180(cOg - hDg);

  return {
    waterN,
    waterE,
    groundN,
    groundE,
    driftN,
    driftE,
    driftKn,
    setDeg,
    leewayDeg,
  };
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
  shoalContourBearingDeg = 165,
  tideStatus = 'UnverifiedMissingData',
}: {
  depthM: number;
  draftM: number;
  bufferM: number;
  safetyDepthM?: number;
  setDeg: number;
  driftKn: number;
  leewayDeg: number;
  cog: number;
  shoalContourBearingDeg?: number;
  tideStatus?: TelemetryState['tideStatus'];
}): ShoalCouplingResult {
  const depth = safeNum(depthM, 12.8);
  const draft = safeNum(draftM, 2.0);
  const buf = safeNum(bufferM, 0.8);
  const safeDepth = safeNum(safetyDepthM, draft + buf);
  const shoalBearing = normalize360(safeNum(shoalContourBearingDeg, 165));
  const drift = Math.max(0, safeNum(driftKn, 0));
  const set = normalize360(safeNum(setDeg, 0));
  const leeway = safeNum(leewayDeg, 0);
  const cOg = normalize360(safeNum(cog, 0));

  const keelClearanceM = +(depth - (draft + buf)).toFixed(2);
  const setToShoalAngleRad = toRad(wrap180(set - shoalBearing));
  const driftTowardShoalKn = +(drift * Math.cos(setToShoalAngleRad)).toFixed(2);
  const cogToShoalDiff = Math.abs(wrap180(cOg - shoalBearing));
  const closingShoalByTrack = cogToShoalDiff < 55;

  const shoalApproachRateMPerHr = Math.max(0, driftTowardShoalKn) * 0.514444 * 60 * 0.12;
  const timeToTightenMin =
    shoalApproachRateMPerHr > 0.05
      ? Math.max(1, Math.round((Math.max(0.1, keelClearanceM) / shoalApproachRateMPerHr) * 60))
      : null;

  const isTideUnverified = tideStatus !== 'Verified';
  const isTightClearance = keelClearanceM < 1.5 || depth < safeDepth + 2.0;
  const isSetTowardShoal =
    driftTowardShoalKn > 0.25 || (closingShoalByTrack && Math.abs(leeway) > 4);

  let alertLevel: ShoalAlertLevel = 'NOMINAL';
  const reasons: string[] = [];

  if (keelClearanceM <= 0.35 || (isTightClearance && isSetTowardShoal)) {
    alertLevel = 'WARNING';
  } else if (
    isTightClearance ||
    (isTideUnverified && drift > 0.4) ||
    (driftTowardShoalKn > 0.45 && depth < safeDepth + 4.0)
  ) {
    alertLevel = 'CAUTION';
  }

  if (keelClearanceM < 1.5) {
    reasons.push(`Keel ${keelClearanceM.toFixed(2)}m (<1.50m)`);
  }
  if (depth < safeDepth + 2.0) {
    reasons.push(`Depth ${depth.toFixed(1)}m near safe ${safeDepth.toFixed(1)}m`);
  }
  if (driftTowardShoalKn > 0.25) {
    reasons.push(`Set ${driftTowardShoalKn.toFixed(1)}kn toward shoal ${Math.round(shoalBearing)}°T`);
  }
  if (closingShoalByTrack && Math.abs(leeway) > 4) {
    reasons.push(`Leeway ${leeway >= 0 ? '+' : ''}${leeway.toFixed(0)}° toward shoal`);
  }
  if (isTideUnverified) {
    reasons.push(`Tide: ${tideStatus}`);
  }

  return {
    keelClearanceM,
    driftTowardShoalKn,
    closingShoalByTrack,
    timeToTightenMin,
    isTideUnverified,
    alertLevel,
    reasons,
  };
}

export function DepthGaugeCard({
  depthM,
  safetyDepthM,
}: {
  depthM: number;
  safetyDepthM: number;
}) {
  const dM = safeNum(depthM, 12.8);
  const sM = safeNum(safetyDepthM, 2.8);
  const clearanceM = +(dM - sM).toFixed(1);
  const shoalRisk = clearanceM < 1.5;
  const maxDepthScale = Math.max(20, Math.ceil(dM * 1.15));
  const depthPct = Math.min(100, Math.max(4, (dM / maxDepthScale) * 100));
  const safePct = Math.min(95, Math.max(4, (sM / maxDepthScale) * 100));

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">DEPTH &amp; KEEL</span>
        <span className={shoalRisk ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
          {shoalRisk ? 'SHALLOW' : `CLR ${clearanceM}m`}
        </span>
      </div>
      <div className="my-0.5 flex items-baseline justify-between">
        <span
          className={`font-mono text-xl font-bold tabular-nums ${
            shoalRisk ? 'text-[#EF4444]' : 'text-[#F8FAFC]'
          }`}
        >
          {dM.toFixed(1)} <span className="text-[11px] text-[#38BDF8]">m</span>
        </span>
        <span className="font-mono text-[11px] font-semibold text-[#F59E0B] tabular-nums">
          Safe {sM.toFixed(1)}m
        </span>
      </div>
      <div>
        <div className="relative h-3 overflow-hidden rounded border border-[#38BDF8]/40 bg-[#070B10]">
          <div
            className={`h-full transition-all duration-300 ${
              shoalRisk ? 'bg-[#EF4444]' : 'bg-[#38BDF8]'
            }`}
            style={{ width: `${depthPct}%` }}
          />
          <div
            title={`Safety contour ${sM.toFixed(1)}m`}
            className="absolute inset-y-0 w-0.5 bg-[#F59E0B]"
            style={{ left: `${safePct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] font-semibold text-[#38BDF8] tabular-nums">
          <span>0m</span>
          <span className="text-[#F59E0B]">| Safe {sM.toFixed(1)}m</span>
          <span>{maxDepthScale}m</span>
        </div>
      </div>
    </div>
  );
}

export function SpeedGaugeCard({ stwKn, sogKn }: { stwKn: number; sogKn: number }) {
  const sTw = safeNum(stwKn, 5.4);
  const sOg = safeNum(sogKn, 5.5);
  const maxSpeedScale = Math.max(12, Math.ceil(Math.max(sTw, sOg) * 1.25));
  const stwPct = Math.min(100, Math.max(5, (sTw / maxSpeedScale) * 100));
  const sogPct = Math.min(100, Math.max(5, (sOg / maxSpeedScale) * 100));
  const deltaKn = +(sOg - sTw).toFixed(1);

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">STW vs SOG</span>
        <span
          className={`font-mono tabular-nums ${
            deltaKn >= 0 ? 'text-[#22C55E]' : 'text-[#F59E0B]'
          }`}
        >
          {deltaKn >= 0 ? `+${deltaKn}` : deltaKn} kn
        </span>
      </div>

      <div className="my-1 space-y-1.5 text-[11px]">
        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#38BDF8]">STW</span>
            <span className="font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
              {sTw.toFixed(1)} kn
            </span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${stwPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#22C55E]">SOG</span>
            <span className="font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
              {sOg.toFixed(1)} kn
            </span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#22C55E] transition-all duration-300"
              style={{ width: `${sogPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AttitudeGnssSummaryCard({
  telemetry,
  shoalCoupling,
}: {
  telemetry: TelemetryState;
  shoalCoupling?: ShoalCouplingResult;
}) {
  const nav = telemetry?.nav;
  const tp = telemetry?.trafficPower;

  const hdg = safeNum(nav?.hdgDeg ?? telemetry?.hdgDeg, 252);
  const cog = safeNum(nav?.cogDeg ?? telemetry?.cogDeg, 242);
  const stw = safeNum(nav?.stwKn ?? telemetry?.stwKn, 5.4);
  const sog = safeNum(nav?.sogKn ?? telemetry?.sogKn, 5.5);
  const depthM = safeNum(nav?.depthM ?? telemetry?.depthM, 12.8);
  const rollDeg = safeNum(nav?.rollDeg ?? telemetry?.rollDeg, -4.5);
  const pitchDeg = safeNum(nav?.pitchDeg ?? telemetry?.pitchDeg, 1.8);
  const rotDegPerMin = safeNum(nav?.rotDegPerMin ?? telemetry?.rotDegPerMin, 2.0);
  const fixAgeMs = safeNum(nav?.fixAgeMs ?? telemetry?.fixAgeMs, 850);
  const hdop = safeNum(nav?.hdop ?? telemetry?.hdop, 0.9);
  const wgs84DatumOk = Boolean(nav?.wgs84DatumOk ?? telemetry?.wgs84DatumOk ?? true);
  const tideStatus = nav?.tideStatus ?? telemetry?.tideStatus ?? 'UnverifiedMissingData';

  const vec = computeSetDriftLeeway({ stw, hdg, sog, cog });
  const shoal =
    shoalCoupling ??
    evaluateShoalCoupling({
      depthM,
      draftM: 2.0,
      bufferM: 0.8,
      setDeg: vec.setDeg,
      driftKn: vec.driftKn,
      leewayDeg: vec.leewayDeg,
      cog,
      tideStatus,
    });

  const netCurrentA = safeNum(tp?.netCurrentA ?? telemetry?.netCurrentA, 6.8);
  const chargeSource = tp?.chargeSource ?? telemetry?.chargeSource ?? 'solar';
  const freezerTempC = safeNum(tp?.freezerTempC ?? telemetry?.freezerTempC, -18.0);
  const tankPct = safeNum(tp?.tankPct ?? telemetry?.tankPct, 78);
  const bilgeDry = Boolean(tp?.bilgeDry ?? telemetry?.bilgeDry ?? true);

  return (
    <div className="flex flex-1 flex-col justify-between rounded-lg border border-[#38BDF8]/30 bg-[#0D0E12] p-2 font-mono text-[10px] tabular-nums">
      <div className="flex items-center justify-between font-sans text-[10px] font-bold text-[#38BDF8]">
        <span>SET/DRIFT · ATTITUDE · GNSS</span>
        <span className={wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
          WGS84 {wgs84DatumOk ? 'OK' : 'FAIL'}
        </span>
      </div>

      <div className="mt-1 space-y-0.5 text-[#F8FAFC]">
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">SET / DRIFT / LW</span>
          <span className="text-[#F59E0B]">
            {String(Math.round(vec.setDeg)).padStart(3, '0')}° · {vec.driftKn.toFixed(1)}k ·{' '}
            {vec.leewayDeg >= 0 ? '+' : ''}
            {vec.leewayDeg.toFixed(0)}°
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">SHOAL SET / CLR</span>
          <span
            className={
              shoal.alertLevel === 'WARNING'
                ? 'text-[#EF4444]'
                : shoal.alertLevel === 'CAUTION'
                ? 'text-[#F59E0B]'
                : 'text-[#22C55E]'
            }
          >
            {shoal.driftTowardShoalKn >= 0 ? '+' : ''}
            {shoal.driftTowardShoalKn.toFixed(1)}k · CLR {shoal.keelClearanceM.toFixed(1)}m
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">R / P / ROT · FIX</span>
          <span>
            {rollDeg.toFixed(1)}°/{pitchDeg.toFixed(1)}°/{rotDegPerMin.toFixed(0)}°m · {fixAgeMs}ms (H
            {hdop.toFixed(1)})
          </span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-0.5">
          <span className="text-[#94A3B8]">
            {chargeSource.toUpperCase()} {netCurrentA >= 0 ? `+${netCurrentA.toFixed(1)}` : netCurrentA.toFixed(1)}A
          </span>
          <span className={bilgeDry ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
            65L {freezerTempC.toFixed(0)}°C · H2O {Math.round(tankPct)}% · {bilgeDry ? 'DRY' : 'WET'}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SailSteerRoseCard({
  telemetry,
  lightCanvas = false,
  shoalContourBearingDeg = 165,
  shoalCoupling,
}: {
  telemetry: TelemetryState;
  lightCanvas?: boolean;
  shoalContourBearingDeg?: number;
  shoalCoupling?: ShoalCouplingResult;
}) {
  const [closeHauledZoom, setCloseHauledZoom] = useState(false);

  const nav = telemetry?.nav;
  const hydro = telemetry?.hydroWeather;

  const hdgNum = normalize360(Math.round(safeNum(nav?.hdgDeg ?? telemetry?.hdgDeg, 252)));
  const cogNum = normalize360(Math.round(safeNum(nav?.cogDeg ?? telemetry?.cogDeg, 242)));
  const stwKn = safeNum(nav?.stwKn ?? telemetry?.stwKn, 5.4);
  const sogKn = safeNum(nav?.sogKn ?? telemetry?.sogKn, 5.5);
  const depthM = safeNum(nav?.depthM ?? telemetry?.depthM, 12.8);
  const tideStatus = nav?.tideStatus ?? telemetry?.tideStatus ?? 'UnverifiedMissingData';

  const vec = computeSetDriftLeeway({ stw: stwKn, hdg: hdgNum, sog: sogKn, cog: cogNum });
  const shoal =
    shoalCoupling ??
    evaluateShoalCoupling({
      depthM,
      draftM: 2.0,
      bufferM: 0.8,
      setDeg: vec.setDeg,
      driftKn: vec.driftKn,
      leewayDeg: vec.leewayDeg,
      cog: cogNum,
      shoalContourBearingDeg,
      tideStatus,
    });

  const leewayDeg = vec.leewayDeg;
  const awaSigned = safeNum(hydro?.windAngleDeg ?? telemetry?.windAngleDeg, -35);
  const isPortWind = awaSigned < 0;
  const awaAbs = Math.min(180, Math.round(Math.abs(awaSigned)));
  const awsKn = safeNum(hydro?.windKn ?? telemetry?.windKn, 16.0);

  const awaRad = toRad(awaSigned);
  const twx = awsKn * Math.sin(awaRad) - sogKn * Math.sin(toRad(leewayDeg));
  const twy = awsKn * Math.cos(awaRad) - sogKn * Math.cos(toRad(leewayDeg));
  const twsKn = Math.max(0, +Math.hypot(twx, twy).toFixed(1));
  const twaSigned = toDeg(Math.atan2(twx, twy));
  const twaAbs = Math.min(180, Math.round(Math.abs(twaSigned)));
  const twaSide = twaSigned < 0 ? 'P' : 'S';

  const windColor = isPortWind ? '#EF4444' : '#22C55E';
  const hdgColor = lightCanvas ? '#0F172A' : '#F8FAFC';
  const cogColor = '#38BDF8';
  const setColor = '#F59E0B';
  const canvasBg = lightCanvas ? '#FFFFFF' : '#05080D';
  const cardBg = lightCanvas ? '#FFFFFF' : '#090A0D';
  const cornerBg = lightCanvas ? '#F8FAFC' : '#0D0E12';
  const ringStroke = lightCanvas ? '#0F172A' : '#334155';

  const shoalBearing = normalize360(safeNum(shoalContourBearingDeg, 165));
  const shoalSectorFill =
    shoal.alertLevel === 'WARNING'
      ? 'rgba(239, 68, 68, 0.24)'
      : shoal.alertLevel === 'CAUTION'
      ? 'rgba(245, 158, 11, 0.20)'
      : 'rgba(56, 189, 248, 0.14)';
  const shoalSectorStroke =
    shoal.alertLevel === 'WARNING'
      ? '#EF4444'
      : shoal.alertLevel === 'CAUTION'
      ? '#F59E0B'
      : '#38BDF8';

  const mapAngleToDeg = (relDeg: number) => {
    if (!closeHauledZoom) return relDeg;
    const clamped = Math.max(-60, Math.min(60, relDeg));
    return (clamped / 60) * 90;
  };

  const hdgTipDeg = mapAngleToDeg(0);
  const cogTipDeg = mapAngleToDeg(leewayDeg);
  const windTipDeg = mapAngleToDeg(awaSigned);
  const setRelDeg = wrap180(vec.setDeg - hdgNum);
  const setTipDeg = mapAngleToDeg(setRelDeg);

  const toPt = (degFromTop: number, r: number) => {
    const rad = toRad(degFromTop - 90);
    return {
      x: 110 + Math.cos(rad) * r,
      y: 110 + Math.sin(rad) * r,
    };
  };

  const hdgTip = toPt(hdgTipDeg, 72);
  const cogTip = toPt(cogTipDeg, 68);
  const windOuter = toPt(windTipDeg, 90);
  const windInner = toPt(windTipDeg, 54);
  const driftRadius = Math.min(58, Math.max(14, vec.driftKn * 18));
  const setTip = toPt(setTipDeg, driftRadius);

  const shoalRelStart = mapAngleToDeg(wrap180(shoalBearing - hdgNum - 22));
  const shoalRelEnd = mapAngleToDeg(wrap180(shoalBearing - hdgNum + 22));
  const pShoalStart = toPt(shoalRelStart, 88);
  const pShoalEnd = toPt(shoalRelEnd, 88);
  const pShoalInnerEnd = toPt(shoalRelEnd, 42);
  const pShoalInnerStart = toPt(shoalRelStart, 42);
  const shoalPathD = [
    `M ${pShoalStart.x} ${pShoalStart.y}`,
    `A 88 88 0 0 1 ${pShoalEnd.x} ${pShoalEnd.y}`,
    `L ${pShoalInnerEnd.x} ${pShoalInnerEnd.y}`,
    `A 42 42 0 0 0 ${pShoalInnerStart.x} ${pShoalInnerStart.y}`,
    'Z',
  ].join(' ');

  const pad3 = (n: number) => String(n).padStart(3, '0');

  return (
    <div
      className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/40 p-2"
      style={{ backgroundColor: cardBg }}
    >
      <div className="mb-1 grid grid-cols-2 gap-1.5">
        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              AWA
            </span>
            <div
              className="font-mono text-base font-extrabold leading-tight tabular-nums"
              style={{ color: windColor }}
            >
              {pad3(awaAbs)}°
            </div>
          </div>
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold tabular-nums"
            style={{
              backgroundColor: isPortWind
                ? 'rgba(239,68,68,0.18)'
                : 'rgba(34,197,94,0.18)',
              color: windColor,
            }}
          >
            {isPortWind ? 'PORT' : 'STBD'}
          </span>
        </div>

        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              AWS
            </span>
            <div className="font-mono text-base font-extrabold leading-tight text-[#F8FAFC] tabular-nums">
              {awsKn.toFixed(1)}
              <span className="ml-0.5 text-[10px] font-bold text-[#38BDF8]">kn</span>
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">APP WIND</span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div
          className="relative flex h-40 w-40 items-center justify-center rounded-full border sm:h-44 sm:w-44"
          style={{ backgroundColor: canvasBg, borderColor: ringStroke }}
        >
          <button
            type="button"
            aria-pressed={closeHauledZoom}
            onClick={() => setCloseHauledZoom(!closeHauledZoom)}
            className={`absolute top-1 z-10 cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[8px] font-bold tabular-nums ${
              closeHauledZoom
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#05080D]'
                : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
            }`}
          >
            {closeHauledZoom ? '20°–60° ZOOM' : '360° ROSE'}
          </button>

          <svg
            viewBox="0 0 220 220"
            className="h-full w-full"
            role="img"
            aria-label="Unified SailSteer compass rose showing Heading, COG, Set vector, Leeway, and Shoal contour"
          >
            <circle
              cx="110"
              cy="110"
              r="90"
              fill="none"
              stroke={ringStroke}
              strokeWidth="3"
            />
            <circle
              cx="110"
              cy="110"
              r="62"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.22"
              strokeDasharray="3 4"
            />
            <path
              d={shoalPathD}
              fill={shoalSectorFill}
              stroke={shoalSectorStroke}
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <path
              d="M 110 20 A 90 90 0 0 0 110 200"
              fill="none"
              stroke="#EF4444"
              strokeOpacity="0.45"
              strokeWidth="3"
            />
            <path
              d="M 110 20 A 90 90 0 0 1 110 200"
              fill="none"
              stroke="#22C55E"
              strokeOpacity="0.45"
              strokeWidth="3"
            />

            <text x="62" y="56" fontSize="9" fontWeight="700" fill="#EF4444" className="font-mono">
              {closeHauledZoom ? '20°P' : '30°'}
            </text>
            <text x="144" y="56" fontSize="9" fontWeight="700" fill="#22C55E" className="font-mono">
              {closeHauledZoom ? '60°S' : '60°'}
            </text>

            <line
              x1="110"
              y1="110"
              x2={hdgTip.x}
              y2={hdgTip.y}
              stroke={hdgColor}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            <line
              x1="110"
              y1="110"
              x2={cogTip.x}
              y2={cogTip.y}
              stroke={cogColor}
              strokeWidth="2.4"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
            <circle cx={cogTip.x} cy={cogTip.y} r="4" fill={cogColor} />

            {vec.driftKn >= 0.05 && (
              <>
                <line
                  x1="110"
                  y1="110"
                  x2={setTip.x}
                  y2={setTip.y}
                  stroke={setColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx={setTip.x} cy={setTip.y} r="3.5" fill={setColor} />
              </>
            )}

            <line
              x1={windOuter.x}
              y1={windOuter.y}
              x2={windInner.x}
              y2={windInner.y}
              stroke={windColor}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx={windOuter.x} cy={windOuter.y} r="5" fill={windColor} />

            <path
              d="M 110 92 C 118 102, 119 118, 115 128 L 105 128 C 101 118, 102 102, 110 92 Z"
              fill={lightCanvas ? '#0F172A' : '#E2E8F0'}
              stroke={cogColor}
              strokeWidth="1.4"
            />

            <text
              x="110"
              y="152"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill={cogColor}
              className="font-mono tabular-nums"
            >
              {leewayDeg >= 0 ? `+${Math.round(leewayDeg)}°` : `${Math.round(leewayDeg)}°`}
            </text>
            <text
              x="110"
              y="163"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#94A3B8"
            >
              LEEWAY
            </text>
          </svg>
        </div>
      </div>

      <div className="mt-1 grid grid-cols-2 gap-1.5">
        <div
          className="flex items-center justify-between rounded-lg border border-[#F59E0B]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
              HDG
            </span>
            <div className="font-mono text-sm font-extrabold text-[#F8FAFC] tabular-nums">
              {pad3(hdgNum)}°
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">HEADING</span>
        </div>

        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              COG
            </span>
            <div className="font-mono text-sm font-extrabold text-[#38BDF8] tabular-nums">
              {pad3(cogNum)}°
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">COURSE GND</span>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between border-t border-[#38BDF8]/20 pt-1 font-mono text-[9px] font-semibold tabular-nums">
        <span className="text-[#F59E0B]">
          SET {pad3(Math.round(vec.setDeg))}° · DRIFT {vec.driftKn.toFixed(1)}kn
        </span>
        <span className="text-[#22C55E]">
          TRUE: TWA {pad3(twaAbs)}° {twaSide} · TWS {twsKn.toFixed(1)}kn
        </span>
      </div>
    </div>
  );
}

export function WindDialGauge({ angleDeg }: { angleDeg: number }) {
  const rad = toRad(angleDeg - 90);
  const tipX = 90 + Math.cos(rad) * 74;
  const tipY = 90 + Math.sin(rad) * 74;
  const pointerColor = angleDeg < 0 ? '#EF4444' : '#22C55E';

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Wind angle dial"
      >
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="#090A0D"
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="3"
        />
        <circle
          cx="90"
          cy="90"
          r="52"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="90"
          y1="6"
          x2="90"
          y2="174"
          stroke="#38BDF8"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <line
          x1="6"
          y1="90"
          x2="174"
          y2="90"
          stroke="#38BDF8"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#F59E0B">
          B
        </text>
        <text x="12" y="96" fontSize="15" fontWeight="800" fill="#EF4444">
          P
        </text>
        <text x="157" y="96" fontSize="15" fontWeight="800" fill="#22C55E">
          S
        </text>
        <line
          x1="90"
          y1="90"
          x2={tipX}
          y2={tipY}
          stroke={pointerColor}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx={tipX} cy={tipY} r="6.5" fill={pointerColor} />
        <circle cx="90" cy="90" r="7" fill="#F59E0B" />
      </svg>
    </div>
  );
}

export function HeadingCogDial({ hdgDeg, cogDeg }: { hdgDeg: number; cogDeg: number }) {
  const hRad = toRad(hdgDeg - 90);
  const cRad = toRad(cogDeg - 90);
  const hX = 90 + Math.cos(hRad) * 74;
  const hY = 90 + Math.sin(hRad) * 74;
  const cX = 90 + Math.cos(cRad) * 65;
  const cY = 90 + Math.sin(cRad) * 65;

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Heading and course over ground dial"
      >
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="#090A0D"
          stroke="#F59E0B"
          strokeOpacity="0.65"
          strokeWidth="3"
        />
        <circle
          cx="90"
          cy="90"
          r="52"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="90"
          y1="6"
          x2="90"
          y2="174"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="6"
          y1="90"
          x2="174"
          y2="90"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#38BDF8">
          N
        </text>
        <line
          x1="90"
          y1="90"
          x2={hX}
          y2={hY}
          stroke="#F59E0B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx={hX} cy={hY} r="6" fill="#F59E0B" />
        <line
          x1="90"
          y1="90"
          x2={cX}
          y2={cY}
          stroke="#22C55E"
          strokeWidth="3.6"
          strokeDasharray="6 3"
          strokeLinecap="round"
        />
        <circle cx={cX} cy={cY} r="6" fill="#22C55E" />
        <circle cx="90" cy="90" r="6.5" fill="#F8FAFC" />
      </svg>
    </div>
  );
}

export function BarometerGauge({
  hpa,
  trend,
  history3h,
}: {
  hpa: number;
  trend: TelemetryState['baroTrend'];
  history3h: number[];
}) {
  const series = history3h.length >= 2 ? history3h : [hpa, hpa, hpa, hpa];
  const delta3h = series[series.length - 1] - series[0];
  const minVal = Math.min(...series) - 1;
  const maxVal = Math.max(...series) + 1;
  const span = Math.max(1, maxVal - minVal);

  const coords = series.map((val, i) => {
    const x = 10 + (i / Math.max(1, series.length - 1)) * 116;
    const y = 34 - ((val - minVal) / span) * 26;
    return { x, y, val };
  });
  const polylinePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');

  const trendColor =
    trend === 'FALLING'
      ? 'text-[#EF4444]'
      : trend === 'RISING'
      ? 'text-[#22C55E]'
      : 'text-[#38BDF8]';
  const strokeColor = delta3h < 0 ? '#EF4444' : delta3h > 0 ? '#22C55E' : '#38BDF8';

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">BARO · 3H</span>
        <span className={trendColor}>{trend}</span>
      </div>

      <div className="flex items-baseline justify-between gap-1">
        <span className="font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
          {hpa} <span className="text-[10px] font-semibold text-[#38BDF8]">hPa</span>
        </span>
        <span
          className="font-mono text-[10px] font-bold tabular-nums"
          style={{ color: strokeColor }}
        >
          {delta3h > 0 ? `+${delta3h}` : delta3h} hPa
        </span>
      </div>

      <div className="rounded border border-[#38BDF8]/30 bg-[#070B10] px-1 pt-1">
        <svg
          viewBox="0 0 136 42"
          className="h-10 w-full"
          role="img"
          aria-label={`Barometric pressure over the last 3 hours: ${series.join(', ')} hPa`}
        >
          <line
            x1="10"
            y1="8"
            x2="126"
            y2="8"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="2 2"
          />
          <line
            x1="10"
            y1="34"
            x2="126"
            y2="34"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="2 2"
          />
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          {coords.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="2.6" fill={strokeColor} />
          ))}
        </svg>
        <div className="flex justify-between px-1 pb-0.5 font-mono text-[9px] font-semibold text-[#F59E0B] tabular-nums">
          <span>-3h ({series[0]})</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  );
}
