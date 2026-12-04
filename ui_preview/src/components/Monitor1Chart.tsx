import { useMemo, useState } from 'react';
import type { NavProfile, TelemetryState } from '@/types/marineUi';

export interface ChartProps {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}

interface TileCoord {
  x: number;
  y: number;
  z: number;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

function latLonToTileFloat(lat: number, lon: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const xFloat = ((lon + 180) / 360) * n;
  const yFloat =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { xFloat, yFloat, n };
}

function computeTileGrid(lat: number, lon: number, zoom: number, cols = 4, rows = 3): TileCoord[] {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const { xFloat, yFloat, n } = latLonToTileFloat(clampedLat, lon, zoom);

  const startX = Math.floor(xFloat - cols / 2);
  const startY = Math.floor(yFloat - rows / 2);

  const tileW = 100 / cols;
  const tileH = 100 / rows;
  const offsetX = (xFloat - (startX + cols / 2)) * tileW;
  const offsetY = (yFloat - (startY + rows / 2)) * tileH;

  const tiles: TileCoord[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rawX = startX + c;
      const rawY = startY + r;
      if (rawY < 0 || rawY >= n) continue;
      const wrappedX = ((rawX % n) + n) % n;
      tiles.push({
        x: wrappedX,
        y: rawY,
        z: zoom,
        leftPct: c * tileW - offsetX,
        topPct: r * tileH - offsetY,
        widthPct: tileW + 0.15,
        heightPct: tileH + 0.15,
      });
    }
  }
  return tiles;
}

function scaleToZoom(chartScaleK: number): number {
  const denom = Math.max(1000, chartScaleK);
  if (denom <= 5000) return 15;
  if (denom <= 12000) return 14;
  if (denom <= 25000) return 13;
  if (denom <= 50000) return 12;
  if (denom <= 100000) return 11;
  if (denom <= 250000) return 10;
  return 9;
}

export function Chart({
  night,
  telemetryStatus,
  staleFeed,
  navProfile,
  telemetry,
}: ChartProps) {
  const [showOpenSeaMap, setShowOpenSeaMap] = useState(true);
  const [showSatellite, setShowSatellite] = useState(true);
  const [tileErrors, setTileErrors] = useState<Record<string, boolean>>({});

  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const ukcNum = telemetry.depthM - (navProfile.draftM + navProfile.bufferM);
  const ukcLabel = `${ukcNum >= 0 ? '+' : ''}${ukcNum.toFixed(1)}m`;
  const cogPad = String(Math.round(telemetry.cogDeg)).padStart(3, '0');
  const hdgPad = String(Math.round(telemetry.hdgDeg)).padStart(3, '0');
  const scaleLabel = `1:${Math.round(telemetry.chartScaleK / 1000)},000`;

  const latDeg = Math.abs(telemetry.latDeg).toFixed(4);
  const latHem = telemetry.latDeg >= 0 ? 'N' : 'S';
  const lonDeg = Math.abs(telemetry.lonDeg).toFixed(4);
  const lonHem = telemetry.lonDeg >= 0 ? 'E' : 'W';

  const zoom = scaleToZoom(telemetry.chartScaleK);
  const tiles = useMemo(
    () => computeTileGrid(telemetry.latDeg, telemetry.lonDeg, zoom, 4, 3),
    [telemetry.latDeg, telemetry.lonDeg, zoom]
  );

  const cogRad = ((telemetry.cogDeg - 90) * Math.PI) / 180;
  const hdgRad = ((telemetry.hdgDeg - 90) * Math.PI) / 180;
  const wpRad = ((telemetry.wpBearingDeg - 90) * Math.PI) / 180;
  const wpDistNorm = Math.min(1.15, Math.max(0.2, telemetry.wpNm / 8));

  const cogX = 240 + Math.cos(cogRad) * 115;
  const cogY = 128 + Math.sin(cogRad) * 115;
  const hdgX = 240 + Math.cos(hdgRad) * 95;
  const hdgY = 128 + Math.sin(hdgRad) * 95;
  const wpX = 240 + Math.cos(wpRad) * wpDistNorm * 95;
  const wpY = 128 + Math.sin(wpRad) * wpDistNorm * 95;

  const surfaceBg = night ? 'bg-[#090A0D]' : 'bg-[#0C121A]';
  const gridStroke = night ? '#272013' : '#1E293B';
  const ringStroke = night ? '#F59E0B' : '#38BDF8';

  const markTileError = (key: string) => {
    setTileErrors((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden font-mono text-xs tabular-nums ${surfaceBg} text-[#F59E0B]`}
    >
      {/* Single-Line Top Bar (~5% height) */}
      <div className="flex h-6 shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-[#F59E0B]/40 bg-[#0D0E12] px-2 text-[10px] whitespace-nowrap">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="font-bold text-[#F8FAFC]">OPENMAP</span>
          <span className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0 text-[9px] text-[#38BDF8]">
            {navProfile.orientation.toUpperCase()}
          </span>
          <button
            type="button"
            aria-pressed={showOpenSeaMap}
            onClick={() => setShowOpenSeaMap((v) => !v)}
            className={`cursor-pointer rounded border px-1.5 py-0 text-[9px] font-bold ${
              showOpenSeaMap
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
          >
            OpenSeaMap
          </button>
          <button
            type="button"
            aria-pressed={showSatellite}
            onClick={() => setShowSatellite((v) => !v)}
            className={`cursor-pointer rounded border px-1.5 py-0 text-[9px] font-bold ${
              showSatellite
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
          >
            Satellite
          </button>
          <span className="truncate font-bold text-[#38BDF8]">
            {latDeg}°{latHem} · {lonDeg}°{lonHem} · {scaleLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 font-bold text-[#F8FAFC]">
          <span className="text-[#22C55E]">COG {cogPad}°</span>
          <span className="text-[#38BDF8]">SOG {telemetry.sogKn.toFixed(1)}kn</span>
          <span>HDG {hdgPad}°</span>
          <span className="text-[#38BDF8]">STW {telemetry.stwKn.toFixed(1)}kn</span>
          <span>
            DPT {telemetry.depthM.toFixed(1)}m (SAF {safetyDepth}m · UKC {ukcLabel})
          </span>
          <span className="text-[#F59E0B]">
            {telemetry.wpLabel} {telemetry.wpNm.toFixed(1)}nm · ETA {telemetry.etaUtc}
          </span>
        </div>
      </div>

      {/* Main Chartplotter Viewport (~90%+ height) */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Base / Satellite Tile Layer */}
        {showSatellite && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              filter: night
                ? 'brightness(0.55) contrast(1.15) sepia(0.35) hue-rotate(-15deg)'
                : 'brightness(0.85) contrast(1.05)',
            }}
          >
            {tiles.map((t) => {
              const satKey = `sat-${t.z}-${t.x}-${t.y}`;
              if (tileErrors[satKey]) return null;
              return (
                <img
                  key={satKey}
                  src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${t.z}/${t.y}/${t.x}`}
                  alt=""
                  loading="eager"
                  onError={() => markTileError(satKey)}
                  style={{
                    position: 'absolute',
                    left: `${t.leftPct}%`,
                    top: `${t.topPct}%`,
                    width: `${t.widthPct}%`,
                    height: `${t.heightPct}%`,
                  }}
                  className="max-w-none select-none object-fill"
                />
              );
            })}
          </div>
        )}

        {/* OpenSeaMap Seamarks Tile Layer */}
        {showOpenSeaMap && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              filter: night ? 'brightness(0.9) saturate(1.2)' : 'none',
            }}
          >
            {tiles.map((t) => {
              const osmKey = `osm-${t.z}-${t.x}-${t.y}`;
              if (tileErrors[osmKey]) return null;
              return (
                <img
                  key={osmKey}
                  src={`https://tiles.openseamap.org/seamark/${t.z}/${t.x}/${t.y}.png`}
                  alt=""
                  loading="eager"
                  onError={() => markTileError(osmKey)}
                  style={{
                    position: 'absolute',
                    left: `${t.leftPct}%`,
                    top: `${t.topPct}%`,
                    width: `${t.widthPct}%`,
                    height: `${t.heightPct}%`,
                  }}
                  className="max-w-none select-none object-fill"
                />
              );
            })}
          </div>
        )}

        {/* Navigation Vectors, Contours & Waypoint Overlay */}
        <svg
          viewBox="0 0 480 256"
          preserveAspectRatio="none"
          className="relative block h-full w-full"
          aria-label="OpenSeaMap navigation chart, vectors, depth contour, and waypoint view"
        >
          {!showSatellite && (
            <rect
              x="0"
              y="0"
              width="480"
              height="256"
              fill={night ? '#0B0F17' : '#0E1726'}
              fillOpacity={0.85}
            />
          )}

          {/* Graticule grid */}
          {[60, 120, 180, 240, 300, 360, 420].map((x) => (
            <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={256} stroke={gridStroke} strokeWidth="0.7" />
          ))}
          {[42, 84, 128, 172, 214].map((y) => (
            <line key={`gy-${y}`} x1={0} y1={y} x2={480} y2={y} stroke={gridStroke} strokeWidth="0.7" />
          ))}

          {/* Safety depth contour line */}
          {showOpenSeaMap && (
            <g>
              <path
                d="M 0 190 Q 100 170 190 192 T 370 182 Q 430 174 480 190 L 480 256 L 0 256 Z"
                fill={night ? '#1A1106' : '#0F2942'}
                fillOpacity="0.45"
                stroke={night ? '#D97706' : '#0EA5E9'}
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <text x="8" y="248" fill={night ? '#F59E0B' : '#38BDF8'} fontSize="7.5" fontWeight="700">
                OSM · SAF {safetyDepth}m · UKC {ukcLabel} · Z{zoom}
              </text>
            </g>
          )}

          {/* Range rings around vessel */}
          <circle cx="240" cy="128" r="45" fill="none" stroke={ringStroke} strokeOpacity="0.3" strokeWidth="0.8" />
          <circle
            cx="240"
            cy="128"
            r="90"
            fill="none"
            stroke={ringStroke}
            strokeOpacity="0.22"
            strokeWidth="0.8"
            strokeDasharray="3 3"
          />

          {/* Heading vector (HDG) */}
          <line
            x1="240"
            y1="128"
            x2={hdgX.toFixed(1)}
            y2={hdgY.toFixed(1)}
            stroke="#38BDF8"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />

          {/* Course over ground vector (COG) */}
          <line
            x1="240"
            y1="128"
            x2={cogX.toFixed(1)}
            y2={cogY.toFixed(1)}
            stroke="#22C55E"
            strokeWidth="2.2"
          />

          {/* Leg to active waypoint */}
          <line
            x1="240"
            y1="128"
            x2={wpX.toFixed(1)}
            y2={wpY.toFixed(1)}
            stroke="#F59E0B"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />

          {/* Waypoint marker */}
          <polygon
            points={`${wpX.toFixed(1)},${(wpY - 6).toFixed(1)} ${(wpX + 5.5).toFixed(1)},${wpY.toFixed(1)} ${wpX.toFixed(1)},${(wpY + 6).toFixed(1)} ${(wpX - 5.5).toFixed(1)},${wpY.toFixed(1)}`}
            fill="#F59E0B"
            stroke="#090A0D"
            strokeWidth="1"
          />
          <text x={(wpX + 8).toFixed(1)} y={(wpY + 3).toFixed(1)} fill="#F8FAFC" fontSize="8" fontWeight="700">
            {telemetry.wpLabel} ({telemetry.wpNm.toFixed(1)}nm)
          </text>

          {/* Own vessel symbol */}
          <circle cx="240" cy="128" r="5" fill="#F8FAFC" stroke="#090A0D" strokeWidth="1.5" />
          <text x="249" y="124" fill="#22C55E" fontSize="8" fontWeight="700">
            COG {cogPad}°
          </text>
          <text x="249" y="135" fill="#38BDF8" fontSize="7.5" fontWeight="700">
            HDG {hdgPad}°
          </text>
        </svg>
      </div>

      {/* Single-Line Bottom Status Bar (~5% height) */}
      <div
        className={`flex h-6 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[#F59E0B]/30 bg-[#0D0E12] px-2 text-[10px] font-bold whitespace-nowrap ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        <span className="truncate">{telemetryStatus}</span>
        <span className="shrink-0 text-[#38BDF8]">
          {showOpenSeaMap ? 'OSM:ON' : 'OSM:OFF'} · {showSatellite ? 'SAT:ON' : 'SAT:OFF'} ·{' '}
          {telemetry.wgs84DatumOk ? 'WGS84:OK' : 'WGS84:?'}
        </span>
      </div>
    </div>
  );
}

export default Chart;
