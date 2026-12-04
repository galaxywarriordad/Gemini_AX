import { useEffect, useMemo, useState, type PointerEvent, type WheelEvent } from 'react';
import type { NavProfile, TelemetryState } from '@/types/marineUi';

export interface DemoChartTilesProps {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}

export interface MetOfficeOverlayData {
  sourceLabel?: string;
  validTimeUtc?: string;
  windKn?: number | null;
  gustKn?: number | null;
  windDirDeg?: number | null;
  pressureHpa?: number | null;
  pressureDelta3h?: number | null;
  precipMmHr?: number | null;
  tileUrlTemplate?: string | null;
}

export interface KapZoomIndexEntry {
  xRange?: [number, number];
  yRange?: [number, number];
  count?: number;
  tiles?: Array<[number, number]>;
}

export interface KapDemoManifest {
  name: string;
  schemaVersion?: number;
  bounds: {
    north: number;
    south: number;
    west: number;
    east: number;
  };
  zooms: number[];
  tileUrlTemplate: string;
  kapSheetsDetected?: number;
  zoomIndex?: Record<string, KapZoomIndexEntry>;
  availableTiles: string[];
}

export const KAP_DEMO_MANIFEST_URL = './charts/kap-demo/manifest.json';

export const DEFAULT_KAP_DEMO_MANIFEST: KapDemoManifest = {
  name: 'OSM-OpenCPN2-KAP-Channel Demo BBox',
  schemaVersion: 1,
  bounds: {
    north: 50.9,
    south: 43.1,
    west: -1.65,
    east: 5.6,
  },
  zooms: [8, 10],
  tileUrlTemplate: './charts/kap-demo/{z}/{x}/{y}.png',
  availableTiles: [],
};

interface TileCoord {
  x: number;
  y: number;
  z: number;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

interface MapOffset {
  dLat: number;
  dLon: number;
  zoomOffset: number;
}

const SOLENT_DEFAULT_CENTER = {
  lat: 50.802,
  lon: -1.135,
};

function latLonToTileFloat(lat: number, lon: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const xFloat = ((lon + 180) / 360) * n;
  const yFloat =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { xFloat, yFloat, n };
}

function tileToLatLon(xFloat: number, yFloat: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const lon = (xFloat / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * yFloat) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lon };
}

function computeTileGrid(
  lat: number,
  lon: number,
  zoom: number,
  cols = 4,
  rows = 4
): TileCoord[] {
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

function resolveAvailableZoom(desiredZoom: number, availableZooms: number[]): number {
  if (!availableZooms.length) return desiredZoom;
  const sorted = [...availableZooms].sort((a, b) => a - b);
  let best = sorted[0];
  let bestDiff = Math.abs(best - desiredZoom);
  for (const z of sorted) {
    const diff = Math.abs(z - desiredZoom);
    if (diff < bestDiff || (diff === bestDiff && z < best)) {
      best = z;
      bestDiff = diff;
    }
  }
  return best;
}

function buildTileUrl(template: string, t: TileCoord): string {
  const n = Math.pow(2, t.z);
  return template
    .replaceAll('{z}', String(t.z))
    .replaceAll('{x}', String(t.x))
    .replaceAll('{y}', String(t.y))
    .replaceAll('{-y}', String(n - 1 - t.y));
}

function buildMetOfficeTileUrl(
  template: string | null | undefined,
  t: TileCoord,
  lat: number,
  lon: number
): string | null {
  if (!template || !template.trim()) return null;
  const n = Math.pow(2, t.z);
  const west = (t.x / n) * 360 - 180;
  const east = ((t.x + 1) / n) * 360 - 180;
  const north = (Math.atan(Math.sinh(Math.PI * (1 - (2 * t.y) / n))) * 180) / Math.PI;
  const south = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (t.y + 1)) / n))) * 180) / Math.PI;
  const bbox3857 = [
    (west * 20037508.34) / 180,
    (Math.log(Math.tan(((90 + south) * Math.PI) / 360)) / (Math.PI / 180)) * 111319.49079327358,
    (east * 20037508.34) / 180,
    (Math.log(Math.tan(((90 + north) * Math.PI) / 360)) / (Math.PI / 180)) * 111319.49079327358,
  ].join(',');

  return template
    .replaceAll('{z}', String(t.z))
    .replaceAll('{x}', String(t.x))
    .replaceAll('{y}', String(t.y))
    .replaceAll('{-y}', String(n - 1 - t.y))
    .replaceAll('{lat}', lat.toFixed(5))
    .replaceAll('{lon}', lon.toFixed(5))
    .replaceAll('{bbox3857}', bbox3857)
    .replaceAll('{bbox4326}', `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`);
}

export function DemoChartTilesContainer({
  night,
  telemetryStatus,
  staleFeed,
  navProfile,
  telemetry,
}: DemoChartTilesProps) {
  const [manifest, setManifest] = useState<KapDemoManifest>(DEFAULT_KAP_DEMO_MANIFEST);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [showKapDemo, setShowKapDemo] = useState(true);
  const [showOpenSeaMap, setShowOpenSeaMap] = useState(true);
  const [showSatellite, setShowSatellite] = useState(true);
  const [showMetOffice, setShowMetOffice] = useState(true);
  const [useSolentCorridor, setUseSolentCorridor] = useState(true);
  const [mapOffset, setMapOffset] = useState<MapOffset>({
    dLat: 0,
    dLon: 0,
    zoomOffset: 0,
  });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [kapErrors, setKapErrors] = useState<Record<string, boolean>>({});
  const [satErrors, setSatErrors] = useState<Record<string, boolean>>({});
  const [osmErrors, setOsmErrors] = useState<Record<string, boolean>>({});
  const [moErrors, setMoErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    fetch(KAP_DEMO_MANIFEST_URL, { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : null))
      .then((raw: Partial<KapDemoManifest> | null) => {
        if (cancelled || !raw) return;
        const parsedBounds = raw.bounds;
        const validBounds =
          parsedBounds &&
          typeof parsedBounds.north === 'number' &&
          typeof parsedBounds.south === 'number' &&
          typeof parsedBounds.west === 'number' &&
          typeof parsedBounds.east === 'number';

        setManifest({
          name: typeof raw.name === 'string' && raw.name ? raw.name : DEFAULT_KAP_DEMO_MANIFEST.name,
          schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1,
          bounds: validBounds ? parsedBounds : DEFAULT_KAP_DEMO_MANIFEST.bounds,
          zooms:
            Array.isArray(raw.zooms) && raw.zooms.length > 0
              ? raw.zooms.filter((z): z is number => typeof z === 'number')
              : DEFAULT_KAP_DEMO_MANIFEST.zooms,
          tileUrlTemplate:
            typeof raw.tileUrlTemplate === 'string' && raw.tileUrlTemplate
              ? raw.tileUrlTemplate
              : DEFAULT_KAP_DEMO_MANIFEST.tileUrlTemplate,
          kapSheetsDetected:
            typeof raw.kapSheetsDetected === 'number' ? raw.kapSheetsDetected : undefined,
          zoomIndex: raw.zoomIndex && typeof raw.zoomIndex === 'object' ? raw.zoomIndex : undefined,
          availableTiles: Array.isArray(raw.availableTiles)
            ? raw.availableTiles.filter((k): k is string => typeof k === 'string')
            : [],
        });
        setManifestLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setManifestLoaded(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const moData: MetOfficeOverlayData | undefined = (
    telemetry as TelemetryState & { metOffice?: MetOfficeOverlayData }
  ).metOffice;

  const baseLat = useSolentCorridor ? SOLENT_DEFAULT_CENTER.lat : telemetry.latDeg;
  const baseLon = useSolentCorridor ? SOLENT_DEFAULT_CENTER.lon : telemetry.lonDeg;
  const activeLat = Math.max(-85, Math.min(85, baseLat + mapOffset.dLat));
  const activeLon = Math.max(-180, Math.min(180, baseLon + mapOffset.dLon));

  const desiredZoom = Math.max(8, Math.min(16, scaleToZoom(telemetry.chartScaleK) + mapOffset.zoomOffset));
  const zoom = showKapDemo ? resolveAvailableZoom(desiredZoom, manifest.zooms) : desiredZoom;

  const tiles = useMemo(
    () => computeTileGrid(activeLat, activeLon, zoom, 4, 4),
    [activeLat, activeLon, zoom]
  );

  const availableTileSet = useMemo(() => new Set(manifest.availableTiles), [manifest.availableTiles]);

  const inKapBounds =
    activeLat <= manifest.bounds.north &&
    activeLat >= manifest.bounds.south &&
    activeLon >= manifest.bounds.west &&
    activeLon <= manifest.bounds.east;

  const viewBounds = useMemo(() => {
    const { xFloat, yFloat } = latLonToTileFloat(activeLat, activeLon, zoom);
    const nw = tileToLatLon(xFloat - 2, yFloat - 2, zoom);
    const se = tileToLatLon(xFloat + 2, yFloat + 2, zoom);
    return {
      north: nw.lat,
      south: se.lat,
      west: nw.lon,
      east: se.lon,
    };
  }, [activeLat, activeLon, zoom]);

  const kapCandidateTiles = useMemo(() => {
    if (!showKapDemo) return [];
    return tiles.filter((t) => {
      const key = `${t.z}/${t.x}/${t.y}`;
      if (kapErrors[key]) return false;
      if (availableTileSet.size > 0) return availableTileSet.has(key);
      return inKapBounds;
    });
  }, [showKapDemo, tiles, kapErrors, availableTileSet, inKapBounds]);

  const satFailedCount = useMemo(
    () => tiles.filter((t) => satErrors[`${t.z}-${t.x}-${t.y}`]).length,
    [tiles, satErrors]
  );
  const osmFailedCount = useMemo(
    () => tiles.filter((t) => osmErrors[`${t.z}-${t.x}-${t.y}`]).length,
    [tiles, osmErrors]
  );

  const satAllFailed = showSatellite && tiles.length > 0 && satFailedCount >= tiles.length;
  const osmAllFailed = showOpenSeaMap && tiles.length > 0 && osmFailedCount >= tiles.length;

  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const ukcNum = telemetry.depthM - (navProfile.draftM + navProfile.bufferM);
  const ukcLabel = `${ukcNum >= 0 ? '+' : ''}${ukcNum.toFixed(1)}m`;
  const cogPad = String(Math.round(telemetry.cogDeg)).padStart(3, '0');
  const hdgPad = String(Math.round(telemetry.hdgDeg)).padStart(3, '0');
  const scaleLabel = `1:${Math.round(telemetry.chartScaleK / 1000)},000`;

  const latDeg = Math.abs(activeLat).toFixed(4);
  const latHem = activeLat >= 0 ? 'N' : 'S';
  const lonDeg = Math.abs(activeLon).toFixed(4);
  const lonHem = activeLon >= 0 ? 'E' : 'W';

  const effWindKn = moData?.windKn ?? telemetry.windKn;
  const effGustKn = moData?.gustKn ?? telemetry.gustKn;
  const effWindDir = moData?.windDirDeg ?? telemetry.windAngleDeg;
  const effBaroHpa = moData?.pressureHpa ?? telemetry.baroHpa;
  const effBaro3h = moData?.pressureDelta3h ?? telemetry.baroTrend;
  const effPrecip = moData?.precipMmHr ?? 0;

  const cogRad = ((telemetry.cogDeg - 90) * Math.PI) / 180;
  const hdgRad = ((telemetry.hdgDeg - 90) * Math.PI) / 180;
  const wpRad = ((telemetry.wpBearingDeg - 90) * Math.PI) / 180;
  const wpDistNorm = Math.min(1.15, Math.max(0.2, telemetry.wpNm / 8));

  const cogX = 240 + Math.cos(cogRad) * 92;
  const cogY = 128 + Math.sin(cogRad) * 92;
  const hdgX = 240 + Math.cos(hdgRad) * 76;
  const hdgY = 128 + Math.sin(hdgRad) * 76;
  const wpX = 240 + Math.cos(wpRad) * wpDistNorm * 76;
  const wpY = 128 + Math.sin(wpRad) * wpDistNorm * 76;

  const windRad = (((effWindDir ?? 225) + 90) * Math.PI) / 180;
  const windEndX = 398 + Math.cos(windRad) * 26;
  const windEndY = 58 + Math.sin(windRad) * 26;

  const surfaceBg = night ? 'bg-[#090A0D]' : 'bg-[#0C121A]';
  const gridStroke = night ? '#272013' : '#1E293B';
  const ringStroke = night ? '#F59E0B' : '#38BDF8';

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    setDragStart({ x: e.clientX, y: e.clientY });

    const degPerTileLon = 360 / Math.pow(2, zoom);
    const degPerTileLat = degPerTileLon * 0.64;
    setMapOffset((prev) => ({
      ...prev,
      dLon: prev.dLon - (dx / 140) * degPerTileLon,
      dLat: prev.dLat + (dy / 140) * degPerTileLat,
    }));
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 1 : -1;
    setMapOffset((prev) => ({
      ...prev,
      zoomOffset: Math.max(-3, Math.min(3, prev.zoomOffset + step)),
    }));
  };

  const resetCorridorView = () => {
    setMapOffset({ dLat: 0, dLon: 0, zoomOffset: 0 });
  };

  const markKapError = (key: string) => {
    setKapErrors((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const markSatError = (key: string) => {
    setSatErrors((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const markOsmError = (key: string) => {
    setOsmErrors((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const markMoError = (key: string) => {
    setMoErrors((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  return (
    <div
      data-testid="demo-chart-tiles-container"
      className={`relative flex h-full w-full flex-col overflow-hidden font-mono text-xs tabular-nums ${surfaceBg} text-[#F59E0B]`}
    >
      <div className="flex h-6 shrink-0 items-center justify-between gap-1.5 overflow-hidden border-b border-[#F59E0B]/40 bg-[#0D0E12] px-2 text-[9px] whitespace-nowrap">
        <div className="flex min-w-0 items-center gap-1">
          <span className="font-bold text-[#F8FAFC]">4×4 MAP</span>
          <span className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 text-[8px] text-[#38BDF8]">
            {navProfile.orientation.toUpperCase()}
          </span>
          <button
            type="button"
            aria-pressed={showKapDemo}
            onClick={() => setShowKapDemo((v) => !v)}
            className={`cursor-pointer rounded border px-1 py-0 text-[8px] font-bold ${
              showKapDemo
                ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#94A3B8]'
            }`}
          >
            KAP-Demo
          </button>
          <button
            type="button"
            aria-pressed={showOpenSeaMap}
            onClick={() => setShowOpenSeaMap((v) => !v)}
            className={`cursor-pointer rounded border px-1 py-0 text-[8px] font-bold ${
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
            className={`cursor-pointer rounded border px-1 py-0 text-[8px] font-bold ${
              showSatellite
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            aria-pressed={showMetOffice}
            onClick={() => setShowMetOffice((v) => !v)}
            className={`cursor-pointer rounded border px-1 py-0 text-[8px] font-bold ${
              showMetOffice
                ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#94A3B8]'
            }`}
          >
            MetOffice
          </button>
          <button
            type="button"
            aria-pressed={useSolentCorridor}
            onClick={() => {
              setUseSolentCorridor((v) => !v);
              resetCorridorView();
            }}
            className={`cursor-pointer rounded border px-1 py-0 text-[8px] font-bold ${
              useSolentCorridor
                ? 'border-[#22C55E]/70 bg-[#09150E] text-[#22C55E]'
                : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
            }`}
          >
            {useSolentCorridor ? 'IOW↔SOLENT' : 'GPS'}
          </button>
          <button
            type="button"
            onClick={resetCorridorView}
            className="cursor-pointer rounded border border-[#F59E0B]/40 bg-[#090A0D] px-1 py-0 text-[8px] font-bold text-[#F59E0B]"
          >
            Reset
          </button>
          <span className="truncate font-bold text-[#38BDF8]">
            {latDeg}°{latHem} · {lonDeg}°{lonHem} · Z{zoom} ({scaleLabel})
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 font-bold text-[#F8FAFC]">
          <span className="text-[#22C55E]">COG {cogPad}°</span>
          <span className="text-[#38BDF8]">SOG {telemetry.sogKn.toFixed(1)}k</span>
          <span>HDG {hdgPad}°</span>
          <span>UKC {ukcLabel}</span>
          <span className="text-[#F59E0B]">
            {telemetry.wpLabel} {telemetry.wpNm.toFixed(1)}nm
          </span>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
      >
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{
            backgroundColor: night ? '#0B0F17' : '#0E1726',
          }}
        >
          {showSatellite && (
            <div
              className="absolute inset-0"
              style={{
                filter: night
                  ? 'brightness(0.6) contrast(1.15) sepia(0.3) hue-rotate(-15deg)'
                  : 'brightness(0.9) contrast(1.05)',
              }}
            >
              {tiles.map((t) => {
                const key = `${t.z}-${t.x}-${t.y}`;
                if (satErrors[key]) return null;
                return (
                  <img
                    key={`sat-${key}`}
                    src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${t.z}/${t.y}/${t.x}`}
                    alt=""
                    loading="eager"
                    onError={() => markSatError(key)}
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
        </div>

        {showKapDemo && kapCandidateTiles.length > 0 && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              opacity: showSatellite ? 0.85 : 1,
              filter: night ? 'brightness(0.85) contrast(1.1)' : 'none',
            }}
          >
            {kapCandidateTiles.map((t) => {
              const key = `${t.z}/${t.x}/${t.y}`;
              const src = buildTileUrl(manifest.tileUrlTemplate, t);
              return (
                <img
                  key={`kap-${key}`}
                  src={src}
                  alt=""
                  loading="eager"
                  onError={() => markKapError(key)}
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

        {showOpenSeaMap && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              filter: night ? 'brightness(0.95) saturate(1.2)' : 'none',
            }}
          >
            {tiles.map((t) => {
              const key = `${t.z}-${t.x}-${t.y}`;
              if (osmErrors[key]) return null;
              return (
                <img
                  key={`osm-${key}`}
                  src={`https://tiles.openseamap.org/seamark/${t.z}/${t.x}/${t.y}.png`}
                  alt=""
                  loading="eager"
                  onError={() => markOsmError(key)}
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

        {showMetOffice && moData?.tileUrlTemplate && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-80">
            {tiles.map((t) => {
              const key = `${t.z}-${t.x}-${t.y}`;
              if (moErrors[key]) return null;
              const url = buildMetOfficeTileUrl(moData.tileUrlTemplate, t, activeLat, activeLon);
              if (!url) return null;
              return (
                <img
                  key={`mo-${key}`}
                  src={url}
                  alt=""
                  loading="eager"
                  onError={() => markMoError(key)}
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

        <svg
          viewBox="0 0 480 256"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none relative block h-full w-full"
          aria-label="4x4 chart view with KAP demo tiles, OpenSeaMap, satellite imagery, and Met Office data"
        >
          {[120, 240, 360].map((x) => (
            <line
              key={`t4x-${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={256}
              stroke="#38BDF8"
              strokeOpacity="0.35"
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
          ))}
          {[64, 128, 192].map((y) => (
            <line
              key={`t4y-${y}`}
              x1={0}
              y1={y}
              x2={480}
              y2={y}
              stroke="#38BDF8"
              strokeOpacity="0.35"
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
          ))}

          {[60, 180, 300, 420].map((x) => (
            <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={256} stroke={gridStroke} strokeWidth="0.6" />
          ))}
          {[42, 84, 172, 214].map((y) => (
            <line key={`gy-${y}`} x1={0} y1={y} x2={480} y2={y} stroke={gridStroke} strokeWidth="0.6" />
          ))}

          {satAllFailed && (
            <g>
              <ellipse
                cx="330"
                cy="74"
                rx="95"
                ry="40"
                fill={night ? '#161B12' : '#172A24'}
                stroke={night ? '#4B3E1B' : '#1E463A'}
                strokeWidth="1"
              />
              <ellipse
                cx="125"
                cy="64"
                rx="70"
                ry="30"
                fill={night ? '#161B12' : '#172A24'}
                stroke={night ? '#4B3E1B' : '#1E463A'}
                strokeWidth="1"
              />
              <text x="292" y="76" fill="#38BDF8" fontSize="7.5" fontWeight="700" opacity="0.85">
                SAT·SYNTHETIC (4×4)
              </text>
            </g>
          )}

          {useSolentCorridor && (
            <g>
              <line
                x1="128"
                y1="196"
                x2="344"
                y2="68"
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeDasharray="4 2"
              />
              <circle cx="128" cy="196" r="4" fill="#F59E0B" stroke="#090A0D" strokeWidth="1" />
              <text x="135" y="200" fill="#F8FAFC" fontSize="7.5" fontWeight="700">
                ISLE OF WIGHT (N SHORE)
              </text>
              <circle cx="344" cy="68" r="4" fill="#22C55E" stroke="#090A0D" strokeWidth="1" />
              <text x="351" y="71" fill="#22C55E" fontSize="7.5" fontWeight="700">
                PORT SOLENT
              </text>
            </g>
          )}

          {showOpenSeaMap && (
            <g>
              <path
                d="M 0 190 Q 100 170 190 192 T 370 182 Q 430 174 480 190 L 480 256 L 0 256 Z"
                fill={night ? '#1A1106' : '#0F2942'}
                fillOpacity={osmAllFailed ? '0.68' : '0.24'}
                stroke={night ? '#D97706' : '#0EA5E9'}
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              {osmAllFailed && (
                <g>
                  <circle cx="168" cy="148" r="4" fill="#22C55E" stroke="#090A0D" strokeWidth="1" />
                  <line x1="168" y1="148" x2="168" y2="138" stroke="#22C55E" strokeWidth="1.2" />
                  <text x="175" y="145" fill="#22C55E" fontSize="7" fontWeight="700">
                    OSM·BUOY
                  </text>
                </g>
              )}
              <text x="8" y="248" fill={night ? '#F59E0B' : '#38BDF8'} fontSize="7.5" fontWeight="700">
                4×4 TILES · N{viewBounds.north.toFixed(2)}..S{viewBounds.south.toFixed(2)} · SAF {safetyDepth}m · UKC {ukcLabel}
              </text>
            </g>
          )}

          {showMetOffice && (
            <g>
              {effPrecip > 0 && (
                <ellipse
                  cx="295"
                  cy="108"
                  rx="48"
                  ry="24"
                  fill="#38BDF8"
                  fillOpacity="0.16"
                  stroke="#38BDF8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}
              <line
                x1="398"
                y1="58"
                x2={windEndX.toFixed(1)}
                y2={windEndY.toFixed(1)}
                stroke="#F59E0B"
                strokeWidth="1.6"
              />
              <circle cx="398" cy="58" r="3" fill="#F59E0B" />
              <rect
                x="332"
                y="14"
                width="140"
                height="28"
                rx="4"
                fill="#090A0D"
                fillOpacity="0.88"
                stroke="#F59E0B"
                strokeOpacity="0.6"
                strokeWidth="0.8"
              />
              <text x="338" y="25" fill="#F59E0B" fontSize="7" fontWeight="700">
                MET OFFICE · {moData?.sourceLabel ?? 'SOLENT / WIGHT'}
              </text>
              <text x="338" y="36" fill="#F8FAFC" fontSize="7" fontWeight="700">
                WND {effWindKn.toFixed(0)}G{effGustKn.toFixed(0)}k · {effBaroHpa.toFixed(1)}hPa ({effBaro3h})
              </text>
            </g>
          )}

          <circle cx="240" cy="128" r="38" fill="none" stroke={ringStroke} strokeOpacity="0.3" strokeWidth="0.8" />
          <circle
            cx="240"
            cy="128"
            r="76"
            fill="none"
            stroke={ringStroke}
            strokeOpacity="0.22"
            strokeWidth="0.8"
            strokeDasharray="3 3"
          />

          <line
            x1="240"
            y1="128"
            x2={hdgX.toFixed(1)}
            y2={hdgY.toFixed(1)}
            stroke="#38BDF8"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />

          <line
            x1="240"
            y1="128"
            x2={cogX.toFixed(1)}
            y2={cogY.toFixed(1)}
            stroke="#22C55E"
            strokeWidth="2.2"
          />

          <line
            x1="240"
            y1="128"
            x2={wpX.toFixed(1)}
            y2={wpY.toFixed(1)}
            stroke="#F59E0B"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />

          <polygon
            points={`${wpX.toFixed(1)},${(wpY - 6).toFixed(1)} ${(wpX + 5.5).toFixed(1)},${wpY.toFixed(1)} ${wpX.toFixed(1)},${(wpY + 6).toFixed(1)} ${(wpX - 5.5).toFixed(1)},${wpY.toFixed(1)}`}
            fill="#F59E0B"
            stroke="#090A0D"
            strokeWidth="1"
          />
          <text x={(wpX + 8).toFixed(1)} y={(wpY + 3).toFixed(1)} fill="#F8FAFC" fontSize="8" fontWeight="700">
            {telemetry.wpLabel} ({telemetry.wpNm.toFixed(1)}nm)
          </text>

          <circle cx="240" cy="128" r="5" fill="#F8FAFC" stroke="#090A0D" strokeWidth="1.5" />
          <text x="249" y="124" fill="#22C55E" fontSize="8" fontWeight="700">
            COG {cogPad}°
          </text>
          <text x="249" y="135" fill="#38BDF8" fontSize="7.5" fontWeight="700">
            HDG {hdgPad}°
          </text>
        </svg>
      </div>

      <div
        className={`flex h-6 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[#F59E0B]/30 bg-[#0D0E12] px-2 text-[9.5px] font-bold whitespace-nowrap ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        <span className="truncate">{telemetryStatus}</span>
        <span className="shrink-0 text-[#38BDF8]">
          4×4 · KAP:{showKapDemo ? `${kapCandidateTiles.length}/${tiles.length}` : 'OFF'}
          {manifestLoaded ? '(M:OK)' : '(M:DEF)'} ·{' '}
          {showOpenSeaMap ? (osmAllFailed ? 'OSM:CHART' : 'OSM:ON') : 'OSM:OFF'} ·{' '}
          {showSatellite ? (satAllFailed ? 'SAT:SYNTH' : 'SAT:ON') : 'SAT:OFF'} ·{' '}
          {showMetOffice ? (moData?.tileUrlTemplate ? 'MO:TILE+DATA' : 'MO:DATA') : 'MO:OFF'}
        </span>
      </div>
    </div>
  );
}

export type ChartProps = DemoChartTilesProps;

export function Chart(props: ChartProps) {
  return <DemoChartTilesContainer {...props} />;
}

export default Chart;
