import { useState } from 'react';
import { ApplianceHealthStrip } from '@/components/App_epaper';
import {
  button,
  type TelemetryState,
} from '@/types/marineUi';

const DEFAULT_BATTERY_PCT = 84;
const DEFAULT_BATTERY_V = 13.3;
const DEFAULT_NET_CURRENT_A = 6.8;
const DEFAULT_SOLAR_W = 145;
const DEFAULT_FREEZER_TEMP_C = -18.0;
const DEFAULT_TANK_PCT = 78;
const DEFAULT_RO_PCT = 82;
const DEFAULT_CHARGE_SOURCE: TelemetryState['chargeSource'] = 'solar';
const DEFAULT_BILGE_DRY = true;
const LOW_SOC_THRESHOLD_PCT = 35;
const LOW_BATTERY_THRESHOLD_V = 12.4;

export function VesselSubsystemsPanel({
  telemetry,
  staleFeed,
  wgs84DatumOk,
  docked = false,
  onNotify,
}: {
  telemetry: TelemetryState;
  staleFeed: boolean;
  wgs84DatumOk: boolean;
  docked?: boolean;
  onNotify: (msg: string) => void;
}) {
  const [roRunning, setRoRunning] = useState(false);
  const [freezerHold, setFreezerHold] = useState(false);
  const [bilgeOverride, setBilgeOverride] = useState(false);

  const tp = telemetry?.trafficPower;
  const batteryPct = Number(tp?.batteryPct ?? telemetry?.batteryPct ?? DEFAULT_BATTERY_PCT);
  const batteryV = Number(tp?.batteryV ?? telemetry?.batteryV ?? DEFAULT_BATTERY_V);
  const netCurrentA = Number(tp?.netCurrentA ?? telemetry?.netCurrentA ?? DEFAULT_NET_CURRENT_A);
  const solarW = Number(tp?.solarW ?? telemetry?.solarW ?? DEFAULT_SOLAR_W);
  const freezerTempC = Number(
    tp?.freezerTempC ?? telemetry?.freezerTempC ?? DEFAULT_FREEZER_TEMP_C
  );
  const tankPct = Number(tp?.tankPct ?? telemetry?.tankPct ?? DEFAULT_TANK_PCT);
  const roPct = Number(tp?.roPct ?? telemetry?.roPct ?? DEFAULT_RO_PCT);
  const chargeSource = tp?.chargeSource ?? telemetry?.chargeSource ?? DEFAULT_CHARGE_SOURCE;
  const baseBilgeDry = tp?.bilgeDry ?? telemetry?.bilgeDry ?? DEFAULT_BILGE_DRY;
  const bilgeDry = bilgeOverride ? false : baseBilgeDry;

  const lowBattery =
    batteryPct < LOW_SOC_THRESHOLD_PCT || batteryV < LOW_BATTERY_THRESHOLD_V;
  const roInhibitsFreezer = roRunning;
  const effectiveFreezerHold = freezerHold || roInhibitsFreezer;
  const netFormatted = `${netCurrentA >= 0 ? '+' : ''}${netCurrentA.toFixed(1)}A`;

  return (
    <div className="flex h-full flex-col justify-between gap-1.5 overflow-auto bg-[#090A0D] p-2.5 text-[#F59E0B] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#F8FAFC]">
            VESSEL &amp; SUBSYSTEMS · FOGSTAR LiFePO4 · COLD &amp; WATER
          </span>
          <span className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]">
            {chargeSource.toUpperCase()}
          </span>
        </div>
        <span
          className={`rounded border px-2 py-0.5 font-mono text-[9px] font-bold ${
            !bilgeDry || lowBattery
              ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
              : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
          }`}
        >
          {!bilgeDry ? 'BILGE ALERT' : lowBattery ? 'LOW SOC' : 'NOMINAL'}
        </span>
      </div>

      <ApplianceHealthStrip telemetry={telemetry} docked={docked} compact />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[#38BDF8]/35 bg-[#0D0E12] p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#38BDF8]">HOUSE BANK · 12V 280Ah</span>
            <span className="font-mono text-xs font-extrabold text-[#F8FAFC]">
              {batteryV.toFixed(1)}V · {Math.round(batteryPct)}%
            </span>
          </div>

          <div className="my-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#070B10]">
              <div
                className={`h-full transition-all duration-300 ${
                  lowBattery ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, batteryPct))}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-[#94A3B8]">
              <span>NET {netFormatted}</span>
              <span>SOLAR {Math.round(solarW)}W</span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-1.5 font-mono text-[10px]">
            <span className="text-[#94A3B8]">DATUM WGS84</span>
            <span className={wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
              {wgs84DatumOk ? 'LOCKED' : 'CHECK'}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#F59E0B]/35 bg-[#0D0E12] p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#F59E0B]">
              65L FREEZER · 12V RO WATERMAKER
            </span>
            <span className="font-mono text-xs font-extrabold text-[#F8FAFC]">
              {freezerTempC.toFixed(1)}°C
            </span>
          </div>

          <div className="my-1 space-y-1 font-mono text-[10px]">
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">FRESH TANK</span>
              <span className="text-[#38BDF8]">{Math.round(tankPct)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">RO / CHUBBY</span>
              <span className="text-[#22C55E]">{Math.round(roPct)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">BILGE / COMP INHIBIT</span>
              <span
                className={
                  !bilgeDry
                    ? 'text-[#EF4444]'
                    : effectiveFreezerHold
                    ? 'text-[#F59E0B]'
                    : 'text-[#22C55E]'
                }
              >
                {!bilgeDry ? 'WET' : 'DRY'} ·{' '}
                {roInhibitsFreezer
                  ? 'RO INHIBIT'
                  : effectiveFreezerHold
                  ? 'HELD'
                  : 'ECO 45W'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-1.5">
            <button
              type="button"
              aria-pressed={roRunning}
              onClick={() => {
                const next = !roRunning;
                setRoRunning(next);
                onNotify(
                  next
                    ? '12V RO active · freezer_inhibit_during_ro engaged.'
                    : '12V RO standby · freezer compressor hold released.'
                );
              }}
              className={`${button} min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                roRunning
                  ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                  : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
              }`}
            >
              {roRunning ? 'RO Running' : 'Start RO'}
            </button>

            <button
              type="button"
              aria-pressed={freezerHold}
              onClick={() => setFreezerHold(!freezerHold)}
              className={`${button} min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                freezerHold
                  ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                  : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
              }`}
            >
              Hold Cold
            </button>

            <button
              type="button"
              aria-pressed={bilgeOverride}
              onClick={() => setBilgeOverride(!bilgeOverride)}
              className={`${button} min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                bilgeOverride
                  ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                  : 'border-white/15 bg-[#090A0D] text-[#94A3B8]'
              }`}
            >
              {bilgeOverride ? 'Bilge Sim ON' : 'Sim Bilge'}
            </button>
          </div>
        </div>
      </div>

      <div
        className={`truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[10px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
        }`}
      >
        {staleFeed
          ? 'STALE WATCHDOG · SUBSYSTEM TELEMETRY DELAYED'
          : 'SIGNAL K · SHUNT + MPPT + 65L COLD + RO TELEMETRY · LISTEN-ONLY'}
      </div>
    </div>
  );
}
