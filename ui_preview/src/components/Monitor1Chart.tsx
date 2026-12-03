import { useState, type PointerEvent } from 'react';
import {
  monitor1SatelliteImages,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

const OPEN_SEA_MAP_EMBED_URL =
  'https://map.openseamap.org/?zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';

export function Chart({
  night,
  telemetryStatus,
  staleFeed,
  navProfile,
  telemetry,
}: {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}) {
  const [viewKind, setViewKind] = useState<'chart' | 'satellite'>('chart');
  const [satIndex, setSatIndex] = useState(0);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [nightBoost, setNightBoost] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const safetyDepth = (
    (Number(navProfile?.draftM) || 2.0) + (Number(navProfile?.bufferM) || 0.8)
  ).toFixed(1);
  const activeSat = monitor1SatelliteImages[satIndex] ?? monitor1SatelliteImages[0];
  const hdg3 = String(Math.round(Number(telemetry?.hdgDeg) || 0)).padStart(3, '0');
  const cog3 = String(Math.round(Number(telemetry?.cogDeg) || 0)).padStart(3, '0');

  const rotateSat = (direction: -1 | 1) => {
    setSatIndex(
      (prev) => (prev + direction + monitor1SatelliteImages.length) % monitor1SatelliteImages.length
    );
  };

  const openOrCycleWms = (direction: -1 | 1 = 1) => {
    if (viewKind !== 'satellite') {
      setViewKind('satellite');
      setSatIndex(0);
    } else {
      rotateSat(direction);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setDragStart(null);

    if (dy <= -45 && Math.abs(dy) > Math.abs(dx)) {
      openOrCycleWms(1);
      return;
    }

    if (viewKind === 'satellite' && Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
      rotateSat(dx < 0 ? 1 : -1);
    }
  };

  const chartFilterClass = night
    ? nightBoost
      ? 'invert hue-rotate-180 contrast-125 brightness-80 saturate-75'
      : 'brightness-75 contrast-115'
    : 'brightness-95 contrast-105';

  const satFilterClass = night
    ? nightBoost
      ? 'brightness-75 contrast-125 sepia hue-rotate-[-15deg] saturate-125'
      : 'brightness-85 contrast-115'
    : 'brightness-95 contrast-110';

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="flex h-full flex-col bg-[#060A0F] text-[#F59E0B] tabular-nums"
    >
      <div className="flex h-6 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-b border-[#38BDF8]/30 bg-[#090D14] px-2 font-mono text-[8px]">
        <span className="truncate font-bold text-[#38BDF8]">
          {viewKind === 'satellite'
            ? `WMS ${satIndex + 1}/${monitor1SatelliteImages.length} · ${activeSat.label}`
            : `OPENSEAMAP · ${(navProfile?.orientation ?? 'North-Up').toUpperCase()} · SAFE ${safetyDepth}M · HDG ${hdg3}° · COG ${cog3}°`}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={viewKind === 'satellite'}
            className={`cursor-pointer rounded border px-1.5 py-0.5 text-[7px] font-bold leading-none ${
              viewKind === 'satellite'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
            }`}
            onClick={() => openOrCycleWms(1)}
          >
            {viewKind === 'satellite' ? 'WMS Next' : 'WMS / Sat'}
          </button>

          {viewKind === 'satellite' && (
            <>
              <button
                type="button"
                aria-label="Previous WMS satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[7px] font-bold leading-none text-[#38BDF8]"
                onClick={() => rotateSat(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next WMS satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[7px] font-bold leading-none text-[#38BDF8]"
                onClick={() => rotateSat(1)}
              >
                →
              </button>
              <button
                type="button"
                className="cursor-pointer rounded border border-[#F59E0B]/50 bg-[#090A0D] px-1 py-0.5 text-[7px] font-bold leading-none text-[#F59E0B]"
                onClick={() => setViewKind('chart')}
              >
                Chart
              </button>
            </>
          )}

          {night && (
            <button
              type="button"
              aria-pressed={nightBoost}
              className={`cursor-pointer rounded border px-1 py-0.5 text-[7px] font-bold leading-none ${
                nightBoost
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
              }`}
              onClick={() => setNightBoost(!nightBoost)}
            >
              Nite {nightBoost ? 'ON' : 'OFF'}
            </button>
          )}

          {viewKind === 'chart' && (
            <button
              type="button"
              className="cursor-pointer rounded border border-[#F59E0B]/50 bg-[#090A0D] px-1 py-0.5 text-[7px] font-bold leading-none text-[#F59E0B]"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Reload
            </button>
          )}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 select-none bg-[#060A0F]">
        {viewKind === 'satellite' ? (
          <div className="relative h-full w-full overflow-hidden bg-[#05080D]">
            <img
              src={activeSat.src}
              alt={`WMS Satellite — ${activeSat.label}`}
              className={`h-full w-full object-cover transition-[filter,opacity] duration-200 ${satFilterClass}`}
            />
            <div className="pointer-events-none absolute inset-x-1.5 bottom-1 flex items-center justify-between font-mono text-[8px] font-bold text-[#F8FAFC]">
              <span className="rounded bg-[#090A0D]/85 px-1.5 py-0.5 text-[#38BDF8]">
                {activeSat.label} ({satIndex + 1}/{monitor1SatelliteImages.length}) · Swipe L/R or ↑
              </span>
              <span className="rounded bg-[#090A0D]/85 px-1.5 py-0.5 text-[#22C55E]">
                {staleFeed ? 'STALE' : telemetryStatus}
              </span>
            </div>
          </div>
        ) : (
          <iframe
            key={reloadKey}
            src={OPEN_SEA_MAP_EMBED_URL}
            title="OpenSeaMap nautical chart — Solent"
            className={`h-full w-full border-0 bg-[#090A0D] transition-[filter] duration-200 ${chartFilterClass}`}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}
