import { useMemo, useState } from 'react';
import type { TelemetryState } from '@/types/marineUi';

const USABLE_BANK_WH_80_DOD = 2867;
const RO_BATCH_POWER_W = 245;
const FREEZER_ECO_POWER_W = 45;
const BASELINE_HOUSE_DRAW_W = 32;

type PumpSubSection = 'both' | 'cold_ro' | 'pumps_bilge';

export interface WatermakerColdChainState {
  tankPct: number;
  roPct: number;
  freezerTempC: number;
  batteryV: number;
  solarW: number;
  estSocPct: number;
  remainingWh: number;
  coldChainDrawW: number;
  surplusAfterRoW: number;
  freezerInhibitedNow: boolean;
  mode:
    | 'FAVOR_CHUBBY_BATCH'
    | 'RO_BATCH_IN_PROGRESS'
    | 'PROTECT_COLD_CHAIN'
    | 'TANKS_FULL'
    | 'CONSERVE_POWER';
  badge: string;
  tone: 'surplus' | 'protect' | 'conserve' | 'nominal';
  recommendation: string;
}

export interface PumpDiagnosticsState {
  bilgeCurrentA: number;
  roCurrentA: number;
  bilgeWatts: number;
  roWatts: number;
  totalPumpWatts: number;
  bilgeStatus: string;
  bilgeTone: 'nominal' | 'watch' | 'alert';
  roStatus: string;
  summaryNote: string;
}

function safeNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function formatDuration(seconds: unknown): string {
  const safeSec = Math.max(0, Math.round(safeNum(seconds, 0)));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function evaluateWatermakerColdChain({
  tankPct,
  roPct,
  freezerTempC,
  batteryV,
  solarW,
  roRunning,
  freezerInhibitEnabled,
}: {
  tankPct: number;
  roPct: number;
  freezerTempC: number;
  batteryV: number;
  solarW: number;
  roRunning: boolean;
  freezerInhibitEnabled: boolean;
}): WatermakerColdChainState {
  const safeTankPct = clamp(safeNum(tankPct, 78), 0, 100);
  const safeRoPct = clamp(safeNum(roPct, 0), 0, 100);
  const safeFreezerC = safeNum(freezerTempC, -18.0);
  const safeBatteryV = safeNum(batteryV, 13.2);
  const safeSolarW = Math.max(0, safeNum(solarW, 145));

  const estSocPct = clamp(((safeBatteryV - 12.2) / 1.3) * 100, 5, 100);
  const remainingWh = (estSocPct / 100) * USABLE_BANK_WH_80_DOD;

  const coldChainDrawW =
    roRunning && freezerInhibitEnabled ? 0 : FREEZER_ECO_POWER_W;
  const effectiveLoadWithRoW =
    BASELINE_HOUSE_DRAW_W +
    RO_BATCH_POWER_W +
    (freezerInhibitEnabled ? 0 : FREEZER_ECO_POWER_W);
  const surplusAfterRoW = +(safeSolarW - effectiveLoadWithRoW).toFixed(0);

  const coldChainWarm = safeFreezerC > -16.5;
  const coldChainVeryWarm = safeFreezerC > -15.0;
  const bankLow = safeBatteryV < 12.7 || estSocPct < 35;
  const tankNeedModerateOrHigh = safeTankPct < 75;
  const highSolarSurplus =
    safeSolarW >= RO_BATCH_POWER_W + 40 || surplusAfterRoW >= 20;

  const freezerInhibitedNow = Boolean(roRunning && freezerInhibitEnabled);

  let mode: WatermakerColdChainState['mode'] = 'CONSERVE_POWER';
  let badge = 'CONSERVE POWER';
  let tone: WatermakerColdChainState['tone'] = 'conserve';
  let recommendation =
    'Solar surplus is below Chubby RO batch demand; hold water batch or wait for stronger sun.';

  if (coldChainVeryWarm || (coldChainWarm && bankLow)) {
    mode = 'PROTECT_COLD_CHAIN';
    badge = 'COLD-CHAIN PRIORITY';
    tone = 'protect';
    recommendation = `65L freezer at ${safeFreezerC.toFixed(
      1
    )}°C with tight bank (${safeBatteryV.toFixed(
      1
    )}V) — prioritize cold-chain recovery before an RO batch.`;
  } else if (safeTankPct >= 90 && !roRunning) {
    mode = 'TANKS_FULL';
    badge = 'TANKS NEAR FULL';
    tone = 'nominal';
    recommendation = `Freshwater tank at ${safeTankPct.toFixed(
      0
    )}% — no immediate Chubby batch needed; let solar replenish bank & hold -18.0°C.`;
  } else if (highSolarSurplus && !bankLow && tankNeedModerateOrHigh) {
    mode = 'FAVOR_CHUBBY_BATCH';
    badge = 'FAVOR CHUBBY BATCH';
    tone = 'surplus';
    recommendation = `Solar (${safeSolarW.toFixed(0)}W) & ${safeBatteryV.toFixed(
      1
    )}V bank support a Chubby batch (~${RO_BATCH_POWER_W}W); freezer_inhibit_during_ro sheds ${FREEZER_ECO_POWER_W}W while ${safeFreezerC.toFixed(
      1
    )}°C holds.`;
  } else if (roRunning) {
    mode = 'RO_BATCH_IN_PROGRESS';
    badge = freezerInhibitedNow
      ? 'RO ACTIVE · FREEZER INHIBITED'
      : 'RO ACTIVE · UNINHIBITED';
    tone = bankLow ? 'conserve' : 'surplus';
    recommendation = freezerInhibitedNow
      ? `Chubby RO batch at ${safeRoPct.toFixed(
          0
        )}% with freezer_inhibit_during_ro holding 65L freezer (${safeFreezerC.toFixed(1)}°C).`
      : `Chubby RO batch at ${safeRoPct.toFixed(
          0
        )}% while 65L freezer remains eligible (${safeFreezerC.toFixed(1)}°C).`;
  }

  return {
    tankPct: safeTankPct,
    roPct: safeRoPct,
    freezerTempC: safeFreezerC,
    batteryV: safeBatteryV,
    solarW: safeSolarW,
    estSocPct,
    remainingWh,
    coldChainDrawW,
    surplusAfterRoW,
    freezerInhibitedNow,
    mode,
    badge,
    tone,
    recommendation,
  };
}

export function evaluatePumpDiagnostics({
  bilgeWet,
  bilgeRunning,
  bilgeCurrentA,
  bilgeCycles24h,
  bilgeLastDurationSec,
  bilgeTotalRunSec,
  roRunning,
  roCurrentA,
  roCycles24h,
  busVolts,
}: {
  bilgeWet: boolean;
  bilgeRunning: boolean;
  bilgeCurrentA: number;
  bilgeCycles24h: number;
  bilgeLastDurationSec: number;
  bilgeTotalRunSec: number;
  roRunning: boolean;
  roCurrentA: number;
  roCycles24h: number;
  busVolts: number;
}): PumpDiagnosticsState {
  const safeBusV = safeNum(busVolts, 12.8);
  const bCurrent = bilgeRunning ? Math.max(0.2, safeNum(bilgeCurrentA, 4.2)) : 0;
  const rCurrent = roRunning ? Math.max(0.5, safeNum(roCurrentA, 19.0)) : 0;

  const bilgeWatts = +(bCurrent * safeBusV).toFixed(0);
  const roWatts = +(rCurrent * safeBusV).toFixed(0);
  const totalPumpWatts = bilgeWatts + roWatts;

  const cycles24h = Math.max(0, Math.round(safeNum(bilgeCycles24h, 0)));
  const lastDurSec = Math.max(0, safeNum(bilgeLastDurationSec, 0));
  const totalRunSec = Math.max(0, safeNum(bilgeTotalRunSec, 0));

  const frequentCycling = cycles24h >= 12;
  const prolongedLastCycle = lastDurSec >= 45;
  const dryRunWithCurrent = !bilgeWet && bilgeRunning && bCurrent < 1.2;

  let bilgeStatus = 'DRY · STANDBY';
  let bilgeTone: PumpDiagnosticsState['bilgeTone'] = 'nominal';

  if (bilgeWet && frequentCycling) {
    bilgeStatus = 'WET · FREQUENT CYCLES';
    bilgeTone = 'alert';
  } else if (bilgeWet || prolongedLastCycle) {
    bilgeStatus = bilgeWet ? 'WET · INFLOW ACTIVE' : 'LONG LAST CYCLE';
    bilgeTone = 'watch';
  } else if (bilgeRunning) {
    bilgeStatus = dryRunWithCurrent ? 'RUNNING · LOW DRAW' : 'PUMPING · CLEAR';
    bilgeTone = dryRunWithCurrent ? 'watch' : 'nominal';
  } else if (frequentCycling) {
    bilgeStatus = 'HIGH CYCLE COUNT (24H)';
    bilgeTone = 'watch';
  }

  const roStatus = roRunning
    ? 'RO MEMBRANE ACTIVE'
    : roCycles24h > 0
    ? 'RO STANDBY · LOGGED'
    : 'RO IDLE';

  const summaryNote =
    bilgeTone === 'alert'
      ? `Frequent bilge cycling (${cycles24h}x/24h, last ${formatDuration(
          lastDurSec
        )}, total ${formatDuration(totalRunSec)}) while wet — inspect hull/shaft & float switch.`
      : bilgeTone === 'watch'
      ? `Monitor bilge run (${formatDuration(lastDurSec)} last / ${formatDuration(
          totalRunSec
        )} total) and confirm dry-well shutoff.`
      : `Bilge ${cycles24h}x/24h (last ${formatDuration(lastDurSec)}, tot ${formatDuration(
          totalRunSec
        )}) & RO pump telemetry nominal.`;

  return {
    bilgeCurrentA: bCurrent,
    roCurrentA: rCurrent,
    bilgeWatts,
    roWatts,
    totalPumpWatts,
    bilgeStatus,
    bilgeTone,
    roStatus,
    summaryNote,
  };
}

export function PumpsAndWaterView({
  telemetry,
  staleFeed,
  telemetryStatus,
  onNotify,
}: {
  telemetry: TelemetryState;
  staleFeed: boolean;
  telemetryStatus: string;
  onNotify: (msg: string) => void;
}) {
  const [subView, setSubView] = useState<PumpSubSection>('both');
  const [roRunningSim, setRoRunningSim] = useState(false);
  const [freezerInhibitEnabled, setFreezerInhibitEnabled] = useState(true);
  const [bilgeCycles24h, setBilgeCycles24h] = useState(3);
  const [bilgeLastSec, setBilgeLastSec] = useState(11);
  const [bilgeTotalSec, setBilgeTotalSec] = useState(38);
  const [roRuns24h, setRoRuns24h] = useState(2);

  const tp = telemetry?.trafficPower;
  const tankPct = safeNum(tp?.tankPct ?? telemetry?.tankPct, 78);
  const roPct = safeNum(tp?.roPct ?? telemetry?.roPct, 0);
  const freezerTempC = safeNum(tp?.freezerTempC ?? telemetry?.freezerTempC, -18.0);
  const batteryV = safeNum(tp?.batteryV ?? telemetry?.batteryV, 13.2);
  const solarW = safeNum(tp?.solarW ?? telemetry?.solarW, 145);
  const bilgeDry = Boolean(tp?.bilgeDry ?? telemetry?.bilgeDry ?? true);
  const bilgeWet = !bilgeDry;
  const roRunning = roRunningSim || roPct > 0;

  const coldRo = useMemo(
    () =>
      evaluateWatermakerColdChain({
        tankPct,
        roPct,
        freezerTempC,
        batteryV,
        solarW,
        roRunning,
        freezerInhibitEnabled,
      }),
    [tankPct, roPct, freezerTempC, batteryV, solarW, roRunning, freezerInhibitEnabled]
  );

  const pumpDiag = useMemo(
    () =>
      evaluatePumpDiagnostics({
        bilgeWet,
        bilgeRunning: bilgeWet,
        bilgeCurrentA: 4.2,
        bilgeCycles24h,
        bilgeLastDurationSec: bilgeLastSec,
        bilgeTotalRunSec: bilgeTotalSec,
        roRunning,
        roCurrentA: 19.0,
        roCycles24h: roRuns24h,
        busVolts: batteryV,
      }),
    [bilgeWet, bilgeCycles24h, bilgeLastSec, bilgeTotalSec, roRunning, roRuns24h, batteryV]
  );

  const coldBadgeClass =
    coldRo.tone === 'surplus'
      ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
      : coldRo.tone === 'protect'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : coldRo.tone === 'conserve'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]';

  const bilgeBadgeClass =
    pumpDiag.bilgeTone === 'alert'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : pumpDiag.bilgeTone === 'watch'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  const showColdRo = subView === 'both' || subView === 'cold_ro';
  const showPumpsBilge = subView === 'both' || subView === 'pumps_bilge';

  return (
    <div className="flex h-full flex-col justify-between gap-1.5 overflow-y-auto bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['both', 'Both Sub-Screens'],
              ['cold_ro', '1 · Cold & RO Surplus'],
              ['pumps_bilge', '2 · Bilge & Pump Cycles'],
            ] as const
          ).map(([key, label]) => {
            const active = subView === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setSubView(key)}
                className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#0B1926] text-[#38BDF8]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 font-mono text-[9px]">
          <button
            type="button"
            onClick={() => {
              const nextRo = !roRunningSim;
              setRoRunningSim(nextRo);
              if (nextRo) setRoRuns24h((n) => n + 1);
              onNotify(
                `RO watermaker preview ${nextRo ? 'active' : 'idle'} · freezer_inhibit_during_ro ${
                  freezerInhibitEnabled ? 'armed' : 'off'
                }.`
              );
            }}
            className={`cursor-pointer rounded border px-1.5 py-0.5 font-bold ${
              roRunning
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                : 'border-[#F59E0B]/40 bg-[#0D0E12] text-[#F59E0B]'
            }`}
          >
            RO {roRunning ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              const nextSec = clamp(bilgeLastSec + 5, 5, 120);
              setBilgeCycles24h((c) => c + 1);
              setBilgeLastSec(nextSec);
              setBilgeTotalSec((t) => t + nextSec);
            }}
            className="cursor-pointer rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 font-bold text-[#22C55E]"
          >
            +1 Bilge Cycle
          </button>
        </div>
      </div>

      <div
        className={`grid min-h-0 flex-1 gap-2 ${
          showColdRo && showPumpsBilge ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {showColdRo && (
          <section
            aria-label="Cold and RO Surplus"
            className="flex flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0D0E12] p-2 font-mono text-[10px]"
          >
            <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-1">
              <span className="font-sans text-[10px] font-bold text-[#F8FAFC]">
                COLD &amp; RO SURPLUS
              </span>
              <span className={`rounded border px-1.5 py-0.5 text-[8px] font-bold ${coldBadgeClass}`}>
                {coldRo.badge}
              </span>
            </div>

            <div className="my-1 grid grid-cols-3 gap-1 text-[9px]">
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">TNK / RO</span>
                <span className="font-bold text-[#38BDF8]">
                  {Math.round(tankPct)}% / {Math.round(roPct)}%
                </span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">65L FRZ</span>
                <span
                  className={`font-bold ${
                    freezerTempC > -16.5 ? 'text-[#EF4444]' : 'text-[#22C55E]'
                  }`}
                >
                  {freezerTempC.toFixed(1)}°C
                </span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">BAT / SOLAR</span>
                <span className="font-bold text-[#F8FAFC]">
                  {batteryV.toFixed(1)}V · {Math.round(solarW)}W
                </span>
              </div>
            </div>

            <div className="space-y-1 rounded border border-white/10 bg-[#090A0D] p-1.5 text-[9px]">
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">freezer_inhibit_during_ro</span>
                <button
                  type="button"
                  onClick={() => setFreezerInhibitEnabled((v) => !v)}
                  className={`cursor-pointer rounded border px-1.5 py-0.2 text-[8px] font-bold ${
                    coldRo.freezerInhibitedNow
                      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                      : freezerInhibitEnabled
                      ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                      : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
                  }`}
                >
                  {coldRo.freezerInhibitedNow
                    ? 'ACTIVE (-45W)'
                    : freezerInhibitEnabled
                    ? 'ARMED'
                    : 'OFF'}
                </button>
              </div>
              <div className="flex justify-between text-[#38BDF8]">
                <span>Est. Net w/ ~{RO_BATCH_POWER_W}W RO</span>
                <span className="font-bold text-[#F8FAFC]">
                  {coldRo.surplusAfterRoW >= 0
                    ? `+${coldRo.surplusAfterRoW}W`
                    : `${coldRo.surplusAfterRoW}W`}{' '}
                  · ~{Math.round(coldRo.remainingWh)}Wh
                </span>
              </div>
            </div>

            <p className="mt-1 text-[9px] leading-snug text-[#F59E0B]">
              {coldRo.recommendation}
            </p>
          </section>
        )}

        {showPumpsBilge && (
          <section
            aria-label="Bilge and Pump Cycles"
            className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2 font-mono text-[10px]"
          >
            <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-1">
              <span className="font-sans text-[10px] font-bold text-[#F8FAFC]">
                BILGE &amp; PUMP CYCLES
              </span>
              <span className={`rounded border px-1.5 py-0.5 text-[8px] font-bold ${bilgeBadgeClass}`}>
                {pumpDiag.bilgeStatus}
              </span>
            </div>

            <div className="my-1 grid grid-cols-3 gap-1 text-[9px]">
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">24H CYCLES</span>
                <span className="font-bold text-[#F59E0B]">{bilgeCycles24h}x</span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">LAST CYCLE</span>
                <span className="font-bold text-[#F8FAFC]">{formatDuration(bilgeLastSec)}</span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">TOTAL RUN</span>
                <span className="font-bold text-[#22C55E]">{formatDuration(bilgeTotalSec)}</span>
              </div>
            </div>

            <div className="space-y-1 rounded border border-white/10 bg-[#090A0D] p-1.5 text-[9px]">
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">BILGE DRAW</span>
                <span className="text-[#F8FAFC]">
                  {pumpDiag.bilgeCurrentA.toFixed(1)}A ({pumpDiag.bilgeWatts}W) ·{' '}
                  {bilgeWet ? 'WET' : 'DRY'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">RO PUMP ({roRuns24h}x/24h)</span>
                <span className="text-[#38BDF8]">
                  {pumpDiag.roCurrentA.toFixed(1)}A ({pumpDiag.roWatts}W) · {pumpDiag.roStatus}
                </span>
              </div>
            </div>

            <p className="mt-1 text-[9px] leading-snug text-[#94A3B8]">
              {pumpDiag.summaryNote}
            </p>
          </section>
        )}
      </div>

      <div
        className={`truncate border-t border-[#F59E0B]/30 pt-0.5 font-mono text-[9px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
        }`}
      >
        2C · PUMPS &amp; WATER · LISTEN-ONLY ADVISORY · {telemetryStatus}
      </div>
    </div>
  );
}
