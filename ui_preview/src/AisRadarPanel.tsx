import React, { useState } from 'react';

export interface AisTarget {
  id: string;
  name: string;
  rangeNm: number;
  bearingDeg: number;
  cpaNm: number;
  sogKn?: number;
  vesselType?: string;
}

export interface AisRadarPanelProps {
  targets?: AisTarget[];
  cpaAlertNm?: number;
  selectedId?: string | null;
  onSelectTarget?: (id: string) => void;
  bottomStatusText?: string;
  onExpandBottom?: () => void;
  className?: string;
}

const DEFAULT_TARGETS: AisTarget[] = [
  { id: '1', name: 'SOLENT SPIRIT', rangeNm: 1.2, bearingDeg: 115, cpaNm: 0.6, sogKn: 5.1, vesselType: 'Sailing' },
  { id: '2', name: 'WIGHT SKY', rangeNm: 2.4, bearingDeg: 130, cpaNm: 0.8, sogKn: 12.6, vesselType: 'Vessel' },
  { id: '3', name: 'SEAFARER', rangeNm: 3.1, bearingDeg: 195, cpaNm: 1.4, sogKn: 6.2, vesselType: 'Sailing' },
  { id: '4', name: 'NORDIC BREEZE', rangeNm: 4.8, bearingDeg: 285, cpaNm: 2.1, sogKn: 10.4, vesselType: 'Cargo' },
  { id: '5', name: 'NEEDLES STAR', rangeNm: 6.2, bearingDeg: 242, cpaNm: 1.7, sogKn: 8.8, vesselType: 'Pilot' },
  { id: '6', name: 'COWES TRADER', rangeNm: 8.5, bearingDeg: 84, cpaNm: 3.3, sogKn: 14.2, vesselType: 'Cargo' },
];

export const AisRadarPanel: React.FC<AisRadarPanelProps> = ({
  targets = DEFAULT_TARGETS,
  cpaAlertNm = 1.0,
  selectedId,
  onSelectTarget,
  bottomStatusText = 'UDP NMEA · SIM TICK · NORMAL PASSAGE · Swipe L/R views · Games/desktop locked',
  onExpandBottom,
  className = '',
}) => {
  const [rangeScaleNm, setRangeScaleNm] = useState<5 | 10 | 15>(5);
  const visibleTargets = targets.slice(0, 6);
  const alertsCount = visibleTargets.filter((t) => t.cpaNm < cpaAlertNm).length;

  const toPolarPos = (rangeNm: number, bearingDeg: number) => {
    const clampedR = Math.min(rangeNm / rangeScaleNm, 1) * 82;
    const rad = ((bearingDeg - 90) * Math.PI) / 180;
    const xPct = 50 + clampedR * Math.cos(rad);
    const yPct = 50 + clampedR * Math.sin(rad);
    return { left: `${xPct}%`, top: `${yPct}%` };
  };

  return (
    <div className={`flex h-full min-h-[420px] flex-col gap-1.5 ${className}`}>
      {/* Top range & CPA alert bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1">
          {([5, 10, 15] as const).map((r) => {
            const active = rangeScaleNm === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRangeScaleNm(r)}
                className={`rounded border px-2 py-0.5 font-semibold tabular-nums transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900/90 text-slate-400 hover:text-slate-200'
                }`}
              >
                {r}nm
              </button>
            );
          })}
        </div>

        <span className="rounded border border-rose-500/40 bg-rose-950/50 px-2 py-0.5 font-semibold tabular-nums text-rose-300">
          {alertsCount} CPA &lt; {cpaAlertNm.toFixed(1)} NM
        </span>
      </div>

      {/* ~80% height Radar Scope */}
      <div className="relative flex-[4] min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-lg border border-slate-800/90 bg-[#050911] p-2">
        <div className="relative aspect-square h-full max-h-[260px] w-full max-w-[260px]">
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <circle cx="100" cy="100" r="82" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="100" cy="100" r="54" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="100" cy="100" r="27" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 3" />
            <line x1="100" y1="12" x2="100" y2="188" stroke="#1e293b" strokeWidth="0.8" />
            <line x1="12" y1="100" x2="188" y2="100" stroke="#1e293b" strokeWidth="0.8" />

            {/* Own-ship marker at center */}
            <polygon points="100,92 106,107 100,103 94,107" fill="#f59e0b" />
          </svg>

          {/* Range labels */}
          <span className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 text-[9px] font-semibold text-slate-400">
            N
          </span>
          <span className="pointer-events-none absolute left-1/2 top-[11%] -translate-x-1/2 text-[8px] tabular-nums text-slate-500">
            {rangeScaleNm.toFixed(1)} nm
          </span>
          <span className="pointer-events-none absolute left-1/2 top-[25%] -translate-x-1/2 text-[8px] tabular-nums text-slate-500">
            {((rangeScaleNm * 2) / 3).toFixed(1)} nm
          </span>

          {/* Target blips */}
          {visibleTargets.map((t, idx) => {
            const pos = toPolarPos(t.rangeNm, t.bearingDeg);
            const isAlert = t.cpaNm < cpaAlertNm;
            const isSelected = selectedId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTarget?.(t.id)}
                style={pos}
                title={`${t.name} · CPA ${t.cpaNm.toFixed(1)}nm · RNG ${t.rangeNm.toFixed(1)}nm`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-1 text-[9px] font-bold tabular-nums transition ${
                  isAlert ? 'text-rose-400' : 'text-emerald-400'
                } ${isSelected ? 'bg-slate-900/80 ring-1 ring-sky-300' : ''}`}
              >
                {idx + 1}
                {isAlert ? '!' : ''}
              </button>
            );
          })}
        </div>

        <div className="mt-1 flex w-full items-center justify-between px-1 text-[9px] text-slate-500">
          <span>! = CPA &lt; {cpaAlertNm.toFixed(1)} nm (RED) · CLEAR (GREEN)</span>
          <span className="tabular-nums">MAX {rangeScaleNm.toFixed(1)} NM</span>
        </div>
      </div>

      {/* ~20% height 2-Column Vessel Index (up to 6 vessels, compact text) */}
      <div className="flex-[1] min-h-[78px] rounded-lg border border-slate-800/80 bg-slate-950/85 px-2 py-1.5">
        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
          {visibleTargets.map((t, idx) => {
            const isAlert = t.cpaNm < cpaAlertNm;
            const isSelected = selectedId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTarget?.(t.id)}
                className={`flex items-center justify-between gap-1 rounded border px-1.5 py-0.5 text-[10px] leading-tight transition ${
                  isSelected
                    ? 'border-sky-500/60 bg-sky-500/15 text-white'
                    : isAlert
                    ? 'border-rose-900/60 bg-rose-950/25 text-rose-200 hover:bg-rose-950/40'
                    : 'border-slate-800/80 bg-slate-900/60 text-emerald-200 hover:bg-slate-800/70'
                }`}
              >
                <span className="min-w-0 truncate font-medium">
                  <span className="tabular-nums opacity-75">{idx + 1}</span> · {t.name}
                </span>
                <span
                  className={`shrink-0 rounded px-1 text-[9px] font-semibold tabular-nums ${
                    isAlert
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {isAlert ? `CPA ${t.cpaNm.toFixed(1)}` : `CLEAR ${t.rangeNm.toFixed(1)}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Single-line bottom status strip for maximum map/radar space */}
      <div className="flex h-4 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap px-0.5 text-[10px] leading-none text-emerald-400/90">
        <span className="truncate">{bottomStatusText}</span>
        {onExpandBottom && (
          <button
            type="button"
            onClick={onExpandBottom}
            aria-label="Expand panel"
            className="shrink-0 text-slate-400 transition hover:text-slate-200"
          >
            ⤢
          </button>
        )}
      </div>
    </div>
  );
};

export default AisRadarPanel;
