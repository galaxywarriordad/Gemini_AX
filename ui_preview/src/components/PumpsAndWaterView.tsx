import { useMemo, useState } from 'react';
import type { TelemetryState } from '@/types/marineUi';

const USABLE_BANK_WH_80_DOD = 2867;
const FREEZER_ECO_W = 45;
const COOLBOX_W = 0;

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
  const [subTab, setSubTab] = useState<'ro' | 'bilge'>('ro');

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
  const hdg = safeNum(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg, 252);
  const windAngleDeg = safeNum(
    telemetry?.hydroWeather?.windAngleDeg ?? telemetry?.windAngleDeg,
    -35
  );
  const baroHpa = safeNum(telemetry?.hydroWeather?.baroHpa ?? telemetry?.baroHpa, 1016);
  const hist3h = Array.isArray(telemetry?.hydroWeather?.baroHistory3h)
    ? telemetry.hydroWeather.baroHistory3h
    : Array.isArray(telemetry?.baroHistory3h)
    ? telemetry.baroHistory3h
    : [baroHpa, baroHpa];
  const baroDelta3h = +(baroHpa - safeNum(hist3h[0], baroHpa)).toFixed(1);

  const remainingWh = Math.round((batteryPct / 100) * USABLE_BANK_WH_80_DOD);
  const estDailySolarWh = Math.round(280 * (2.6 + (Math.min(solarW, 300) / 300) * 0.75));
  const roDrawW = roPct > 0 ? Math.round((roPct / 100) * 245) : 0;
  const estDailyLoadWh = Math.round(675 + (roPct > 0 ? 180 : 0));
  const netDailyWh = estDailySolarWh - estDailyLoadWh;
  const runwayText =
    netDailyWh >= 0
      ? `+${netDailyWh} Wh/d SURPLUS`
      : `${Math.max(0.5, (remainingWh / Math.abs(netDailyWh)) * 24).toFixed(1)} h RUNWAY`;

  const freezerInhibitRo = roPct > 0;
  const socCirc = 2 * Math.PI * 96;
  const socOffset = socCirc * (1 - Math.max(0, Math.min(100, batteryPct)) / 100);
  const windBearing = normalize360(hdg + windAngleDeg);
  const baroNeedlePt = polarToSvg(
    120,
    120,
    62,
    310 + Math.max(-35, Math.min(35, baroDelta3h * 12))
  );
  const windNeedlePt = polarToSvg(120, 120, 62, windBearing);

  const runwayMetrics = useMemo(
    () => [
      { label: 'HOUSE BANK', value: `${Math.round(batteryPct)}% · ${remainingWh}Wh` },
      { label: 'SOLAR / 65L', value: `${Math.round(solarW)}W · ${freezerTempC.toFixed(1)}°C` },
      { label: 'RO INHIBIT', value: freezerInhibitRo ? 'ACTIVE' : 'ARMED' },
      { label: 'BILGE / RO', value: `${bilgeDry ? 'DRY' : 'WET'} · ${roDrawW}W` },
    ],
    [batteryPct, remainingWh, solarW, freezerTempC, freezerInhibitRo, bilgeDry, roDrawW]
  );

  return (
    <div className="flex h-full min-h-0 flex-col justify-between overflow-y-auto bg-[#090A0D] p-2.5 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#F8FAFC]">
            WATER/PUMPS · RUNWAY, RO, COLD-CHAIN &amp; BILGE
          </span>
          <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#22C55E]">
            {runwayText}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={subTab === 'ro'}
            onClick={() => setSubTab('ro')}
            className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
              subTab === 'ro'
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Cold &amp; RO Surplus
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'bilge'}
            onClick={() => setSubTab('bilge')}
            className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
              subTab === 'bilge'
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Bilge &amp; Pump Cycles
          </button>
        </div>
      </div>

      {/* Runway & House-Bank Polar Dial */}
      <div className="my-1.5 grid shrink-0 grid-cols-1 gap-2 rounded-xl border border-[#22C55E]/35 bg-[#0D0E12] p-2 sm:grid-cols-[165px_1fr]">
        <div className="flex items-center justify-center rounded-lg border border-white/10 bg-[#060910] p-1">
          <svg viewBox="0 0 240 240" className="h-[148px] w-[148px] overflow-visible">
            <circle cx="120" cy="120" r="96" fill="none" stroke="#1e293b" strokeWidth="1.4" />
            <circle
              cx="120"
              cy="120"
              r="96"
              fill="none"
              stroke={batteryPct < 35 ? '#EF4444' : netDailyWh < 0 ? '#F59E0B' : '#22C55E'}
              strokeWidth="2.4"
              strokeDasharray={socCirc}
              strokeDashoffset={socOffset.toFixed(1)}
              strokeLinecap="round"
              transform="rotate(-90 120 120)"
            />
            <circle cx="120" cy="120" r="68" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="3 4" />
            <line x1="120" y1="120" x2={baroNeedlePt.x.toFixed(1)} y2={baroNeedlePt.y.toFixed(1)} stroke="#38BDF8" strokeWidth="1.5" />
            <line x1="120" y1="120" x2={windNeedlePt.x.toFixed(1)} y2={windNeedlePt.y.toFixed(1)} stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="4 2" />
            <text x="120" y="106" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontWeight="700">
              2,867Wh @80%
            </text>
            <text x="120" y="121" textAnchor="middle" fill="#22C55E" fontSize="10.5" fontWeight="700">
              {runwayText}
            </text>
            <text x="120" y="135" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="700">
              {Math.round(batteryPct)}% · {remainingWh}Wh
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
          {runwayMetrics.map((m) => (
            <div key={m.label} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#060910] p-2">
              <span className="text-[9px] text-[#94A3B8]">{m.label}</span>
              <span className="truncate font-bold text-[#F8FAFC]">{m.value}</span>
            </div>
          ))}
          <div className="col-span-2 flex items-center justify-between rounded-lg border border-[#38BDF8]/30 bg-[#0B1926] px-2 py-1 text-[9.5px]">
            <span className="text-[#38BDF8]">
              Solar ~{estDailySolarWh}Wh/d vs Load ~{estDailyLoadWh}Wh/d
            </span>
            <button
              type="button"
              onClick={() => onNotify(`Runway: ${runwayText} · Bank ${remainingWh}Wh @ ${Math.round(batteryPct)}%`)}
              className="cursor-pointer font-bold text-[#22C55E] underline"
            >
              Inspect
            </button>
          </div>
        </div>
      </div>

      {subTab === 'ro' ? (
        <div className="grid shrink-0 grid-cols-1 gap-2 font-mono text-[10px] sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">COLD-CHAIN</div>
            <div className="mt-0.5 font-bold text-[#F8FAFC]">
              65L Freezer {freezerTempC.toFixed(1)}°C ({FREEZER_ECO_W}W Eco) + {COOLBOX_W}W Coolbox
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">RO WATERMAKER</div>
            <div className="mt-0.5 font-bold text-[#38BDF8]">
              {roPct > 0 ? `ACTIVE (${roPct}% · ${roDrawW}W)` : 'STANDBY (0W) · 0W Foot-Pump Chubby 1'}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">FREEZER INHIBIT DURING RO</div>
            <div className={`mt-0.5 font-bold ${freezerInhibitRo ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>
              {freezerInhibitRo ? 'ENGAGED — COMPRESSOR HELD OFF' : 'ARMED — STANDBY'}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid shrink-0 grid-cols-1 gap-2 font-mono text-[10px] sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">BILGE STATE</div>
            <div className={`mt-0.5 font-bold ${bilgeDry ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
              {bilgeDry ? 'DRY · AUTO WATCH ACTIVE' : 'WET · ACTIVE PUMP CYCLE'}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">RO / TRANSFER CYCLES</div>
            <div className="mt-0.5 font-bold text-[#F8FAFC]">
              Chubby 1 (30L) → RO → Chubby 2 (30L)
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0E12] p-2">
            <div className="text-[9px] text-[#94A3B8]">LISTEN-ONLY GUARDRAIL</div>
            <div className="mt-0.5 font-bold text-[#38BDF8]">Telemetry read-only · No remote relay override</div>
          </div>
        </div>
      )}

      <div
        className={`mt-1.5 shrink-0 truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[10px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
        }`}
      >
        {telemetryStatus} · Listen-Only Telemetry
      </div>
    </div>
  );
}
