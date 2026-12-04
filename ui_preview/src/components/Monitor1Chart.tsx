import { useState } from 'react';
import type { NavProfile, TelemetryState } from '@/types/marineUi';

export interface ChartProps {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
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

  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const ukcM = (telemetry.depthM - (navProfile.draftM + navProfile.bufferM)).toFixed(1);
  const cogPad = String(Math.round(telemetry.cogDeg)).padStart(3, '0');
  const hdgPad = String(Math.round(telemetry.hdgDeg)).padStart(3, '0');
  const scaleLabel = `1:${Math.round(telemetry.chartScaleK / 1000)},000`;

  const latDeg = Math.abs(telemetry.latDeg).toFixed(4);
  const latHem = telemetry.latDeg >= 0 ? 'N' : 'S';
  const lonDeg = Math.abs(telemetry.lonDeg).toFixed(4);
  const lonHem = telemetry.lonDeg >= 0 ? 'E' : 'W';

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

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden font-mono text-xs tabular-nums ${surfaceBg} text-[#F59E0B]`}
    >
      {/* Top Chartplotter Header Strip with OpenSeaMap & Satellite Layer Toggles */}
      <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-b border-[#F59E0B]/40 bg-[#0D0E12] px-2.5 text-[10px]">
        <div className="flex min-w-0 items-center gap-1.5 font-bold text-[#F8FAFC]">
          <span className="shrink-0">CHARTPLOTTER</span>
          <span className="shrink-0 rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.2 text-[9px] text-[#38BDF8]">
            {navProfile.orientation.toUpperCase()}
          </span>
          <button
            type="button"
            aria-pressed={showOpenSeaMap}
            onClick={() => setShowOpenSeaMap((v) => !v)}
            className={`shrink-0 cursor-pointer rounded border px-1.5 py-0.2 text-[9px] font-bold ${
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
            className={`shrink-0 cursor-pointer rounded border px-1.5 py-0.2 text-[9px] font-bold ${
              showSatellite
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
          >
            Satellite
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-bold text-[#38BDF8]">
          <span>
            {latDeg}°{latHem} · {lonDeg}°{lonHem}
          </span>
          <span className="text-[#F8FAFC]">{scaleLabel}</span>
        </div>
      </div>

      {/* Main Chartplotter Viewport + Telemetry Overlay */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <svg
          viewBox="0 0 480 256"
          preserveAspectRatio="none"
          className="block h-full w-full"
          aria-label="Chartplotter OpenSeaMap, satellite contour, track, heading and waypoint view"
        >
          {/* Satellite base imagery / bathymetric tiles */}
          {showSatellite && (
            <g>
              <rect x="0" y="0" width="480" height="256" fill={night ? '#0B0F17' : '#0E1726'} />
              <ellipse
                cx="340"
                cy="78"
                rx="92"
                ry="42"
                fill={night ? '#151912' : '#162822'}
                stroke={night ? '#3F3518' : '#1E3A34'}
                strokeWidth="1"
              />
              <ellipse
                cx="118"
                cy="62"
                rx="68"
                ry="30"
                fill={night ? '#151912' : '#162822'}
                stroke={night ? '#3F3518' : '#1E3A34'}
                strokeWidth="1"
              />
              <text x="308" y="80" fill="#38BDF8" fontSize="7.5" fontWeight="700" opacity="0.85">
                SAT · COASTAL BANK
              </text>
            </g>
          )}

          {/* Graticule grid */}
          {[60, 120, 180, 240, 300, 360, 420].map((x) => (
            <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={256} stroke={gridStroke} strokeWidth="0.7" />
          ))}
          {[42, 84, 128, 172, 214].map((y) => (
            <line key={`gy-${y}`} x1={0} y1={y} x2={480} y2={y} stroke={gridStroke} strokeWidth="0.7" />
          ))}

          {/* OpenSeaMap seamarks, depth contours & sector lines */}
          {showOpenSeaMap && (
            <g>
              <path
                d="M 0 184 Q 95 162 185 188 T 365 178 Q 425 170 480 186 L 480 256 L 0 256 Z"
                fill={night ? '#1A1106' : '#132033'}
                fillOpacity="0.78"
                stroke={night ? '#D97706' : '#0EA5E9'}
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <text x="10" y="200" fill={night ? '#F59E0B' : '#38BDF8'} fontSize="8" fontWeight="700">
                OPENSEAMAP · SAF {safetyDepth}m · UKC {Number(ukcM) >= 0 ? `+${ukcM}` : ukcM}m
              </text>
              {/* Cardinal / lateral seamark */}
              <circle cx="168" cy="148" r="4" fill="#22C55E" stroke="#090A0D" strokeWidth="1" />
              <line x1="168" y1="148" x2="168" y2="138" stroke="#22C55E" strokeWidth="1.2" />
              <text x="175" y="145" fill="#22C55E" fontSize="7.5" fontWeight="700">
                OSM·BUOY
              </text>
            </g>
          )}

          {/* Range rings around vessel */}
          <circle cx="240" cy="128" r="45" fill="none" stroke={ringStroke} strokeOpacity="0.28" strokeWidth="0.8" />
          <circle cx="240" cy="128" r="90" fill="none" stroke={ringStroke} strokeOpacity="0.22" strokeWidth="0.8" strokeDasharray="3 3" />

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
          <text x={(wpX + 8).toFixed(1)} y={(wpY + 3).toFixed(1)} fill="#F8FAFC" fontSize="8.5" fontWeight="700">
            {telemetry.wpLabel} ({telemetry.wpNm.toFixed(1)}nm)
          </text>

          {/* Own vessel symbol */}
          <circle cx="240" cy="128" r="5" fill="#F8FAFC" stroke="#090A0D" strokeWidth="1.5" />
          <text x="249" y="124" fill="#22C55E" fontSize="8.5" fontWeight="700">
            COG {cogPad}°
          </text>
          <text x="249" y="135" fill="#38BDF8" fontSize="8" fontWeight="700">
            HDG {hdgPad}°
          </text>
        </svg>

        {/* Compact Top-Left Nav Readout Overlay */}
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col gap-1.5">
          <div className="rounded-lg border border-[#F59E0B]/50 bg-[#090A0D]/90 px-2.5 py-1.5">
            <div className="text-[9px] font-bold text-[#38BDF8]">TRACK / HEADING</div>
            <div className="text-xs font-extrabold text-[#F8FAFC]">
              COG {cogPad}° · SOG {telemetry.sogKn.toFixed(1)} kn
            </div>
            <div className="text-[10px] font-semibold text-[#F59E0B]">
              HDG {hdgPad}° · STW {telemetry.stwKn.toFixed(1)} kn
            </div>
          </div>

          <div className="rounded-lg border border-[#F59E0B]/50 bg-[#090A0D]/90 px-2.5 py-1.5">
            <div className="text-[9px] font-bold text-[#38BDF8]">DEPTH / WAYPOINT</div>
            <div className="text-xs font-extrabold text-[#F8FAFC]">
              {telemetry.depthM.toFixed(1)} m (SAF {safetyDepth} m)
            </div>
            <div className="text-[10px] font-semibold text-[#F59E0B]">
              {telemetry.wpLabel} · {telemetry.wpNm.toFixed(1)} nm · ETA {telemetry.etaUtc}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Feed Status Bar */}
      <div
        className={`flex h-6 shrink-0 items-center justify-between border-t border-[#F59E0B]/30 bg-[#0D0E12] px-3 text-[10px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        <span className="truncate">{telemetryStatus}</span>
        <span className="ml-2 shrink-0 text-[#38BDF8]">
          {showOpenSeaMap ? 'OSM:ON' : 'OSM:OFF'} · {showSatellite ? 'SAT:ON' : 'SAT:OFF'} ·{' '}
          {telemetry.wgs84DatumOk ? 'WGS84:OK' : 'WGS84:?'}
        </span>
      </div>
    </div>
  );
}

export default Chart;
