import { useState, type PointerEvent } from 'react';
import {
  chartDeck,
  monitor1SatelliteImages,
  seaMapUrl,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

export function FallbackSolentChart({
  navProfile,
  telemetry,
  staleFeed,
  telemetryStatus,
}: {
  navProfile: NavProfile;
  telemetry: TelemetryState;
  staleFeed: boolean;
  telemetryStatus: string;
}) {
  const active = chartDeck[0];
  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);

  return (
    <div className="h-full w-full bg-[#070B10] p-1">
      <svg
        viewBox="0 0 600 260"
        className="h-full w-full"
        role="img"
        aria-label="Fallback Solent nautical chart view"
      >
        {[45, 95, 145, 195, 240].map((y) => (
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
        {[100, 200, 300, 400, 500].map((x) => (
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

        <path d={active.contour} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
        {navProfile.fourColourDepth && (
          <path
            d={active.shoal}
            fill="none"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
        )}

        <circle cx="290" cy="150" r="24" fill="none" stroke="#F59E0B" strokeDasharray="3 3" />
        {navProfile.showHeading && (
          <line x1="290" y1="150" x2="225" y2="132" stroke="#F59E0B" strokeWidth="2" />
        )}
        {navProfile.showCog && (
          <line
            x1="290"
            y1="150"
            x2="215"
            y2="172"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}
        <path d="M290 138l6 18-6-4-6 4Z" fill="#F59E0B" />

        {navProfile.textLabelsT && (
          <text x="304" y="154" fontSize="11" fontWeight="700" fill="#F8FAFC">
            SOLSTICE · {Math.round(telemetry.hdgDeg)}°
          </text>
        )}

        {navProfile.soundingsS && (
          <text x="48" y="196" fontSize="10" fontWeight="700" fill="#38BDF8">
            SAFE {safetyDepth}m · DEPTH {telemetry.depthM.toFixed(1)}m
          </text>
        )}

        <text x="28" y="30" fontSize="10" fontWeight="700" fill="#38BDF8">
          SOLENT N50°44.4&apos; W1°22.8&apos; · {staleFeed ? 'STALE' : telemetryStatus}
        </text>
      </svg>
    </div>
  );
}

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
  const [satDragStartX, setSatDragStartX] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [useFallbackChart, setUseFallbackChart] = useState(false);
  const [nightBoost, setNightBoost] = useState(true);

  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const activeSat = monitor1SatelliteImages[satIndex] ?? monitor1SatelliteImages[0];

  const rotateSat = (direction: -1 | 1) => {
    setSatIndex(
      (prev) => (prev + direction + monitor1SatelliteImages.length) % monitor1SatelliteImages.length
    );
  };

  const handleViewportPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setSatDragStartX(e.clientX);
  };

  const handleViewportPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (satDragStartX === null) return;
    const dx = e.clientX - satDragStartX;
    setSatDragStartX(null);
    if (viewKind === 'satellite' && Math.abs(dx) >= 45) {
      rotateSat(dx < 0 ? 1 : -1);
    }
  };

  const iframeFilterClass = night
    ? nightBoost
      ? 'bg-[#090A0D] invert hue-rotate-180 contrast-135 brightness-80 saturate-75 opacity-95'
      : 'bg-[#090A0D] brightness-70 contrast-125 opacity-90'
    : 'bg-[#090A0D] brightness-90 contrast-115 opacity-95';

  const satFilterClass = night
    ? nightBoost
      ? 'bg-[#090A0D] brightness-75 contrast-125 sepia hue-rotate-[-15deg] saturate-125'
      : 'bg-[#090A0D] brightness-85 contrast-115'
    : 'bg-[#090A0D] brightness-95 contrast-110';

  return (
    <div className="flex h-full flex-col bg-[#090A0D] text-[#F59E0B] tabular-nums">
      <div className="flex h-5 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-b border-[#F59E0B]/30 px-2 text-[9px]">
        <div className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="font-bold text-[#38BDF8]">
            {viewKind === 'satellite'
              ? `SAT ${satIndex + 1}/${monitor1SatelliteImages.length} · ${activeSat.label}`
              : 'OpenCPN / OpenSeaMap · Solent'}
          </span>
          <span className="font-semibold text-[#F59E0B]">
            {navProfile.orientation.toUpperCase()} · SAFE {safetyDepth}M · 15:10
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={viewKind === 'satellite'}
            className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
              viewKind === 'satellite'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
            }`}
            onClick={() => setViewKind(viewKind === 'satellite' ? 'chart' : 'satellite')}
          >
            {viewKind === 'satellite' ? 'Chart' : 'Sat'}
          </button>
          {viewKind === 'satellite' && (
            <>
              <button
                type="button"
                aria-label="Previous satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[8px] font-bold text-[#38BDF8]"
                onClick={() => rotateSat(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[8px] font-bold text-[#38BDF8]"
                onClick={() => rotateSat(1)}
              >
                →
              </button>
            </>
          )}
          {night && (
            <button
              type="button"
              aria-pressed={nightBoost}
              className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                nightBoost
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
              }`}
              onClick={() => setNightBoost(!nightBoost)}
            >
              Night {nightBoost ? 'ON' : 'OFF'}
            </button>
          )}
          {viewKind === 'chart' && (
            <>
              <button
                type="button"
                aria-pressed={useFallbackChart}
                className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                  useFallbackChart
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
                }`}
                onClick={() => setUseFallbackChart(!useFallbackChart)}
              >
                {useFallbackChart ? 'Map' : 'Grid'}
              </button>
              <button
                type="button"
                className="cursor-pointer rounded border border-[#F59E0B]/50 px-1 py-0.5 text-[8px] font-semibold text-[#F59E0B]"
                onClick={() => {
                  setAttempt(attempt + 1);
                  setHidden(false);
                  setUseFallbackChart(false);
                }}
              >
                Reload
              </button>
              <a
                className="text-[8px] font-semibold text-[#38BDF8] underline"
                href={seaMapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Full ↗
              </a>
            </>
          )}
        </div>
      </div>

      <div
        onPointerDown={handleViewportPointerDown}
        onPointerUp={handleViewportPointerUp}
        className="relative min-h-0 flex-1 select-none bg-[#090A0D]"
      >
        {viewKind === 'satellite' ? (
          <div className="relative h-full w-full overflow-hidden bg-[#05080D]">
            <img
              src={activeSat.src}
              alt={`UK & Channel WMS satellite image — ${activeSat.label}`}
              className={`h-full w-full object-cover transition-[filter,opacity] duration-200 ${satFilterClass}`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-1 flex items-center justify-between px-2 text-[8px] font-bold text-[#F8FAFC]">
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#38BDF8]">
                {activeSat.label} ({satIndex + 1}/{monitor1SatelliteImages.length})
              </span>
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#22C55E]">
                Sat Controls ←/→
              </span>
            </div>
          </div>
        ) : hidden ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center">
            <span className="text-[11px] font-medium text-[#F59E0B]">Map hidden</span>
            <button
              type="button"
              className="cursor-pointer rounded border border-[#F59E0B] px-2.5 py-1 text-[10px] font-bold text-[#F59E0B]"
              onClick={() => setHidden(false)}
            >
              Show map
            </button>
          </div>
        ) : useFallbackChart ? (
          <FallbackSolentChart
            navProfile={navProfile}
            telemetry={telemetry}
            staleFeed={staleFeed}
            telemetryStatus={telemetryStatus}
          />
        ) : (
          <iframe
            key={attempt}
            src={seaMapUrl}
            title="OpenSeaMap interactive nautical map — Solent, UK"
            onError={() => setUseFallbackChart(true)}
            className={`h-full w-full border-0 transition-[filter,opacity] duration-200 ${iframeFilterClass}`}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>

      <div className="flex h-4 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-[#F59E0B]/30 bg-[#090A0D] px-2 text-[8px] font-semibold">
        <span className={`truncate ${staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'}`}>
          {viewKind === 'satellite'
            ? `Satellite ${activeSat.label} (${satIndex + 1}/${monitor1SatelliteImages.length}) · ${telemetryStatus}`
            : `Draft ${navProfile.draftM.toFixed(1)}+${navProfile.bufferM.toFixed(1)}m (Safe ${safetyDepth}m) · oeSENC pending · ${telemetryStatus}`}
        </span>
        {viewKind === 'chart' ? (
          <button
            type="button"
            aria-pressed={hidden}
            className="shrink-0 cursor-pointer text-[8px] font-bold text-[#F59E0B] underline"
            onClick={() => setHidden(!hidden)}
          >
            {hidden ? 'Show' : 'Hide'}
          </button>
        ) : (
          <button
            type="button"
            className="shrink-0 cursor-pointer text-[8px] font-bold text-[#22C55E] underline"
            onClick={() => setViewKind('chart')}
          >
            Chart
          </button>
        )}
      </div>
    </div>
  );
}
