import React from 'react';
import type {
  RoutePlanState,
  SailingPerfState,
  TidalStreamState,
} from '../types/marineNav';

interface Props {
  tide: TidalStreamState;
  sailing: SailingPerfState;
  route: RoutePlanState;
  onSelectLeg?: (index: number) => void;
}

function OriginBadge({ origin }: { origin: 'live' | 'sim' | 'cached' }) {
  const styles =
    origin === 'live'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
      : origin === 'cached'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
      : 'border-sky-500/40 bg-sky-500/10 text-sky-300';

  return (
    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${styles}`}>
      {origin}
    </span>
  );
}

export const SailingNavPanels: React.FC<Props> = ({
  tide,
  sailing,
  route,
  onSelectLeg,
}) => {
  const activeLeg = route.legs[route.activeLegIndex] ?? route.legs[0] ?? null;

  const wotColor =
    tide.windOverTide === 'OPPOSED_ROUGH'
      ? 'text-rose-400'
      : tide.windOverTide === 'FAVOURABLE'
      ? 'text-emerald-400'
      : 'text-slate-300';

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* 1. Tidal Streams */}
      <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Tidal Stream
          </h3>
          <OriginBadge origin={tide.origin} />
        </div>
        <div className="text-xs text-slate-400">{tide.stationOrGate}</div>
        <div className="mt-1.5 flex items-baseline justify-between">
          <span className="text-xl font-bold tabular-nums text-white">
            {typeof tide.rateKn === 'number' ? `${tide.rateKn.toFixed(1)} kn` : '--'}
          </span>
          <span className="text-xs font-medium text-sky-300">
            {tide.phase} {typeof tide.setDeg === 'number' ? `· ${Math.round(tide.setDeg)}°T` : ''}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">{tide.nextTurnLabel}</span>
          <span className={`font-semibold ${wotColor}`}>
            WOT: {tide.windOverTide.replace('_', ' ')}
          </span>
        </div>
      </section>

      {/* 2. Laylines, VMG & Wind-Shift Cues */}
      <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Laylines · VMG · Shift
          </h3>
          <OriginBadge origin={sailing.origin} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <div className="text-[10px] uppercase text-slate-400">VMG</div>
            <div className="text-base font-bold tabular-nums text-white">
              {typeof sailing.vmgKn === 'number' ? `${sailing.vmgKn.toFixed(1)} kn` : '--'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400">Wind Shift</div>
            <div className="text-sm font-semibold text-amber-300">
              {sailing.windShiftTrend}{' '}
              <span className="tabular-nums">
                ({sailing.windShiftDeltaDeg >= 0 ? `+${sailing.windShiftDeltaDeg}` : sailing.windShiftDeltaDeg}°)
              </span>
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
          <span>
            Tack: <strong className="text-white">{sailing.nextTackSide}</strong>
          </span>
          <span className="tabular-nums text-slate-400">
            Layline:{' '}
            {typeof sailing.distToLaylineNm === 'number'
              ? `${sailing.distToLaylineNm.toFixed(2)} nm`
              : 'N/A'}
          </span>
        </div>
      </section>

      {/* 3. Waypoint & Route Leg Management */}
      <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Route Legs · {route.routeName}
          </h3>
          <OriginBadge origin={route.origin} />
        </div>
        {activeLeg ? (
          <div className="mb-2 flex items-center justify-between rounded bg-slate-900/90 px-2 py-1 text-xs">
            <span className="font-semibold text-emerald-300">
              Leg {route.activeLegIndex + 1}/{route.legs.length}: {activeLeg.name}
            </span>
            <span className="tabular-nums text-slate-300">
              {typeof activeLeg.distanceNm === 'number' ? `${activeLeg.distanceNm.toFixed(1)} nm` : ''}
            </span>
          </div>
        ) : (
          <div className="mb-2 text-xs text-slate-400">No active leg</div>
        )}
        <div className="max-h-24 space-y-1 overflow-y-auto pr-1">
          {route.legs.map((leg, idx) => {
            const isActive = idx === route.activeLegIndex;
            return (
              <button
                key={leg.id}
                type="button"
                onClick={() => onSelectLeg?.(idx)}
                className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-[11px] transition ${
                  isActive
                    ? 'border border-sky-500/50 bg-sky-500/15 text-white'
                    : 'bg-slate-900/50 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                <span className="truncate">
                  {idx + 1}. {leg.name}
                </span>
                <span className="ml-2 shrink-0 tabular-nums text-slate-400">
                  {typeof leg.bearingDeg === 'number' ? `${Math.round(leg.bearingDeg)}°` : '--'}
                  {typeof leg.distanceNm === 'number' ? ` · ${leg.distanceNm.toFixed(1)}nm` : ''}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
          <span>
            XTE: {typeof route.xteNm === 'number' ? `${route.xteNm >= 0 ? '+' : ''}${route.xteNm.toFixed(2)} nm` : '0.00 nm'}
          </span>
          <span>
            WP VMG: {typeof route.vmgToWpKn === 'number' ? `${route.vmgToWpKn.toFixed(1)} kn` : '--'}
          </span>
        </div>
      </section>
    </div>
  );
};
