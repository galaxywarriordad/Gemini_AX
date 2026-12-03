import React from 'react';
import type {
  FeedOrigin,
  RoutePlanState,
  SailingPerfState,
  TidalStreamState,
} from './types/marineNav';

export interface RouteAndTideViewProps {
  tide: TidalStreamState;
  sailing: SailingPerfState;
  route: RoutePlanState;
  onSelectLeg?: (index: number) => void;
  onAdvanceLeg?: () => void;
}

function OriginPill({ origin }: { origin: FeedOrigin }) {
  const cls =
    origin === 'live'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
      : origin === 'cached'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
      : 'border-sky-500/40 bg-sky-500/10 text-sky-300';

  return (
    <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${cls}`}>
      {origin}
    </span>
  );
}

export const RouteAndTideView: React.FC<RouteAndTideViewProps> = ({
  tide,
  sailing,
  route,
  onSelectLeg,
  onAdvanceLeg,
}) => {
  const activeLeg = route.legs[route.activeLegIndex] ?? route.legs[0] ?? null;
  const totalDistNm = route.legs
    .slice(route.activeLegIndex)
    .reduce((sum, leg) => sum + (typeof leg.distanceNm === 'number' ? leg.distanceNm : 0), 0);

  const wotBadge =
    tide.windOverTide === 'OPPOSED_ROUGH'
      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
      : tide.windOverTide === 'FAVOURABLE'
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
      : 'border-slate-700 bg-slate-900 text-slate-300';

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-4 py-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
            Dedicated Route &amp; Tide Workspace
          </div>
          <div className="text-sm font-semibold text-white">
            {route.routeName} · Active Leg {Math.min(route.activeLegIndex + 1, route.legs.length)} of{' '}
            {route.legs.length}
            {totalDistNm > 0 ? ` · ${totalDistNm.toFixed(1)} nm remaining` : ''}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded border px-2 py-1 text-[11px] font-semibold ${wotBadge}`}>
            WOT: {tide.windOverTide.replace('_', ' ')}
          </span>
          {onAdvanceLeg && route.legs.length > 1 && (
            <button
              type="button"
              onClick={onAdvanceLeg}
              className="rounded border border-sky-500/50 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              Next Leg →
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Tide + Sailing Performance / Laylines */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Tidal Stream Card */}
        <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Tidal Stream &amp; Set
            </h3>
            <OriginPill origin={tide.origin} />
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-800/80 pb-3">
            <div>
              <div className="text-xs text-slate-400">{tide.stationOrGate}</div>
              <div className="mt-0.5 text-sm font-semibold text-sky-300">
                {tide.phase} {typeof tide.setDeg === 'number' ? `· Set ${Math.round(tide.setDeg)}°T` : ''}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold tabular-nums text-white">
                {typeof tide.rateKn === 'number' ? `${tide.rateKn.toFixed(1)} kn` : '--'}
              </div>
              <div className="text-[11px] text-slate-400">{tide.nextTurnLabel}</div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Wind-Over-Tide</div>
              <div className="mt-0.5 font-semibold text-white">
                {tide.windOverTide.replace('_', ' ')}
              </div>
            </div>
            <div className="rounded bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Updated</div>
              <div className="mt-0.5 tabular-nums text-slate-300">{tide.updatedAt}</div>
            </div>
          </div>
        </section>

        {/* Laylines, VMG & Wind Shift Card */}
        <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Laylines · VMG · Wind Shift
            </h3>
            <OriginPill origin={sailing.origin} />
          </div>

          <div className="grid grid-cols-3 gap-2.5 border-b border-slate-800/80 pb-3">
            <div className="rounded bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">VMG</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums text-white">
                {typeof sailing.vmgKn === 'number' ? `${sailing.vmgKn.toFixed(1)} kn` : '--'}
              </div>
              <div className="text-[10px] tabular-nums text-slate-400">
                Tgt: {typeof sailing.targetVmgKn === 'number' ? `${sailing.targetVmgKn.toFixed(1)} kn` : '--'}
              </div>
            </div>

            <div className="rounded bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Wind Shift</div>
              <div className="mt-0.5 text-sm font-bold text-amber-300">
                {sailing.windShiftTrend}
              </div>
              <div className="text-[11px] tabular-nums text-slate-300">
                {sailing.windShiftDeltaDeg >= 0 ? `+${sailing.windShiftDeltaDeg}°` : `${sailing.windShiftDeltaDeg}°`}
              </div>
            </div>

            <div className="rounded bg-slate-900/70 p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Next Tack</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-300">
                {sailing.nextTackSide}
              </div>
              <div className="text-[11px] tabular-nums text-slate-400">
                Lay: {typeof sailing.distToLaylineNm === 'number' ? `${sailing.distToLaylineNm.toFixed(2)} nm` : 'N/A'}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-300 tabular-nums">
            <span>
              TWS: <strong>{typeof sailing.twsKn === 'number' ? `${sailing.twsKn.toFixed(1)} kn` : '--'}</strong>
            </span>
            <span>
              TWA:{' '}
              <strong>
                {typeof sailing.twaDeg === 'number'
                  ? `${Math.abs(Math.round(sailing.twaDeg))}° ${sailing.twaDeg < 0 ? 'Port' : 'Stbd'}`
                  : '--'}
              </strong>
            </span>
          </div>
        </section>
      </div>

      {/* Waypoint & Route Leg Table */}
      <section className="rounded-lg border border-slate-800 bg-slate-950/80 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Route Legs &amp; Waypoints
            </h3>
            <OriginPill origin={route.origin} />
          </div>
          <div className="flex items-center gap-4 text-xs tabular-nums text-slate-300">
            <span>
              XTE:{' '}
              <strong>
                {typeof route.xteNm === 'number'
                  ? `${route.xteNm >= 0 ? '+' : ''}${route.xteNm.toFixed(2)} nm`
                  : '0.00 nm'}
              </strong>
            </span>
            <span>
              WP VMG: <strong>{typeof route.vmgToWpKn === 'number' ? `${route.vmgToWpKn.toFixed(1)} kn` : '--'}</strong>
            </span>
          </div>
        </div>

        {activeLeg && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs">
            <div>
              <span className="font-semibold text-sky-300">ACTIVE LEG:</span>{' '}
              <span className="font-semibold text-white">{activeLeg.name}</span>
              <span className="ml-2 text-slate-400">
                ({activeLeg.lat.toFixed(3)}°, {activeLeg.lon.toFixed(3)}°)
              </span>
            </div>
            <div className="tabular-nums text-slate-200">
              {typeof activeLeg.bearingDeg === 'number' ? `${Math.round(activeLeg.bearingDeg)}°T` : '--'}
              {typeof activeLeg.distanceNm === 'number' ? ` · ${activeLeg.distanceNm.toFixed(1)} nm` : ''}
              {activeLeg.etaText ? ` · ETA ${activeLeg.etaText}` : ''}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Waypoint</th>
                <th className="py-2 pr-3">Bearing</th>
                <th className="py-2 pr-3">Dist</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {route.legs.map((leg, idx) => {
                const isActive = idx === route.activeLegIndex;
                return (
                  <tr
                    key={leg.id}
                    className={isActive ? 'bg-sky-500/10 text-white' : 'text-slate-300'}
                  >
                    <td className="py-2 pr-3 tabular-nums text-slate-400">{idx + 1}</td>
                    <td className="py-2 pr-3 font-medium">{leg.name}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {typeof leg.bearingDeg === 'number' ? `${Math.round(leg.bearingDeg)}°T` : '--'}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {typeof leg.distanceNm === 'number' ? `${leg.distanceNm.toFixed(1)} nm` : '--'}
                    </td>
                    <td className="py-2 pr-3 text-[11px] font-semibold">
                      {isActive ? 'ACTIVE' : leg.status}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectLeg?.(idx)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-500/50"
                      >
                        {isActive ? 'Selected' : 'Set Active'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default RouteAndTideView;
