import { useMemo, useState, type PointerEvent } from 'react';
import { computeSetDriftLeeway, evaluateShoalCoupling } from '@/components/HelmGauges';
import {
  button,
  chartDeck,
  flacTracks,
  targets,
  type MarineStreamHealth,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

const DEFAULT_HDG_DEG = 252;
const DEFAULT_DRAFT_M = 2.0;
const DEFAULT_BUFFER_M = 0.8;
const DEFAULT_FOUR_COLOUR_DEPTH = true;
const DEFAULT_SOUNDINGS_S = true;

const AIS_STALE_THRESHOLD_MS = 600000;
const GNSS_MAX_AGE_MS = 5000;
const NAV_MAX_AGE_MS = 2000;
const CPA_ALERT_THRESHOLD_NM = 1.0;
const USABLE_BANK_WH_80_DOD = 2867;

type CpaWatchTone = 'alert' | 'staleAis' | 'delayedNav' | 'nominal';

export interface EvaluatedStreamHealth {
  ais: {
    valid: boolean;
    ageMs: number;
    thresholdMs: number;
    staleByAge: boolean;
    forcedStaleFeed: boolean;
  };
  gnss: {
    valid: boolean;
    ageMs: number;
    thresholdMs: number;
    datumOk: boolean;
    delayedByAge: boolean;
  };
  nav: {
    valid: boolean;
    ageMs: number;
    thresholdMs: number;
    delayedByAge: boolean;
  };
  allFreshAndValid: boolean;
}

export interface CpaWatchClassification {
  stateKey:
    | 'LIVE_CLOSING_ALERT'
    | 'STALE_AIS_UNVERIFIED_CLOSING'
    | 'OWN_SHIP_FIX_NAV_DELAYED'
    | 'NOMINAL_WATCH';
  badge: string;
  headline: string;
  detail: string;
  tone: CpaWatchTone;
  listenOnlyNote: string;
}

function safeNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function normalize360(deg: number): number {
  const res = safeNum(deg, 0) % 360;
  return res < 0 ? res + 360 : res;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function polarToSvg(cx: number, cy: number, r: number, bearingDeg: number) {
  const rad = degToRad(normalize360(bearingDeg) - 90);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function evaluateStreamHealth({
  aisHealth,
  gnssHealth,
  navHealth,
  wgs84DatumOk,
  staleFeed,
}: {
  aisHealth?: Partial<MarineStreamHealth>;
  gnssHealth?: Partial<MarineStreamHealth>;
  navHealth?: Partial<MarineStreamHealth>;
  wgs84DatumOk?: boolean;
  staleFeed?: boolean;
}): EvaluatedStreamHealth {
  const forcedStaleFeed = Boolean(staleFeed);

  const aisAgeMs = Math.max(0, safeNum(aisHealth?.ageMs, 42000));
  const aisExplicitValid = aisHealth?.valid !== undefined ? Boolean(aisHealth.valid) : true;
  const aisFreshByAge = aisAgeMs <= AIS_STALE_THRESHOLD_MS;
  const aisValid = aisExplicitValid && aisFreshByAge && !forcedStaleFeed;

  const gnssAgeMs = Math.max(0, safeNum(gnssHealth?.ageMs, 850));
  const gnssExplicitValid = gnssHealth?.valid !== undefined ? Boolean(gnssHealth.valid) : true;
  const datumOk = wgs84DatumOk !== undefined ? Boolean(wgs84DatumOk) : true;
  const gnssFreshByAge = gnssAgeMs <= GNSS_MAX_AGE_MS;
  const gnssValid = gnssExplicitValid && gnssFreshByAge && datumOk;

  const navAgeMs = Math.max(0, safeNum(navHealth?.ageMs, 450));
  const navExplicitValid = navHealth?.valid !== undefined ? Boolean(navHealth.valid) : true;
  const navFreshByAge = navAgeMs <= NAV_MAX_AGE_MS;
  const navValid = navExplicitValid && navFreshByAge;

  return {
    ais: {
      valid: aisValid,
      ageMs: aisAgeMs,
      thresholdMs: AIS_STALE_THRESHOLD_MS,
      staleByAge: !aisFreshByAge,
      forcedStaleFeed,
    },
    gnss: {
      valid: gnssValid,
      ageMs: gnssAgeMs,
      thresholdMs: GNSS_MAX_AGE_MS,
      datumOk,
      delayedByAge: !gnssFreshByAge,
    },
    nav: {
      valid: navValid,
      ageMs: navAgeMs,
      thresholdMs: NAV_MAX_AGE_MS,
      delayedByAge: !navFreshByAge,
    },
    allFreshAndValid: aisValid && gnssValid && navValid,
  };
}

export function computeTargetCpaGeometry({
  rangeNm,
  bearingDeg,
  targetSpeedKn,
  targetCourseDeg,
  ownSogKn,
  ownCogDeg,
}: {
  rangeNm: number;
  bearingDeg: number;
  targetSpeedKn: number;
  targetCourseDeg: number;
  ownSogKn: number;
  ownCogDeg: number;
}) {
  const rng = Math.max(0.05, safeNum(rangeNm, 1.5));
  const brgRad = degToRad(normalize360(bearingDeg));
  const rx0 = rng * Math.sin(brgRad);
  const ry0 = rng * Math.cos(brgRad);

  const ownCogRad = degToRad(normalize360(ownCogDeg));
  const vxOwn = Math.max(0, safeNum(ownSogKn, 5.5)) * Math.sin(ownCogRad);
  const vyOwn = Math.max(0, safeNum(ownSogKn, 5.5)) * Math.cos(ownCogRad);

  const tgtCrsRad = degToRad(normalize360(targetCourseDeg));
  const vxTgt = Math.max(0, safeNum(targetSpeedKn, 8.0)) * Math.sin(tgtCrsRad);
  const vyTgt = Math.max(0, safeNum(targetSpeedKn, 8.0)) * Math.cos(tgtCrsRad);

  const rvx = vxTgt - vxOwn;
  const rvy = vyTgt - vyOwn;
  const relSpeedSq = rvx * rvx + rvy * rvy;

  let tcpaHours = 0;
  let isClosing = false;

  if (relSpeedSq > 1e-5) {
    const dot = rx0 * rvx + ry0 * rvy;
    if (dot < 0) {
      isClosing = true;
      tcpaHours = -dot / relSpeedSq;
    }
  }

  const cpaX = rx0 + rvx * tcpaHours;
  const cpaY = ry0 + rvy * tcpaHours;
  const cpaNm = isClosing ? Math.hypot(cpaX, cpaY) : rng;
  const tcpaMin = isClosing ? tcpaHours * 60 : null;

  return {
    rx0,
    ry0,
    cpaX,
    cpaY,
    cpaNm,
    tcpaMin,
    isClosing,
  };
}

export function classifyCpaWatchState({
  nearestCpaNm,
  isClosing,
  tcpaMin,
  streamHealth,
}: {
  nearestCpaNm: number;
  isClosing: boolean;
  tcpaMin: number | null;
  streamHealth: EvaluatedStreamHealth;
}): CpaWatchClassification {
  const cpaVal = safeNum(nearestCpaNm, 99);
  const isCpaUnderThreshold = cpaVal < CPA_ALERT_THRESHOLD_NM;
  const isClosingOrClose = isCpaUnderThreshold || Boolean(isClosing);
  const ownShipDelayed = !streamHealth.gnss.valid || !streamHealth.nav.valid;
  const aisDelayedOrStale = !streamHealth.ais.valid;

  if (isCpaUnderThreshold && streamHealth.allFreshAndValid) {
    return {
      stateKey: 'LIVE_CLOSING_ALERT',
      badge: 'LIVE CPA ALERT',
      headline: `LIVE CLOSING · CPA ${cpaVal.toFixed(1)} nm`,
      detail:
        tcpaMin !== null && Number.isFinite(tcpaMin)
          ? `TCPA ${tcpaMin.toFixed(1)}m · AIS, GNSS (WGS84) & Nav fresh. Keep visual lookout + CPA watch.`
          : 'CPA < 1.0 nm with fresh streams. Keep visual lookout + AIS/CPA watch.',
      tone: 'alert',
      listenOnlyNote: 'Listen-only advisory: verify visually before any course change.',
    };
  }

  if (isClosingOrClose && aisDelayedOrStale) {
    const ageSec = Math.round(streamHealth.ais.ageMs / 1000);
    return {
      stateKey: 'STALE_AIS_UNVERIFIED_CLOSING',
      badge: 'AIS STALE — UNVERIFIED CLOSING',
      headline: `STALE AIS (${ageSec}s) · UNVERIFIED CPA ${cpaVal.toFixed(1)} nm`,
      detail: streamHealth.ais.forcedStaleFeed
        ? 'Stale feed active on AIS stream; target track may lag real-time motion.'
        : `AIS age ${streamHealth.ais.ageMs.toLocaleString()} ms (> 600,000 ms); do not act on stale AIS alone.`,
      tone: 'staleAis',
      listenOnlyNote: 'Listen-only advisory: check visual/radar before altering course.',
    };
  }

  if (ownShipDelayed && isClosingOrClose) {
    const reasons: string[] = [];
    if (!streamHealth.gnss.valid) {
      reasons.push(
        !streamHealth.gnss.datumOk
          ? 'WGS84 unverified'
          : `GNSS ${streamHealth.gnss.ageMs}ms (>5000ms)`
      );
    }
    if (!streamHealth.nav.valid) {
      reasons.push(`Nav ${streamHealth.nav.ageMs}ms (>2000ms)`);
    }
    return {
      stateKey: 'OWN_SHIP_FIX_NAV_DELAYED',
      badge: 'OWN-SHIP FIX/NAV DELAYED',
      headline: `OWN-SHIP FIX/NAV DELAYED · CPA ${cpaVal.toFixed(1)} nm UNCERTAIN`,
      detail: `${reasons.join(' · ')}. Own-ship SOG/COG/HDG may lag; rely on visual, radar & compass.`,
      tone: 'delayedNav',
      listenOnlyNote: 'Listen-only advisory: own-ship vector uncertain; check visual/compass.',
    };
  }

  if (aisDelayedOrStale || ownShipDelayed) {
    return {
      stateKey: aisDelayedOrStale ? 'STALE_AIS_UNVERIFIED_CLOSING' : 'OWN_SHIP_FIX_NAV_DELAYED',
      badge: aisDelayedOrStale ? 'AIS STALE FEED' : 'OWN-SHIP FIX/NAV DELAYED',
      headline: aisDelayedOrStale
        ? `AIS STALE (${Math.round(streamHealth.ais.ageMs / 1000)}s) · CPA ${cpaVal.toFixed(1)} nm`
        : `OWN-SHIP FIX/NAV DELAYED · CPA ${cpaVal.toFixed(1)} nm`,
      detail: aisDelayedOrStale
        ? 'AIS target age exceeds freshness threshold.'
        : 'Own-ship GNSS/WGS84 or Nav/IMU stream delayed.',
      tone: aisDelayedOrStale ? 'staleAis' : 'delayedNav',
      listenOnlyNote: 'Listen-only advisory: monitor stream freshness & keep visual watch.',
    };
  }

  return {
    stateKey: 'NOMINAL_WATCH',
    badge: 'LIVE CPA · STREAMS FRESH',
    headline: `CLEAR CPA ${cpaVal.toFixed(1)} nm · STREAMS FRESH`,
    detail: `AIS (${Math.round(streamHealth.ais.ageMs / 1000)}s), GNSS (${streamHealth.gnss.ageMs}ms, WGS84), and Nav (${streamHealth.nav.ageMs}ms) fresh.`,
    tone: 'nominal',
    listenOnlyNote: 'Listen-only advisory: routine watchkeeping.',
  };
}

const SPREAD_AIS_PRESETS = [
  { name: 'SOLENT SPIRIT', range: 2.1, cpa: 0.7, speed: 11.4, bearingDeg: 278, courseDeg: 142 },
  { name: 'WIGHT SKY', range: 4.4, cpa: 1.2, speed: 9.2, bearingDeg: 36, courseDeg: 225 },
  { name: 'SEAFARER', range: 5.8, cpa: 1.6, speed: 7.5, bearingDeg: 118, courseDeg: 315 },
  { name: 'NORDIC BREEZE', range: 7.5, cpa: 2.3, speed: 6.8, bearingDeg: 168, courseDeg: 12 },
  { name: 'NEEDLES STAR', range: 9.4, cpa: 3.1, speed: 14.0, bearingDeg: 224, courseDeg: 68 },
  { name: 'COWES TRADER', range: 12.2, cpa: 4.0, speed: 8.1, bearingDeg: 326, courseDeg: 156 },
] as const;

export function WatchMainView({
  telemetry,
  staleFeed,
  navProfile,
  onNavigateTab,
}: {
  telemetry: TelemetryState;
  staleFeed: boolean;
  navProfile: NavProfile;
  onNavigateTab: (tabLabel: string) => void;
}) {
  const [rangeNm, setRangeNm] = useState<5 | 10 | 15>(10);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const maxR = 154;

  const activePreset = SPREAD_AIS_PRESETS[selectedIdx] ?? SPREAD_AIS_PRESETS[0];
  const nearestTarget = SPREAD_AIS_PRESETS.reduce(
    (best, curr) => (curr.cpa < best.cpa ? curr : best),
    SPREAD_AIS_PRESETS[0]
  );
  const countUnder1 = SPREAD_AIS_PRESETS.filter((t) => t.cpa < CPA_ALERT_THRESHOLD_NM).length;

  const ownSog = safeNum(telemetry?.nav?.sogKn ?? telemetry?.sogKn, 5.5);
  const ownCog = safeNum(telemetry?.nav?.cogDeg ?? telemetry?.cogDeg, 242);
  const hdg = safeNum(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg, DEFAULT_HDG_DEG);
  const stw = safeNum(telemetry?.nav?.stwKn ?? telemetry?.stwKn, 5.4);
  const depthM = safeNum(telemetry?.nav?.depthM ?? telemetry?.depthM, 12.8);
  const draftM = safeNum(navProfile?.draftM, DEFAULT_DRAFT_M);
  const bufferM = safeNum(navProfile?.bufferM, DEFAULT_BUFFER_M);
  const tideStatus = telemetry?.nav?.tideStatus ?? telemetry?.tideStatus ?? 'UnverifiedMissingData';

  const streamHealth = useMemo(
    () =>
      evaluateStreamHealth({
        aisHealth: telemetry?.trafficPower?.aisHealth,
        gnssHealth: telemetry?.nav?.gnssHealth,
        navHealth: telemetry?.nav?.navHealth,
        wgs84DatumOk: telemetry?.nav?.wgs84DatumOk ?? telemetry?.wgs84DatumOk,
        staleFeed,
      }),
    [telemetry, staleFeed]
  );

  const selectedGeometry = useMemo(
    () =>
      computeTargetCpaGeometry({
        rangeNm: activePreset.range,
        bearingDeg: activePreset.bearingDeg,
        targetSpeedKn: activePreset.speed,
        targetCourseDeg: activePreset.courseDeg,
        ownSogKn: ownSog,
        ownCogDeg: ownCog,
      }),
    [activePreset, ownSog, ownCog]
  );

  const cpaWatch = useMemo(
    () =>
      classifyCpaWatchState({
        nearestCpaNm: nearestTarget.cpa,
        isClosing: selectedGeometry.isClosing || nearestTarget.cpa < CPA_ALERT_THRESHOLD_NM,
        tcpaMin: selectedGeometry.tcpaMin,
        streamHealth,
      }),
    [nearestTarget.cpa, selectedGeometry.isClosing, selectedGeometry.tcpaMin, streamHealth]
  );

  const setDrift = useMemo(
    () =>
      computeSetDriftLeeway({
        stw,
        hdg,
        sog: ownSog,
        cog: ownCog,
      }),
    [stw, hdg, ownSog, ownCog]
  );

  const shoal = useMemo(
    () =>
      evaluateShoalCoupling({
        depthM,
        draftM,
        bufferM,
        setDeg: setDrift.setDeg,
        driftKn: setDrift.driftKn,
        leewayDeg: setDrift.leewayDeg,
        cog: ownCog,
        tideStatus,
      }),
    [depthM, draftM, bufferM, setDrift, ownCog, tideStatus]
  );

  const ukcM = depthM - (draftM + bufferM);

  const windKn = safeNum(telemetry?.hydroWeather?.windKn ?? telemetry?.windKn, 16.0);
  const windAngleDeg = safeNum(
    telemetry?.hydroWeather?.windAngleDeg ?? telemetry?.windAngleDeg,
    -35
  );
  const gustKn = Math.max(windKn, +(windKn * 1.28 + 1.2).toFixed(1));
  const gustSpreadKn = Math.max(0, +(gustKn - windKn).toFixed(1));
  const baroHpa = safeNum(telemetry?.hydroWeather?.baroHpa ?? telemetry?.baroHpa, 1016);
  const hist3h = Array.isArray(telemetry?.hydroWeather?.baroHistory3h)
    ? telemetry.hydroWeather.baroHistory3h
    : Array.isArray(telemetry?.baroHistory3h)
    ? telemetry.baroHistory3h
    : [baroHpa, baroHpa];
  const baroDelta3h = +(baroHpa - safeNum(hist3h[0], baroHpa)).toFixed(1);
  const isSquallFlag = gustSpreadKn >= 12 || gustKn >= 28 || windKn >= 22 || baroDelta3h <= -2.0;
  const isWatchFlag = !isSquallFlag && (gustSpreadKn >= 8 || baroDelta3h <= -1.5);

  const batteryPct = safeNum(
    telemetry?.trafficPower?.batteryPct ?? telemetry?.batteryPct,
    84
  );
  const solarW = safeNum(telemetry?.trafficPower?.solarW ?? telemetry?.solarW, 165);
  const freezerTempC = safeNum(
    telemetry?.trafficPower?.freezerTempC ?? telemetry?.freezerTempC,
    -18.0
  );
  const roPct = safeNum(telemetry?.trafficPower?.roPct ?? telemetry?.roPct, 0);
  const bilgeDry = Boolean(telemetry?.trafficPower?.bilgeDry ?? telemetry?.bilgeDry ?? true);
  const remainingWh = Math.round((batteryPct / 100) * USABLE_BANK_WH_80_DOD);

  const estDailySolarWh = Math.round(280 * (2.6 + (Math.min(solarW, 300) / 300) * 0.75));
  const estDailyLoadWh = Math.round(675 + (roPct > 0 ? 180 : 0));
  const netDailyWh = estDailySolarWh - estDailyLoadWh;
  const runwayLabel =
    netDailyWh >= 0
      ? `+${netDailyWh}Wh/d`
      : `${Math.max(0.5, (remainingWh / Math.abs(netDailyWh)) * 24).toFixed(0)}h RUN`;

  const cpaRingR = (1.0 / rangeNm) * maxR;
  const activeR = Math.min(maxR, (activePreset.range / rangeNm) * maxR);
  const activePt = polarToSvg(180, 180, activeR, activePreset.bearingDeg);
  const cpaPtR = Math.min(maxR, (activePreset.cpa / rangeNm) * maxR);
  const cpaPt = polarToSvg(180, 180, cpaPtR, normalize360(activePreset.bearingDeg + 34));

  const hdgPt = polarToSvg(180, 180, 140, hdg);
  const cogPt = polarToSvg(180, 180, 132, ownCog);
  const setLen = Math.min(115, Math.max(24, setDrift.driftKn * 26));
  const setPt = polarToSvg(180, 180, setLen, setDrift.setDeg);
  const shoalPt = polarToSvg(180, 180, 148, shoal.shoalContourBearingDeg);

  const windBearing = normalize360(hdg + windAngleDeg);
  const windPt = polarToSvg(130, 130, Math.min(96, 24 + windKn * 2.4), windBearing);
  const gustPt = polarToSvg(130, 130, Math.min(100, 24 + gustKn * 2.4), windBearing);

  const clampedDrop = Math.max(-4, Math.min(4, baroDelta3h));
  const baroBarH = Math.max(4, (Math.abs(clampedDrop) / 4) * 52);

  const socCirc = 2 * Math.PI * 96;
  const socOffset = socCirc * (1 - Math.max(0, Math.min(100, batteryPct)) / 100);
  const baroNeedlePt = polarToSvg(
    120,
    120,
    62,
    310 + Math.max(-35, Math.min(35, baroDelta3h * 12))
  );
  const windNeedlePt = polarToSvg(120, 120, 62, windBearing);

  const q1ToneClass =
    cpaWatch.tone === 'alert'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : cpaWatch.tone === 'staleAis' || cpaWatch.tone === 'delayedNav'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  const q2ToneClass =
    shoal.alertLevel === 'WARNING' || ukcM < 1.0
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : shoal.alertLevel === 'CAUTION' || ukcM < 2.0
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  const q3ToneClass = isSquallFlag
    ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
    : isWatchFlag
    ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
    : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  const q4ToneClass =
    batteryPct < 35
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : netDailyWh < 0 || batteryPct < 60
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-1 grid-rows-[60fr_40fr] gap-1.5 overflow-hidden bg-[#090A0D] p-1.5 text-[#F59E0B] tabular-nums sm:grid-cols-2">
      {/* Q1: Traffic & CPA Guard */}
      <section
        aria-label="Traffic and CPA Guard"
        className="flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-[#38BDF8]/35 bg-[#0D0E12] p-1.5"
      >
        <div className="flex shrink-0 items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
              1 · CPA GUARD
            </span>
            <span className={`shrink-0 rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${q1ToneClass}`}>
              {cpaWatch.badge}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {([5, 10, 15] as const).map((nm) => (
              <button
                key={nm}
                type="button"
                aria-pressed={rangeNm === nm}
                onClick={() => setRangeNm(nm)}
                className={`cursor-pointer rounded border px-1 py-0.5 font-mono text-[9px] font-bold leading-none ${
                  rangeNm === nm
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-white/20 bg-[#060910] text-[#94A3B8]'
                }`}
              >
                {nm}nm
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigateTab('AIS/CPA')}
              className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]"
            >
              AIS/CPA →
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1.55fr_1fr] gap-1.5">
          <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-[#060910] p-1">
            <div className="flex shrink-0 justify-between font-mono text-[9px] text-[#94A3B8]">
              <span>{rangeNm}NM · 1NM RING</span>
              <span className="truncate text-[#38BDF8]">
                {activePreset.name} · {activePreset.range.toFixed(1)}nm
              </span>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <svg viewBox="0 0 360 360" className="aspect-square h-full max-h-full w-auto max-w-full overflow-visible">
                <circle cx="180" cy="180" r="154" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="2 5" />
                <circle cx="180" cy="180" r="102" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 5" />
                <circle cx="180" cy="180" r="52" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 5" />
                <circle
                  cx="180"
                  cy="180"
                  r={cpaRingR.toFixed(1)}
                  fill="none"
                  stroke={countUnder1 > 0 ? '#EF4444' : '#F59E0B'}
                  strokeWidth="1.2"
                  strokeDasharray="3 4"
                />
                <text x="180" y={180 - cpaRingR - 5} textAnchor="middle" fill="#FBBF24" fontSize="10.5" fontWeight="700">
                  1.0 NM CPA
                </text>
                <line x1="26" y1="180" x2="334" y2="180" stroke="#1e293b" strokeWidth="1" />
                <line x1="180" y1="26" x2="180" y2="334" stroke="#1e293b" strokeWidth="1" />

                {SPREAD_AIS_PRESETS.map((boat, idx) => {
                  const bR = Math.min(maxR, (boat.range / rangeNm) * maxR);
                  const pt = polarToSvg(180, 180, bR, boat.bearingDeg);
                  const isSel = idx === selectedIdx;
                  const isDanger = boat.cpa < CPA_ALERT_THRESHOLD_NM;
                  const col = !streamHealth.ais.valid ? '#F59E0B' : isDanger ? '#EF4444' : '#22C55E';
                  return (
                    <g
                      key={boat.name}
                      className="cursor-pointer"
                      onClick={() => setSelectedIdx(idx)}
                    >
                      {isSel && (
                        <circle cx={pt.x.toFixed(1)} cy={pt.y.toFixed(1)} r="9" fill="none" stroke="#38BDF8" strokeWidth="1.2" />
                      )}
                      <circle cx={pt.x.toFixed(1)} cy={pt.y.toFixed(1)} r="4" fill={isSel ? '#38BDF8' : col} />
                      <text
                        x={pt.x.toFixed(1)}
                        y={(pt.y - 7).toFixed(1)}
                        textAnchor="middle"
                        fill={isSel ? '#F8FAFC' : col}
                        fontSize="10"
                        fontWeight="700"
                      >
                        {idx + 1}·{boat.range.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={activePt.x.toFixed(1)}
                  y1={activePt.y.toFixed(1)}
                  x2={cpaPt.x.toFixed(1)}
                  y2={cpaPt.y.toFixed(1)}
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
                <circle cx="180" cy="180" r="4.5" fill="none" stroke="#22C55E" strokeWidth="1.2" />
                <text x="180" y="196" textAnchor="middle" fill="#22C55E" fontSize="10.5" fontWeight="700">
                  OWN {ownSog.toFixed(1)}k·{String(Math.round(ownCog)).padStart(3, '0')}°
                </text>
              </svg>
            </div>
          </div>

          <div className="grid min-h-0 grid-rows-5 gap-0.5 font-mono text-[9.5px]">
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">CPA</span>
              <span className={`font-extrabold ${activePreset.cpa < 1.0 ? 'text-[#EF4444]' : 'text-[#F8FAFC]'}`}>
                {activePreset.cpa.toFixed(2)} nm
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">TCPA</span>
              <span className="font-bold text-[#38BDF8]">
                {selectedGeometry.tcpaMin !== null ? `${selectedGeometry.tcpaMin.toFixed(1)}m` : 'STEADY'}
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">&lt;1.0NM</span>
              <span className={`font-extrabold ${countUnder1 > 0 ? 'text-[#EF4444]' : 'text-[#22C55E]'}`}>
                {countUnder1} / {SPREAD_AIS_PRESETS.length}
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5 text-[8.5px]">
              <span className={streamHealth.ais.valid ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                AIS {Math.round(streamHealth.ais.ageMs / 1000)}s
              </span>
              <span className={streamHealth.gnss.valid && streamHealth.nav.valid ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                {streamHealth.gnss.datumOk ? 'WGS84' : 'CHK'}
              </span>
            </div>
            <div className={`flex min-h-0 items-center justify-between rounded border px-1.5 text-[8.5px] font-bold ${q1ToneClass}`}>
              <span>WATCH</span>
              <span className="truncate">{cpaWatch.stateKey.replace(/_/g, ' ')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Q2: Course, Set/Drift & Shoal Coupling */}
      <section
        aria-label="Course, Set/Drift and Shoal Coupling"
        className="flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-[#38BDF8]/35 bg-[#0D0E12] p-1.5"
      >
        <div className="flex shrink-0 items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
              2 · SET/DRIFT &amp; SHOAL
            </span>
            <span className={`shrink-0 rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${q2ToneClass}`}>
              {shoal.alertLevel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('Helm')}
            className="shrink-0 cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]"
          >
            Helm →
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1.55fr_1fr] gap-1.5">
          <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-[#060910] p-1">
            <div className="flex shrink-0 justify-between font-mono text-[9px] text-[#94A3B8]">
              <span>HDG · COG · SET/DRIFT</span>
              <span className="text-[#F59E0B]">
                SET {String(Math.round(setDrift.setDeg)).padStart(3, '0')}° · {setDrift.driftKn.toFixed(1)}k
              </span>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <svg viewBox="0 0 360 360" className="aspect-square h-full max-h-full w-auto max-w-full overflow-visible">
                <circle cx="180" cy="180" r="146" fill="none" stroke="#334155" strokeWidth="1.2" />
                <circle cx="180" cy="180" r="98" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 5" />
                <line x1="180" y1="180" x2={shoalPt.x.toFixed(1)} y2={shoalPt.y.toFixed(1)} stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="4 3" />
                <circle cx={shoalPt.x.toFixed(1)} cy={shoalPt.y.toFixed(1)} r="4" fill="#F59E0B" />
                <line x1="180" y1="180" x2={hdgPt.x.toFixed(1)} y2={hdgPt.y.toFixed(1)} stroke="#38BDF8" strokeWidth="1.6" />
                <circle cx={hdgPt.x.toFixed(1)} cy={hdgPt.y.toFixed(1)} r="4" fill="#38BDF8" />
                <text x={hdgPt.x.toFixed(1)} y={(hdgPt.y - 8).toFixed(1)} textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontWeight="700">
                  HDG {String(Math.round(hdg)).padStart(3, '0')}°
                </text>
                <line x1="180" y1="180" x2={cogPt.x.toFixed(1)} y2={cogPt.y.toFixed(1)} stroke="#22C55E" strokeWidth="1.5" strokeDasharray="5 3" />
                <circle cx={cogPt.x.toFixed(1)} cy={cogPt.y.toFixed(1)} r="4" fill="#22C55E" />
                <text x={cogPt.x.toFixed(1)} y={(cogPt.y + 14).toFixed(1)} textAnchor="middle" fill="#22C55E" fontSize="10.5" fontWeight="700">
                  COG {String(Math.round(ownCog)).padStart(3, '0')}°
                </text>
                <line x1="180" y1="180" x2={setPt.x.toFixed(1)} y2={setPt.y.toFixed(1)} stroke="#FACC15" strokeWidth="2" />
                <circle cx={setPt.x.toFixed(1)} cy={setPt.y.toFixed(1)} r="4.5" fill="#FACC15" />
                <circle cx="180" cy="180" r="3.5" fill="#F8FAFC" />
              </svg>
            </div>
          </div>

          <div className="grid min-h-0 grid-rows-5 gap-0.5 font-mono text-[9.5px]">
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">HDG/COG</span>
              <span className="font-bold text-[#F8FAFC]">
                {String(Math.round(hdg)).padStart(3, '0')}°/{String(Math.round(ownCog)).padStart(3, '0')}°
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">STW/SOG</span>
              <span className="font-bold text-[#38BDF8]">
                {stw.toFixed(1)}/{ownSog.toFixed(1)}k
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">SET/DRF</span>
              <span className="font-bold text-[#F59E0B]">
                {String(Math.round(setDrift.setDeg)).padStart(3, '0')}°·{setDrift.driftKn.toFixed(1)}k
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5 text-[8.5px]">
              <span className="text-[#94A3B8]">UKC</span>
              <span className={`font-extrabold ${ukcM < 1.5 ? 'text-[#EF4444]' : 'text-[#22C55E]'}`}>
                {ukcM >= 0 ? `+${ukcM.toFixed(1)}m` : `${ukcM.toFixed(1)}m`}
              </span>
            </div>
            <div className={`flex min-h-0 items-center justify-between rounded border px-1.5 text-[8.5px] font-bold ${q2ToneClass}`}>
              <span>SHOAL</span>
              <span className="truncate">{tideStatus === 'Verified' ? 'TIDE OK' : 'TIDE UNV'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Q3: Weather, Squall & Model Spread */}
      <section
        aria-label="Weather, Squall and Model Spread"
        className="flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-[#F59E0B]/35 bg-[#0D0E12] p-1.5"
      >
        <div className="flex shrink-0 items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
              3 · WEATHER &amp; SQUALL
            </span>
            <span className={`shrink-0 rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${q3ToneClass}`}>
              {isSquallFlag ? 'SQUALL' : isWatchFlag ? 'WATCH' : 'STEADY'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('Weather')}
            className="shrink-0 cursor-pointer rounded border border-[#F59E0B]/50 bg-[#261B0A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F59E0B]"
          >
            Weather →
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1.55fr_1fr] gap-1.5">
          <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-[#060910] p-1">
            <div className="flex shrink-0 justify-between font-mono text-[9px] text-[#94A3B8]">
              <span>WND/GST · 3H ΔP</span>
              <span className="text-[#38BDF8]">
                {baroHpa.toFixed(0)}hPa · {baroDelta3h >= 0 ? '+' : ''}{baroDelta3h.toFixed(1)}/3h
              </span>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <svg viewBox="0 0 360 260" className="h-full max-h-full w-auto max-w-full overflow-visible">
                <circle cx="130" cy="130" r="102" fill="none" stroke="#334155" strokeWidth="1.2" />
                <circle cx="130" cy="130" r="66" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 4" />
                <line x1="130" y1="130" x2={gustPt.x.toFixed(1)} y2={gustPt.y.toFixed(1)} stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="4 3" />
                <circle cx={gustPt.x.toFixed(1)} cy={gustPt.y.toFixed(1)} r="3.5" fill="#F59E0B" />
                <line x1="130" y1="130" x2={windPt.x.toFixed(1)} y2={windPt.y.toFixed(1)} stroke="#38BDF8" strokeWidth="2" />
                <circle cx={windPt.x.toFixed(1)} cy={windPt.y.toFixed(1)} r="4" fill="#38BDF8" />
                <text x="130" y="126" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="700">
                  {windKn.toFixed(1)}kt
                </text>
                <text x="130" y="141" textAnchor="middle" fill="#FBBF24" fontSize="10.5" fontWeight="700">
                  +{gustSpreadKn.toFixed(0)}k GST
                </text>
                <rect x="266" y="34" width="76" height="192" rx="8" fill="none" stroke="#334155" strokeWidth="1.2" />
                <text x="304" y="50" textAnchor="middle" fill="#94A3B8" fontSize="10" fontWeight="700">
                  BARO 3H
                </text>
                <line x1="276" y1="130" x2="332" y2="130" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
                <rect
                  x="292"
                  y={clampedDrop < 0 ? '130' : (130 - baroBarH).toFixed(1)}
                  width="24"
                  height={baroBarH.toFixed(1)}
                  rx="2"
                  fill={clampedDrop <= -2.0 ? '#EF4444' : clampedDrop <= -1.0 ? '#F59E0B' : '#22C55E'}
                />
                <text x="304" y="182" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="700">
                  {baroDelta3h >= 0 ? '+' : ''}{baroDelta3h.toFixed(1)}/3h
                </text>
              </svg>
            </div>
          </div>

          <div className="grid min-h-0 grid-rows-5 gap-0.5 font-mono text-[9px]">
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">SPREAD</span>
              <span className="font-bold text-[#F59E0B]">+{gustSpreadKn.toFixed(0)}k ({windKn.toFixed(0)}/{gustKn.toFixed(0)})</span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">3H ΔP</span>
              <span className="font-bold text-[#38BDF8]">{baroDelta3h >= 0 ? '+' : ''}{baroDelta3h.toFixed(1)}hPa</span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">MODELS</span>
              <span className="truncate font-bold text-[#22C55E]">MET·OM·EUM</span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">BARO</span>
              <span className="font-bold text-[#F8FAFC]">{baroHpa.toFixed(0)} hPa</span>
            </div>
            <div className={`flex min-h-0 items-center justify-between rounded border px-1.5 text-[8.5px] font-bold ${q3ToneClass}`}>
              <span>CUE</span>
              <span className="truncate">{isSquallFlag ? 'SQUALL ALERT' : isWatchFlag ? 'GUST/ΔP WATCH' : 'NOMINAL'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Q4: Autonomy Runway, Cold-Chain & Pumps */}
      <section
        aria-label="Autonomy Runway, Cold-Chain and Pumps"
        className="flex min-h-0 flex-col gap-1 overflow-hidden rounded-xl border border-[#22C55E]/35 bg-[#0D0E12] p-1.5"
      >
        <div className="flex shrink-0 items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
              4 · RUNWAY &amp; PUMPS
            </span>
            <span className={`shrink-0 rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${q4ToneClass}`}>
              {Math.round(batteryPct)}%
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('Water/Pumps')}
            className="shrink-0 cursor-pointer rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#22C55E]"
          >
            Water/Pumps →
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1.15fr_1fr] gap-1.5">
          <div className="flex min-h-0 items-center justify-center rounded-lg border border-white/10 bg-[#060910] p-1">
            <svg viewBox="0 0 240 240" className="aspect-square h-full max-h-full w-auto max-w-full overflow-visible">
              <circle cx="120" cy="120" r="96" fill="none" stroke="#1e293b" strokeWidth="1.5" />
              <circle
                cx="120"
                cy="120"
                r="96"
                fill="none"
                stroke={batteryPct < 35 ? '#EF4444' : netDailyWh < 0 ? '#F59E0B' : '#22C55E'}
                strokeWidth="2.5"
                strokeDasharray={socCirc}
                strokeDashoffset={socOffset.toFixed(1)}
                strokeLinecap="round"
                transform="rotate(-90 120 120)"
              />
              <circle cx="120" cy="120" r="68" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="3 4" />
              <line x1="120" y1="120" x2={baroNeedlePt.x.toFixed(1)} y2={baroNeedlePt.y.toFixed(1)} stroke="#38BDF8" strokeWidth="1.6" />
              <line x1="120" y1="120" x2={windNeedlePt.x.toFixed(1)} y2={windNeedlePt.y.toFixed(1)} stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="4 2" />
              <text x="120" y="106" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontWeight="700">
                2,867Wh @80%
              </text>
              <text x="120" y="121" textAnchor="middle" fill="#22C55E" fontSize="11" fontWeight="700">
                {runwayLabel}
              </text>
              <text x="120" y="136" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="700">
                {Math.round(batteryPct)}% · {remainingWh.toLocaleString()}Wh
              </text>
            </svg>
          </div>

          <div className="grid min-h-0 grid-rows-5 gap-0.5 font-mono text-[9px]">
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">RUNWAY</span>
              <span className="truncate font-bold text-[#22C55E]">{runwayLabel}</span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">SOL/65L</span>
              <span className="truncate font-bold text-[#38BDF8]">
                {Math.round(solarW)}W · {freezerTempC.toFixed(1)}°C
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">INHIBIT</span>
              <span className="truncate font-bold text-[#F59E0B]">
                {roPct > 0 ? 'RO INHIBIT ON' : 'ARMED STBY'}
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">BILGE/RO</span>
              <span className="truncate font-bold text-[#F8FAFC]">
                {bilgeDry ? 'DRY' : 'WET'} · RO {Math.round(roPct)}%
              </span>
            </div>
            <div className="flex min-h-0 items-center justify-between rounded border border-white/10 bg-[#060910] px-1.5">
              <span className="text-[8.5px] text-[#94A3B8]">BANK</span>
              <span className="truncate font-bold text-[#22C55E]">{remainingWh}Wh</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function CpaPlot({
  staleFeed,
  telemetry,
}: {
  staleFeed: boolean;
  telemetry?: TelemetryState;
}) {
  const [rangeNm, setRangeNm] = useState<5 | 10 | 15>(10);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const scale = rangeNm === 5 ? 1.15 : rangeNm === 10 ? 0.72 : 0.48;
  const activeTarget = SPREAD_AIS_PRESETS[selectedIdx] ?? SPREAD_AIS_PRESETS[0];
  const nearestTarget = SPREAD_AIS_PRESETS.reduce(
    (best, curr) => (curr.cpa < best.cpa ? curr : best),
    SPREAD_AIS_PRESETS[0]
  );
  const alerts = SPREAD_AIS_PRESETS.filter((t) => t.cpa < CPA_ALERT_THRESHOLD_NM).length;

  const streamHealth = useMemo(
    () =>
      evaluateStreamHealth({
        aisHealth: telemetry?.trafficPower?.aisHealth,
        gnssHealth: telemetry?.nav?.gnssHealth,
        navHealth: telemetry?.nav?.navHealth,
        wgs84DatumOk: telemetry?.nav?.wgs84DatumOk ?? telemetry?.wgs84DatumOk,
        staleFeed,
      }),
    [telemetry, staleFeed]
  );

  const selectedGeometry = useMemo(
    () =>
      computeTargetCpaGeometry({
        rangeNm: activeTarget.range,
        bearingDeg: activeTarget.bearingDeg,
        targetSpeedKn: activeTarget.speed,
        targetCourseDeg: activeTarget.courseDeg,
        ownSogKn: safeNum(telemetry?.nav?.sogKn ?? telemetry?.sogKn, 5.5),
        ownCogDeg: safeNum(telemetry?.nav?.cogDeg ?? telemetry?.cogDeg, 242),
      }),
    [activeTarget, telemetry]
  );

  const watchState = useMemo(
    () =>
      classifyCpaWatchState({
        nearestCpaNm: nearestTarget.cpa,
        isClosing: selectedGeometry.isClosing || nearestTarget.cpa < CPA_ALERT_THRESHOLD_NM,
        tcpaMin: selectedGeometry.tcpaMin,
        streamHealth,
      }),
    [nearestTarget.cpa, selectedGeometry.isClosing, selectedGeometry.tcpaMin, streamHealth]
  );

  const badgeClass =
    watchState.tone === 'alert'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : watchState.tone === 'staleAis'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : watchState.tone === 'delayedNav'
      ? 'border-[#F97316] bg-[#271307] text-[#FB923C]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  const statusTextClass =
    watchState.tone === 'alert'
      ? 'text-[#EF4444]'
      : watchState.tone === 'staleAis' || watchState.tone === 'delayedNav'
      ? 'text-[#F59E0B]'
      : 'text-[#38BDF8]';

  return (
    <div className="flex h-full min-h-0 flex-col justify-between overflow-hidden bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {([5, 10, 15] as const).map((nm) => {
            const active = rangeNm === nm;
            return (
              <button
                key={nm}
                type="button"
                className={`h-6 w-14 cursor-pointer rounded-md border text-[10px] font-bold leading-none transition-colors ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
                onClick={() => setRangeNm(nm)}
              >
                {nm}nm
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1 font-mono text-[9px] font-bold">
          <span className={`rounded border px-1.5 py-0.5 ${badgeClass}`}>
            {watchState.badge} · {alerts} &lt;1.0NM
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 ${
              streamHealth.ais.valid
                ? 'border-[#22C55E]/40 bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/50 bg-[#261B0A] text-[#F59E0B]'
            }`}
          >
            AIS {streamHealth.ais.valid ? 'OK' : 'STALE'} ({Math.round(streamHealth.ais.ageMs / 1000)}s)
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 ${
              streamHealth.gnss.valid && streamHealth.nav.valid
                ? 'border-[#22C55E]/40 bg-[#09150E] text-[#22C55E]'
                : 'border-[#F97316]/50 bg-[#271307] text-[#FB923C]'
            }`}
          >
            FIX/NAV {streamHealth.gnss.valid && streamHealth.nav.valid ? 'OK' : 'DELAYED'}
          </span>
        </div>
      </div>

      <div className="my-0.5 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 230 190"
          className="h-full max-h-[290px] w-full max-w-[420px]"
          role="img"
          aria-label={`AIS CPA radar plot at ${rangeNm} nautical miles`}
        >
          {[28, 54, 80].map((r, idx) => (
            <g key={r}>
              <circle
                cx="115"
                cy="102"
                r={r}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.35"
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />
              <text x="118" y={102 - r + 9} fontSize="9.5" fontWeight="700" fill="#38BDF8">
                {((rangeNm * (idx + 1)) / 3).toFixed(1)}nm
              </text>
            </g>
          ))}
          <text x="112" y="13" fontSize="10.5" fontWeight="700" fill="#38BDF8">
            N
          </text>
          <polygon points="115,94 120,108 115,104 110,108" fill="#F59E0B" />
          {SPREAD_AIS_PRESETS.map((t, i) => {
            const rPx = Math.min(82, (t.range / rangeNm) * 76 * scale + 12);
            const pt = polarToSvg(115, 102, rPx, t.bearingDeg);
            const px = +pt.x.toFixed(1);
            const py = +pt.y.toFixed(1);
            const danger = t.cpa < CPA_ALERT_THRESHOLD_NM;
            const selected = i === selectedIdx;
            const color = !streamHealth.ais.valid ? '#F59E0B' : danger ? '#EF4444' : '#22C55E';
            return (
              <g key={t.name} className="cursor-pointer" onClick={() => setSelectedIdx(i)}>
                {selected && (
                  <circle cx={px} cy={py} r="9" fill="none" stroke="#38BDF8" strokeWidth="1.1" />
                )}
                <polygon
                  points={`${px},${py - 5} ${px + 4.5},${py + 3.5} ${px - 4.5},${py + 3.5}`}
                  fill={color}
                />
                {danger && (
                  <line
                    x1={px}
                    y1={py}
                    x2="115"
                    y2="102"
                    stroke={color}
                    strokeWidth="1.1"
                    strokeDasharray={!streamHealth.ais.valid ? '3 2' : undefined}
                  />
                )}
                <text
                  x={px + 6}
                  y={py + 3}
                  fontSize="9.5"
                  fontWeight="700"
                  fill={selected ? '#38BDF8' : color}
                >
                  {i + 1}
                  {danger ? '!' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid shrink-0 grid-cols-6 gap-1 text-[9px]">
        {SPREAD_AIS_PRESETS.map((t, i) => {
          const danger = t.cpa < CPA_ALERT_THRESHOLD_NM;
          const selected = i === selectedIdx;
          return (
            <button
              key={t.name}
              type="button"
              onClick={() => setSelectedIdx(i)}
              className={`min-w-0 cursor-pointer truncate rounded border px-1.5 py-1 text-left ${
                selected
                  ? 'border-[#38BDF8] bg-[#0B1926]'
                  : !streamHealth.ais.valid
                  ? 'border-[#F59E0B]/50 bg-[#261B0A]/60'
                  : danger
                  ? 'border-[#EF4444]/60 bg-[#240B0E]/60'
                  : 'border-[#22C55E]/40 bg-[#09150E]/60'
              }`}
            >
              <div
                className={`truncate font-bold ${
                  !streamHealth.ais.valid
                    ? 'text-[#F59E0B]'
                    : danger
                    ? 'text-[#EF4444]'
                    : 'text-[#22C55E]'
                }`}
              >
                {i + 1}·{t.name}
              </div>
              <div className="truncate font-mono text-[8.5px] text-[#F8FAFC]">
                R{t.range}·CPA{t.cpa}
              </div>
            </button>
          );
        })}
      </div>

      <div className={`mt-1 shrink-0 truncate border-t border-[#F59E0B]/30 pt-0.5 font-mono text-[10px] font-bold ${statusTextClass}`}>
        {watchState.headline} · {activeTarget.name} R{activeTarget.range}nm CPA{activeTarget.cpa}nm · {watchState.listenOnlyNote}
      </div>
    </div>
  );
}

export function SwipeChartDeck({
  chartIndex,
  onChangeChart,
  staleFeed,
  telemetryStatus,
  navProfile,
  telemetry,
}: {
  chartIndex: number;
  onChangeChart: (nextIndex: number) => void;
  staleFeed: boolean;
  telemetryStatus: string;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}) {
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [showCpaOverlay, setShowCpaOverlay] = useState(true);
  const safeIndex =
    ((Number(chartIndex) % chartDeck.length) + chartDeck.length) % chartDeck.length;
  const active = chartDeck[safeIndex] ?? chartDeck[0];

  const draftM = Number(navProfile?.draftM ?? DEFAULT_DRAFT_M);
  const bufferM = Number(navProfile?.bufferM ?? DEFAULT_BUFFER_M);
  const safetyDepth = (draftM + bufferM).toFixed(1);
  const orientation = navProfile?.orientation ?? 'North-Up';
  const fourColourDepth = navProfile?.fourColourDepth ?? DEFAULT_FOUR_COLOUR_DEPTH;
  const soundingsS = navProfile?.soundingsS ?? DEFAULT_SOUNDINGS_S;

  const rawHdg = Number(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg ?? DEFAULT_HDG_DEG);
  const hdg3 = String(Math.round(Number.isFinite(rawHdg) ? rawHdg : DEFAULT_HDG_DEG)).padStart(
    3,
    '0'
  );

  const go = (delta: number) => {
    const next = (safeIndex + delta + chartDeck.length) % chartDeck.length;
    onChangeChart(next);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragStartX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX === null) return;
    const dx = e.clientX - dragStartX;
    setDragStartX(null);
    if (Math.abs(dx) >= 45) {
      go(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="flex h-full min-h-0 cursor-grab flex-col justify-between overflow-hidden bg-[#090A0D] p-2.5 text-[#F59E0B] select-none active:cursor-grabbing tabular-nums"
    >
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded border border-[#38BDF8] bg-[#0B1926] px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
            CHART {safeIndex + 1}/{chartDeck.length}
          </span>
          <span className="truncate text-[10px] font-semibold text-[#22C55E]">
            {active.scale} · {orientation} · Safe {safetyDepth}m
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className={`${button} min-h-7 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-2 text-[10px] font-bold text-[#F59E0B]`}
            onClick={() => go(-1)}
          >
            ← Prev
          </button>
          <button
            type="button"
            className={`${button} min-h-7 cursor-pointer border border-[#38BDF8] bg-[#0B1926] px-2 text-[10px] font-bold text-[#38BDF8]`}
            onClick={() => go(1)}
          >
            Next →
          </button>
        </div>
      </div>

      <div className="mt-1 flex shrink-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#F8FAFC]">{active.title}</div>
          <div className="truncate text-[10px] text-[#38BDF8]">{active.subtitle}</div>
        </div>
        <button
          type="button"
          aria-pressed={showCpaOverlay}
          onClick={() => setShowCpaOverlay(!showCpaOverlay)}
          className={`shrink-0 cursor-pointer rounded border px-2 py-0.5 font-mono text-[9px] font-bold ${
            showCpaOverlay
              ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
              : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
          }`}
        >
          CPA {showCpaOverlay ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="my-1.5 min-h-0 flex-1 overflow-hidden rounded-xl border border-[#38BDF8]/40 bg-[#070B10] p-1.5">
        <svg
          viewBox="0 0 600 260"
          className="h-full w-full"
          role="img"
          aria-label={`${active.title} chart preview`}
        >
          {[50, 100, 150, 200].map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2="580"
              y2={y}
              stroke="#38BDF8"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
          ))}
          {[120, 240, 360, 480].map((x) => (
            <line
              key={x}
              x1={x}
              y1="15"
              x2={x}
              y2="245"
              stroke="#38BDF8"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
          ))}
          <path d={active.contour} fill="none" stroke="#38BDF8" strokeWidth="1.8" />
          {fourColourDepth && (
            <path
              d={active.shoal}
              fill="none"
              stroke="#22C55E"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
          )}
          <circle cx="295" cy="148" r="22" fill="none" stroke="#F59E0B" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="295" y1="148" x2="230" y2="132" stroke="#F59E0B" strokeWidth="1.5" />
          <line
            x1="295"
            y1="148"
            x2="220"
            y2="170"
            stroke="#22C55E"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path d="M295 136l6 18-6-4-6 4Z" fill="#F59E0B" />
          <text x="310" y="152" fontSize="12" fontWeight="700" fill="#F8FAFC">
            S/Y SOLSTICE · {hdg3}°
          </text>
          {soundingsS && (
            <text x="48" y="196" fontSize="11" fontWeight="700" fill="#38BDF8">
              SAFE {safetyDepth}m
            </text>
          )}
          {showCpaOverlay && (
            <>
              <circle cx="430" cy="112" r="7" fill="none" stroke="#EF4444" strokeWidth="1.4" />
              <text x="441" y="115" fontSize="11" fontWeight="700" fill="#EF4444">
                CPA 0.6 NM FLAG
              </text>
            </>
          )}
          <rect
            x="24"
            y="22"
            width="172"
            height="22"
            rx="4"
            fill="#090A0D"
            stroke="#38BDF8"
            strokeOpacity="0.5"
          />
          <text x="32" y="36" fontSize="10.5" fontWeight="700" fill="#38BDF8">
            {active.stream}
          </text>
        </svg>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="truncate text-[10px] text-[#F59E0B]">{active.note}</span>
        <div className="flex shrink-0 items-center gap-1">
          {chartDeck.map((item, idx) => {
            const current = idx === safeIndex;
            const shortName =
              item.id === 'coastal' ? 'Coastal' : item.id === 'harbour' ? 'Harbour' : 'Routeing';
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.title}
                aria-pressed={current}
                onClick={() => onChangeChart(idx)}
                className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  current
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`mt-1 shrink-0 truncate border-t border-[#F59E0B]/30 pt-1 text-[10px] font-semibold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        {staleFeed ? 'STALE WATCHDOG · CHART OVERLAY UNVERIFIED' : `Illustrative preview · ${telemetryStatus}`}
      </div>
    </div>
  );
}

const LEGEND_TRACKS = [
  { num: '01', title: 'Is This Love', duration: '3:52' },
  { num: '02', title: 'No Woman, No Cry (Live)', duration: '7:08' },
  { num: '03', title: 'Could You Be Loved', duration: '3:57' },
  { num: '04', title: 'Three Little Birds', duration: '3:00' },
  { num: '05', title: 'Buffalo Soldier', duration: '4:16' },
  { num: '06', title: 'Get Up, Stand Up', duration: '3:17' },
  { num: '07', title: 'Stir It Up', duration: '5:33' },
  { num: '08', title: 'Easy Skanking', duration: '2:57' },
  { num: '09', title: 'One Love / People Get Ready', duration: '2:52' },
  { num: '10', title: 'I Shot the Sheriff', duration: '4:41' },
  { num: '11', title: 'Waiting in Vain', duration: '4:16' },
  { num: '12', title: 'Redemption Song', duration: '3:47' },
  { num: '13', title: 'Satisfy My Soul', duration: '4:31' },
  { num: '14', title: 'Exodus', duration: '4:30' },
];

export function FlacNowPlayingPanel({
  alertWake,
  playing,
  onTogglePlay,
}: {
  alertWake: boolean;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  const [trackIdx, setTrackIdx] = useState(0);
  const track = flacTracks[trackIdx % flacTracks.length];
  const activeQueueIdx = trackIdx % LEGEND_TRACKS.length;
  const visibleStart = Math.max(0, Math.min(activeQueueIdx - 1, LEGEND_TRACKS.length - 4));
  const visibleTracks = LEGEND_TRACKS.slice(visibleStart, visibleStart + 4);

  return (
    <div className="flex h-full min-h-0 flex-col justify-between overflow-hidden bg-[#090A0D] p-3 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 items-center justify-between border-b border-[#38BDF8]/40 pb-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#F8FAFC]">FLAC_AX · EXCLUSIVE DAC</div>
          <div className="truncate text-[10px] font-semibold text-[#38BDF8]">
            {track.spec} · Legend (54:18)
          </div>
        </div>
        <span className="shrink-0 rounded border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
          {alertWake ? 'MUTED · ALERT' : playing ? 'PLAYING' : 'PAUSED'}
        </span>
      </div>

      <div className="my-1.5 min-h-0 flex-1 space-y-1.5 overflow-hidden">
        <div>
          <div className="truncate text-base font-bold text-[#F8FAFC]">{track.title}</div>
          <div className="truncate text-xs font-semibold text-[#38BDF8]">
            Bob Marley &amp; The Wailers · {track.album}
          </div>
        </div>

        <div className="space-y-1 rounded-lg border border-[#38BDF8]/25 bg-[#0D0E12] p-1.5">
          {visibleTracks.map((item) => {
            const idx = LEGEND_TRACKS.findIndex((t) => t.num === item.num);
            const isCurrent = idx === activeQueueIdx;
            return (
              <div key={item.num} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setTrackIdx(idx % flacTracks.length)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left font-mono text-[10px] ${
                    isCurrent
                      ? 'border border-[#38BDF8]/60 bg-[#0B1926] font-bold text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">
                    <span className="mr-1.5 text-[#38BDF8]">{item.num}</span>
                    {item.title}
                  </span>
                  <span className="ml-2 shrink-0 text-[#F59E0B]">{item.duration}</span>
                </button>

                {isCurrent && (
                  <div className="px-2 pb-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#070B10]">
                      <div
                        className="h-full bg-[#22C55E]"
                        style={{ width: `${track.pct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-[10px] font-semibold text-[#F59E0B]">
                      <span>{track.elapsed}</span>
                      <span>{track.duration}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className={`${button} min-h-8 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
          onClick={() => setTrackIdx((i) => (i - 1 + flacTracks.length) % flacTracks.length)}
        >
          Prev
        </button>
        <button
          type="button"
          className={`${button} min-h-8 flex-1 cursor-pointer border border-[#38BDF8] bg-[#0B1926] text-xs font-bold text-[#38BDF8]`}
          onClick={onTogglePlay}
        >
          {alertWake ? 'Suspended (Alert)' : playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className={`${button} min-h-8 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
          onClick={() => setTrackIdx((i) => (i + 1) % flacTracks.length)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
