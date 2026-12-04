import { useState } from 'react';
import {
  monitor1SatelliteImages as externalSatImages,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

const OPEN_SEA_MAP_EMBED_URL =
  'https://map.openseamap.org/?zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';

const FALLBACK_SATELLITE_IMAGES = [
  {
    src: './wmsMap_2026-12-03T0730.png',
    label: '07:30 UTC · WMS Overlay',
  },
  {
    src: './wmsMap_2026-12-03T0730_base.png',
    label: '07:30 UTC · Base Layer',
  },
  {
    src: './wmsMap_2026-12-03T0745.png',
    label: '07:45 UTC · WMS Overlay',
  },
];

const SAT_SHORT_LABELS = ['1 · 07:30', '2 · Base', '3 · 07:45'];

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
  const satelliteImages =
    Array.isArray(externalSatImages) && externalSatImages.length > 0
      ? externalSatImages
      : FALLBACK_SATELLITE_IMAGES;

  const [viewKind, setViewKind] = useState<'chart' | 'satellite'>('chart');
  const [satIndex, setSatIndex] = useState(0);
  const [nightBoost, setNightBoost] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const safetyDepth = (
    (Number(navProfile?.draftM) || 2.0) + (Number(navProfile?.bufferM) || 0.8)
  ).toFixed(1);
  const safeSatIndex =
    ((satIndex % satelliteImages.length) + satelliteImages.length) % satelliteImages.length;
  const activeSat = satelliteImages[safeSatIndex] ?? FALLBACK_SATELLITE_IMAGES[0];
  const hdg3 = String(Math.round(Number(telemetry?.hdgDeg) || 0)).padStart(3, '0');
  const cog3 = String(Math.round(Number(telemetry?.cogDeg) || 0)).padStart(3, '0');

  const selectSatellite = (idx: number) => {
    const nextIdx =
      ((idx % satelliteImages.length) + satelliteImages.length) % satelliteImages.length;
    setSatIndex(nextIdx);
    setViewKind('satellite');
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
    <div className="flex h-full flex-col bg-[#060A0F] text-[#F59E0B] tabular-nums">
      <div className="flex h-6 shrink-0 items-center justify-between gap-1.5 overflow-hidden whitespace-nowrap border-b border-[#38BDF8]/30 bg-[#090D14] px-2 font-mono text-[8px]">
        <span className="min-w-0 truncate font-bold text-[#38BDF8]">
          {viewKind === 'satellite'
            ? `SAT ${safeSatIndex + 1}/${satelliteImages.length} · ${activeSat.label}`
            : `OPENSEAMAP · ${(navProfile?.orientation ?? 'North-Up').toUpperCase()} · SAFE ${safetyDepth}M · HDG ${hdg3}° · COG ${cog3}°`}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          {viewKind === 'satellite' && (
            <button
              type="button"
              onClick={() => setViewKind('chart')}
              className="cursor-pointer rounded border border-[#F59E0B]/60 bg-[#090A0D] px-1.5 py-0.5 text-[7px] font-bold leading-none text-[#F59E0B]"
            >
              Chart
            </button>
          )}

          {satelliteImages.map((img, idx) => {
            const active = viewKind === 'satellite' && safeSatIndex === idx;
            const shortLabel = SAT_SHORT_LABELS[idx] ?? `Sat ${idx + 1}`;
            return (
              <button
                key={img.src}
                type="button"
                aria-label={img.label}
                aria-pressed={active}
                onClick={() => selectSatellite(idx)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[7px] font-bold leading-none ${
                  active
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}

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

      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#060A0F]">
        {viewKind === 'satellite' ? (
          <div className="relative h-full w-full overflow-hidden bg-[#05080D]">
            <img
              src={activeSat.src}
              alt={`Satellite image — ${activeSat.label}`}
              className={`h-full w-full object-cover transition-[filter,opacity] duration-200 ${satFilterClass}`}
            />
            <div className="pointer-events-none absolute inset-x-1.5 bottom-1 flex items-center justify-between font-mono text-[8px] font-bold text-[#F8FAFC]">
              <span className="rounded bg-[#090A0D]/85 px-1.5 py-0.5 text-[#38BDF8]">
                {activeSat.label} ({safeSatIndex + 1}/{satelliteImages.length})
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
