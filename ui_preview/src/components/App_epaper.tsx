import { useState } from 'react';
import { Icon } from '@/components/Icons';
import type { TelemetryState } from '@/types/marineUi';

export function ApplianceHealthStrip({
  telemetry,
  docked,
  starlinkActive = false,
  compact = false,
}: {
  telemetry: TelemetryState;
  docked: boolean;
  starlinkActive?: boolean;
  compact?: boolean;
}) {
  const wifiBlocked = !docked;
  const starlinkLabel = starlinkActive ? 'Starlink · Active' : 'Starlink 0 W · On-Demand';
  const commitLabel = docked ? 'NVMe/USB WAL Sync' : 'tmpfs · RO Charts';

  return (
    <div
      aria-label="BoatOS and BBN appliance health strip"
      className={`flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 font-mono text-[9px] font-bold tabular-nums ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
          ro CHARTS
        </span>
        <span className="rounded border border-[#38BDF8]/40 bg-[#070B10] px-1.5 py-0.5 text-[#38BDF8]">
          {commitLabel}
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 ${
            wifiBlocked
              ? 'border-[#F59E0B]/50 bg-[#261B0A] text-[#F59E0B]'
              : 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
          }`}
        >
          {wifiBlocked ? 'Wi-Fi rfkill OFF' : 'Wi-Fi Dock Ready'}
        </span>
      </div>

      <span
        className={`rounded border px-1.5 py-0.5 ${
          starlinkActive
            ? 'border-[#38BDF8] bg-[#0B1926] text-[#F8FAFC]'
            : 'border-white/15 bg-[#070B10] text-[#94A3B8]'
        }`}
      >
        {starlinkLabel}
      </span>
    </div>
  );
}

export function ExteriorEpaperSection({
  cardSurface,
  buttonClass,
  refresh,
  telemetry,
  docked,
  onRefresh,
  onNotify,
}: {
  cardSurface: string;
  buttonClass: string;
  refresh: string;
  telemetry: TelemetryState;
  docked: boolean;
  onRefresh: () => void;
  onNotify: (message: string) => void;
}) {
  const [epaperMode, setEpaperMode] = useState<'passage' | 'anchor'>('passage');
  const [epaperOneBit, setEpaperOneBit] = useState(true);
  const [starlinkOnDemand, setStarlinkOnDemand] = useState(false);

  const tp = telemetry?.trafficPower;
  const batteryV = Number(tp?.batteryV ?? telemetry?.batteryV ?? 13.3);
  const batteryPct = Number(tp?.batteryPct ?? telemetry?.batteryPct ?? 84);
  const netCurrentA = Number(tp?.netCurrentA ?? telemetry?.netCurrentA ?? 6.8);
  const chargeSource = tp?.chargeSource ?? telemetry?.chargeSource ?? 'solar';
  const freezerTempC = Number(tp?.freezerTempC ?? telemetry?.freezerTempC ?? -18.0);
  const tankPct = Number(tp?.tankPct ?? telemetry?.tankPct ?? 78);
  const bilgeDry = tp?.bilgeDry ?? telemetry?.bilgeDry ?? true;

  const hdg3 = String(Math.round(telemetry?.hdgDeg ?? 251)).padStart(3, '0');
  const cog3 = String(Math.round(telemetry?.cogDeg ?? 243)).padStart(3, '0');
  const sogStr = Number(telemetry?.sogKn ?? 5.6).toFixed(1);
  const windStr = Number(telemetry?.windKn ?? 16.7).toFixed(1);
  const depthStr = Number(telemetry?.depthM ?? 12.9).toFixed(1);
  const netStr = `${netCurrentA >= 0 ? '+' : ''}${netCurrentA.toFixed(1)}A`;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-[#F8FAFC]">Exterior e-paper repeater</h2>
          <span className="rounded-full border border-[#F59E0B]/50 bg-[#0D0E12] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
            792 × 272 · 1-bit high contrast
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={epaperOneBit}
            className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
              epaperOneBit
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
            onClick={() => setEpaperOneBit(!epaperOneBit)}
          >
            1-Bit {epaperOneBit ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            aria-pressed={epaperMode === 'anchor'}
            className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
              epaperMode === 'anchor'
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
            onClick={() => setEpaperMode(epaperMode === 'passage' ? 'anchor' : 'passage')}
          >
            {epaperMode === 'passage' ? 'Passage layout' : 'Anchor layout'}
          </button>
          <button
            type="button"
            aria-pressed={starlinkOnDemand}
            className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
              starlinkOnDemand
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                : 'border-white/20 bg-[#090A0D] text-[#94A3B8]'
            }`}
            onClick={() => {
              const next = !starlinkOnDemand;
              setStarlinkOnDemand(next);
              onNotify(
                next
                  ? 'Starlink On-Demand energized (57V step-up rail).'
                  : 'Starlink powered down (0 W stand-by).'
              );
            }}
          >
            {starlinkOnDemand ? 'Starlink ON' : 'Starlink 0W'}
          </button>
          <button
            type="button"
            className={`${buttonClass} flex items-center gap-1.5 border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
            onClick={onRefresh}
          >
            <Icon name="refresh" className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className={`space-y-2.5 rounded-2xl border p-4 ${cardSurface}`}>
        <ApplianceHealthStrip
          telemetry={telemetry}
          docked={docked}
          starlinkActive={starlinkOnDemand}
          compact
        />

        <div
          style={epaperOneBit ? { filter: 'url(#epaper-1bit)' } : undefined}
          className="overflow-hidden rounded-xl border-2 border-[#F8FAFC] bg-[#F8FAFC] p-3 text-[#090A0D] sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#090A0D] pb-2 text-xs font-extrabold tracking-wider">
            <span>
              {epaperMode === 'passage'
                ? 'COCKPIT REPEATER · PASSAGE'
                : 'COCKPIT REPEATER · ANCHOR WATCH'}
            </span>
            <span>
              {chargeSource.toUpperCase()} {netStr} · {batteryV.toFixed(1)}V ({Math.round(batteryPct)}%)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-4">
            <div className="border-r-0 border-[#090A0D]/30 pr-2 sm:border-r">
              <div className="text-[10px] font-extrabold tracking-widest">
                {epaperMode === 'passage' ? 'COG' : 'ANCHOR BRG'}
              </div>
              <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                {cog3}°
              </div>
            </div>
            <div className="border-r-0 border-[#090A0D]/30 pr-2 sm:border-r">
              <div className="text-[10px] font-extrabold tracking-widest">
                {epaperMode === 'passage' ? 'SOG' : 'DRAG / HDG'}
              </div>
              <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                {epaperMode === 'passage' ? `${sogStr}kn` : `${hdg3}°`}
              </div>
            </div>
            <div className="border-r-0 border-[#090A0D]/30 pr-2 sm:border-r">
              <div className="text-[10px] font-extrabold tracking-widest">DEPTH / COLD</div>
              <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                {depthStr}m
              </div>
              <div className="text-[10px] font-bold">65L {freezerTempC.toFixed(0)}°C</div>
            </div>
            <div>
              <div className="text-[10px] font-extrabold tracking-widest">WIND / H2O</div>
              <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                {windStr}k
              </div>
              <div className="text-[10px] font-bold">
                TANK {Math.round(tankPct)}% · BILGE {bilgeDry ? 'DRY' : 'WET'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#090A0D] pt-2 text-[11px] font-extrabold">
            <span>
              {epaperMode === 'passage'
                ? `HDG ${hdg3}° · CPA 0.6nm · BILGE ${bilgeDry ? 'DRY' : 'ALERT'} · NO_AUTOPILOT_WRITE`
                : `SECTOR CLEAR · TANK ${Math.round(tankPct)}% · BILGE ${bilgeDry ? 'DRY' : 'ALERT'}`}
            </span>
            <span>UPD {refresh}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#38BDF8]">
          <span>
            {epaperOneBit
              ? 'True 1-bit discrete threshold active · sunlight-readable e-paper'
              : 'High-contrast preview mode active'}
          </span>
          <span className="text-[#F59E0B]">
            Updates on event or every 60s · Backup Aid · Listen-Only
          </span>
        </div>
      </div>
    </section>
  );
}
