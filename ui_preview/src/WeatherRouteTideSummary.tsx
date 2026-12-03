import React from 'react';
import type {
  FeedOrigin,
  RoutePlanState,
  SailingPerfState,
  TidalStreamState,
} from './types/marineNav';

export interface WeatherRouteTideSummaryProps {
  tide?: TidalStreamState | null;
  sailing?: SailingPerfState | null;
  route?: RoutePlanState | null;
  onOpenRouteAndTide?: () => void;
  className?: string;
}

function formatOriginLabel(origin?: FeedOrigin): string {
  if (!origin) return 'SIM';
  return origin.toUpperCase();
}

function getOriginBadgeClass(origin?: FeedOrigin): string {
  switch (origin) {
    case 'live':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    case 'cached':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
    case 'sim':
    default:
      return 'border-sky-500/40 bg-sky-500/10 text-sky-300';
  }
}

function getWotClass(wot?: TidalStreamState['windOverTide']): string {
  switch (wot) {
    case 'OPPOSED_ROUGH':
      return 'text-rose-400';
    case 'FAVOURABLE':
      return 'text-emerald-400';
    case 'NEUTRAL':
    default:
      return 'text-slate-300';
  }
}

export const WeatherRouteTideSummary: React.FC<WeatherRouteTideSummaryProps> = ({
  tide,
  sailing,
  route,
  onOpenRouteAndTide,
  className = '',
}) => {
  const activeLeg =
    route && Array.isArray(route.legs) && route.legs.length > 0
      ? route.legs[route.activeLegIndex] ?? route.legs[0]
      : null;

  const tideRateText =
    typeof tide?.rateKn === 'number' && Number.isFinite(tide.rateKn)
      ? `${tide.rateKn.toFixed(1)} kn`
      : '--';

  const tideSetText =
    typeof tide?.setDeg === 'number' && Number.isFinite(tide.setDeg)
      ? ` ${Math.round(tide.setDeg)}°T`
      : '';

  const tidePhaseText = tide?.phase ?? 'SLACK';
  const wotText = tide?.windOverTide ? tide.windOverTide.replace('_', ' ') : 'NEUTRAL';

  const shiftTrendText = sailing?.windShiftTrend ?? 'STEADY';
  const shiftDelta =
    typeof sailing?.windShiftDeltaDeg === 'number' && Number.isFinite(sailing.windShiftDeltaDeg)
      ? sailing.windShiftDeltaDeg
      : 0;
  const shiftDeltaText = shiftDelta >= 0 ? `+${shiftDelta}°` : `${shiftDelta}°`;

  const vmgText =
    typeof sailing?.vmgKn === 'number' && Number.isFinite(sailing.vmgKn)
      ? `${sailing.vmgKn.toFixed(1)} kn`
      : '--';

  const legNameText = activeLeg?.name ?? 'No Active Leg';
  const legDistText =
    typeof activeLeg?.distanceNm === 'number' && Number.isFinite(activeLeg.distanceNm)
      ? ` (${activeLeg.distanceNm.toFixed(1)} nm)`
      : '';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {/* Tidal Stream Summary */}
        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
          <span>
            TIDE: {tideRateText} {tidePhaseText}
            {tideSetText}
          </span>
          <span className={`font-semibold ${getWotClass(tide?.windOverTide)}`}>
            [{wotText}]
          </span>
          <span
            className={`rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getOriginBadgeClass(
              tide?.origin
            )}`}
          >
            {formatOriginLabel(tide?.origin)}
          </span>
        </span>

        <span className="hidden text-slate-600 sm:inline">|</span>

        {/* Wind Shift & VMG Summary */}
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <span>
            SHIFT: <strong>{shiftTrendText}</strong> ({shiftDeltaText}) · VMG{' '}
            <strong className="tabular-nums">{vmgText}</strong>
          </span>
          <span
            className={`rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getOriginBadgeClass(
              sailing?.origin
            )}`}
          >
            {formatOriginLabel(sailing?.origin)}
          </span>
        </span>

        <span className="hidden text-slate-600 sm:inline">|</span>

        {/* Active Route Leg Summary */}
        <span className="inline-flex items-center gap-1.5 text-emerald-300">
          <span>
            LEG: <strong>{legNameText}</strong>
            <span className="tabular-nums">{legDistText}</span>
          </span>
          <span
            className={`rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getOriginBadgeClass(
              route?.origin
            )}`}
          >
            {formatOriginLabel(route?.origin)}
          </span>
        </span>
      </div>

      {onOpenRouteAndTide && (
        <button
          type="button"
          onClick={onOpenRouteAndTide}
          className="shrink-0 rounded border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
        >
          Open Route &amp; Tide →
        </button>
      )}
    </div>
  );
};

export default WeatherRouteTideSummary;
