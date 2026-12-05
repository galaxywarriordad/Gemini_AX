import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {
  clampNum,
  computeSafetyDepthM,
  computeUkcM,
  DEFAULT_GUST_KN,
  cycleChartOrientation,
  DEFAULT_COG_DEG,
  DEFAULT_DEPTH_M,
  DEFAULT_HDG_DEG,
  DEFAULT_SOG_KN,
  normalizeChartOrientation,
  safeNum,
} from '@/lib/marineMath';
import type { NavProfile, TelemetryState } from '@/types/marineUi';
import {
  loadRootLayerManifest,
  MbtilesSliceManager,
  type LoadedLayerManifest,
  type ResolvedTileResult,
} from './mbtilesSliceLoader';

export interface DemoChartTilesProps {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}

export interface ChartProps {
  telemetry: TelemetryState;
  navProfile: NavProfile;
  onUpdateNavProfile?: (patch: Partial<NavProfile>) => void;
  onOpenOpenCpn?: () => void;
  night?: boolean;
  telemetryStatus?: string;
  staleFeed?: boolean;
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

type LayerMode = 'osm' | 'charts' | 'aerial';

interface TileCoord {
  x: number;
  y: number;
  z: number;
  leftPx: number;
  topPx: number;
  widthPx: number;
  heightPx: number;
}

interface MapPanOffset {
  dLat: number;
  dLon: number;
}

const SOLENT_DEFAULT_CENTER = {
  lat: 50.802,
  lon: -1.135,
};

const LIVE_ZOOM_STEPS = [10, 12, 14, 16, 18] as const;
type LiveZoomLevel = (typeof LIVE_ZOOM_STEPS)[number];

const ZOOM_TO_SCALE_LABEL: Record<LiveZoomLevel, string> = {
  10: '1:250,000',
  12: '1:50,000',
  14: '1:12,000',
  16: '1:4,000',
  18: '1:1,500',
};

const GRID_COLS = 4;
const GRID_ROWS = 4;

const LAYER_MANIFEST_URLS: Record<LayerMode, string> = {
  osm: './OSM/manifest.json',
  charts: './charts/manifest.json',
  aerial: './aerial/manifest.json',
};

const LAYER_BASE_DIRS: Record<LayerMode, string> = {
  osm: './OSM/',
  charts: './charts/',
  aerial: './aerial/',
};

const SQL_WASM_URL = './sql-wasm.wasm';

function snapToLiveZoom(z: number): LiveZoomLevel {
  let closest: LiveZoomLevel = LIVE_ZOOM_STEPS[1];
  let bestDiff = Math.abs(z - closest);
  for (const step of LIVE_ZOOM_STEPS) {
    const diff = Math.abs(z - step);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = step;
    }
  }
  return closest;
}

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
  width: number,
  height: number,
  cols = GRID_COLS,
  rows = GRID_ROWS
): TileCoord[] {
  const clampedLat = clampNum(lat, -85.0511, 85.0511);
  const { xFloat, yFloat, n } = latLonToTileFloat(clampedLat, lon, zoom);

  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const tileW = safeW / cols;
  const tileH = safeH / rows;

  const topLeftXFloat = xFloat - safeW / (2 * tileW);
  const topLeftYFloat = yFloat - safeH / (2 * tileH);

  const startX = Math.floor(topLeftXFloat);
  const startY = Math.floor(topLeftYFloat);

  const endX = Math.floor(topLeftXFloat + safeW / tileW - 1e-6);
  const endY = Math.floor(topLeftYFloat + safeH / tileH - 1e-6);

  const tiles: TileCoord[] = [];
  for (let rawY = startY; rawY <= endY; rawY++) {
    if (rawY < 0 || rawY >= n) continue;
    const topPx = (rawY - topLeftYFloat) * tileH;
    const nextTopPx = (rawY + 1 - topLeftYFloat) * tileH;
    const heightPx = Math.max(0.5, nextTopPx - topPx);

    for (let rawX = startX; rawX <= endX; rawX++) {
      const leftPx = (rawX - topLeftXFloat) * tileW;
      const nextLeftPx = (rawX + 1 - topLeftXFloat) * tileW;
      const widthPx = Math.max(0.5, nextLeftPx - leftPx);
      const wrappedX = ((rawX % n) + n) % n;

      tiles.push({
        x: wrappedX,
        y: rawY,
        z: zoom,
        leftPx,
        topPx,
        widthPx,
        heightPx,
      });
    }
  }
  return tiles;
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
  const south =
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * (t.y + 1)) / n))) * 180) / Math.PI;
  const bbox3857 = [
    (west * 20037508.34) / 180,
    (Math.log(Math.tan(((90 + south) * Math.PI) / 360)) / (Math.PI / 180)) *
      111319.49079327358,
    (east * 20037508.34) / 180,
    (Math.log(Math.tan(((90 + north) * Math.PI) / 360)) / (Math.PI / 180)) *
      111319.49079327358,
  ].join(',');

  return template
    .replaceAll('{z}', String(t.z))
    .replaceAll('{x}', String(t.x))
    .replaceAll('{y}', String(t.y))
    .replaceAll('{-y}', String(n - 1 - t.y))
    .replaceAll('{lat}', lat.toFixed(5))
    .replaceAll('{lon}', lon.toFixed(5))
    .replaceAll('{bbox3857}', bbox3857)
    .replaceAll(
      '{bbox4326}',
      `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`
    );
}

function MbtilesCropTile({
  tile,
  resolved,
  opacityClass = 'opacity-95',
}: {
  tile: TileCoord;
  resolved: ResolvedTileResult;
  opacityClass?: string;
}) {
  if (!resolved.crop) {
    return (
      <img
        src={resolved.url}
        alt=""
        draggable={false}
        decoding="async"
        style={{
          position: 'absolute',
          left: `${tile.leftPx}px`,
          top: `${tile.topPx}px`,
          width: `${tile.widthPx + 0.5}px`,
          height: `${tile.heightPx + 0.5}px`,
          transform: 'translateZ(0)',
        }}
        className={`pointer-events-none object-fill ${opacityClass}`}
      />
    );
  }

  const { u0, v0, u1, v1 } = resolved.crop;
  const spanU = Math.max(1e-6, u1 - u0);
  const spanV = Math.max(1e-6, v1 - v0);
  const scaleX = 1 / spanU;
  const scaleY = 1 / spanV;
  const innerLeftPx = -(u0 * scaleX * tile.widthPx);
  const innerTopPx = -(v0 * scaleY * tile.heightPx);
  const innerWidthPx = scaleX * tile.widthPx;
  const innerHeightPx = scaleY * tile.heightPx;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${tile.leftPx}px`,
        top: `${tile.topPx}px`,
        width: `${tile.widthPx + 0.5}px`,
        height: `${tile.heightPx + 0.5}px`,
        overflow: 'hidden',
        transform: 'translateZ(0)',
      }}
      className={`pointer-events-none ${opacityClass}`}
    >
      <img
        src={resolved.url}
        alt=""
        draggable={false}
        decoding="async"
        style={{
          position: 'absolute',
          left: `${innerLeftPx}px`,
          top: `${innerTopPx}px`,
          width: `${innerWidthPx}px`,
          height: `${innerHeightPx}px`,
          maxWidth: 'none',
        }}
        className="pointer-events-none object-fill"
      />
    </div>
  );
}

export function DemoChartTilesContainer({
  night,
  staleFeed,
  navProfile,
  telemetry,
  onUpdateNavProfile,
  onOpenOpenCpn,
}: DemoChartTilesProps & {
  onUpdateNavProfile?: (patch: Partial<NavProfile>) => void;
  onOpenOpenCpn?: () => void;
}) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingPanRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const failedUrlsRef = useRef<Set<string>>(new Set());
  const managersRef = useRef<Partial<Record<LayerMode, MbtilesSliceManager>>>({});

  const getManager = useCallback((mode: LayerMode): MbtilesSliceManager => {
    if (!managersRef.current[mode]) {
      managersRef.current[mode] = new MbtilesSliceManager({
        baseDirUrl: LAYER_BASE_DIRS[mode],
        wasmUrl: SQL_WASM_URL,
        maxOpenDbs: 8,
        maxCachedUrls: 512,
        includeOceanFallback: false,
        allowedZooms: [...LIVE_ZOOM_STEPS],
      });
    }
    return managersRef.current[mode]!;
  }, []);

  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 420,
  });
  const [activeLayer, setActiveLayer] = useState<LayerMode>('osm');
  const [activeZoom, setActiveZoom] = useState<LiveZoomLevel>(12);
  const [manifests, setManifests] = useState<
    Partial<Record<LayerMode, LoadedLayerManifest>>
  >({});
  const [resolvedTiles, setResolvedTiles] = useState<
    Record<string, ResolvedTileResult>
  >({});
  const [showMetOffice, setShowMetOffice] = useState<boolean>(true);
  const [panOffset, setPanOffset] = useState<MapPanOffset>({ dLat: 0, dLon: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [errorTick, setErrorTick] = useState<number>(0);

  const orientation = normalizeChartOrientation(navProfile?.orientation, 'North-Up');

  const selectLayer = useCallback(
    (mode: LayerMode) => {
      setActiveLayer(mode);
      setResolvedTiles({});
      setPanOffset({ dLat: 0, dLon: 0 });
      const loaded = manifests[mode];
      if (loaded) {
        setActiveZoom(snapToLiveZoom(loaded.defaultZoom));
      } else {
        setActiveZoom(12);
      }
    },
    [manifests]
  );

  const stepZoom = useCallback((deltaIndex: -1 | 1) => {
    setActiveZoom((prev) => {
      const idx = LIVE_ZOOM_STEPS.indexOf(prev);
      const currentIdx = idx >= 0 ? idx : 1;
      const nextIdx = Math.max(
        0,
        Math.min(LIVE_ZOOM_STEPS.length - 1, currentIdx + deltaIndex)
      );
      return LIVE_ZOOM_STEPS[nextIdx];
    });
  }, []);

  const markUrlFailed = useCallback((url: string | null | undefined) => {
    if (!url || failedUrlsRef.current.has(url)) return;
    failedUrlsRef.current.add(url);
    setErrorTick((n) => n + 1);
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize((prev) =>
          Math.abs(prev.width - rect.width) < 0.5 &&
          Math.abs(prev.height - rect.height) < 0.5
            ? prev
            : { width: rect.width, height: rect.height }
        );
      }
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const modes: LayerMode[] = ['osm', 'charts', 'aerial'];

    Promise.all(
      modes.map(async (mode) => {
        const loaded = await loadRootLayerManifest(
          LAYER_MANIFEST_URLS[mode],
          controller.signal,
          false
        );
        if (loaded && !controller.signal.aborted) {
          getManager(mode).setRootManifest(loaded);
        }
        return [mode, loaded] as const;
      })
    ).then((pairs) => {
      if (controller.signal.aborted) return;
      const next: Partial<Record<LayerMode, LoadedLayerManifest>> = {};
      for (const [m, info] of pairs) {
        if (info) next[m] = info;
      }
      setManifests(next);
      if (next.osm) {
        setActiveZoom(snapToLiveZoom(next.osm.defaultZoom));
      }
    });

    return () => {
      controller.abort();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      Object.values(managersRef.current).forEach((mgr) => mgr?.dispose());
      managersRef.current = {};
    };
  }, [getManager]);

  const moData: MetOfficeOverlayData | undefined = (
    telemetry as TelemetryState & { metOffice?: MetOfficeOverlayData }
  ).metOffice;

  const telLat = safeNum(telemetry?.latDeg, SOLENT_DEFAULT_CENTER.lat);
  const telLon = safeNum(telemetry?.lonDeg, SOLENT_DEFAULT_CENTER.lon);
  const telCog = safeNum(telemetry?.cogDeg, DEFAULT_COG_DEG);
  const telHdg = safeNum(telemetry?.hdgDeg, DEFAULT_HDG_DEG);
  const telSog = safeNum(telemetry?.sogKn, DEFAULT_SOG_KN);
  const telDepth = safeNum(telemetry?.depthM, DEFAULT_DEPTH_M);
  const telWpBearing = safeNum(telemetry?.wpBearingDeg, 195);
  const telWpNm = safeNum(telemetry?.wpNm, 3.4);

  const effWindKn = safeNum(moData?.windKn ?? telemetry?.windKn, 16.0);
  const effGustKn = safeNum(moData?.gustKn ?? telemetry?.gustKn, DEFAULT_GUST_KN);
  const effWindDir = safeNum(moData?.windDirDeg ?? telemetry?.windAngleDeg, 225);
  const effBaroHpa = safeNum(moData?.pressureHpa ?? telemetry?.baroHpa, 1016);
  const effBaro3h = String(moData?.pressureDelta3h ?? telemetry?.baroTrend ?? '0.0');
  const effPrecip = safeNum(moData?.precipMmHr, 0);
  const moSourceLabel = moData?.sourceLabel || 'MET OFFICE - SOLENT / WIGHT';
  const moTemplate = moData?.tileUrlTemplate ?? null;

  const activeLat = clampNum(telLat + panOffset.dLat, -85, 85);
  const activeLon = clampNum(telLon + panOffset.dLon, -180, 180);

  const tiles = useMemo(
    () =>
      computeTileGrid(
        activeLat,
        activeLon,
        activeZoom,
        canvasSize.width,
        canvasSize.height,
        GRID_COLS,
        GRID_ROWS
      ),
    [activeLat, activeLon, activeZoom, canvasSize.width, canvasSize.height]
  );

  const viewBounds = useMemo(() => {
    const { xFloat, yFloat } = latLonToTileFloat(activeLat, activeLon, activeZoom);
    const tileW = Math.max(1, canvasSize.width / GRID_COLS);
    const tileH = Math.max(1, canvasSize.height / GRID_ROWS);
    const halfCols = canvasSize.width / (2 * tileW);
    const halfRows = canvasSize.height / (2 * tileH);
    const nw = tileToLatLon(xFloat - halfCols, yFloat - halfRows, activeZoom);
    const se = tileToLatLon(xFloat + halfCols, yFloat + halfRows, activeZoom);
    return {
      north: nw.lat,
      south: se.lat,
      west: nw.lon,
      east: se.lon,
    };
  }, [activeLat, activeLon, activeZoom, canvasSize.width, canvasSize.height]);

  const layerManifestReady = Boolean(manifests[activeLayer]);

  useEffect(() => {
    if (!layerManifestReady || !tiles.length) {
      setResolvedTiles({});
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const mgr = getManager(activeLayer);
    const fallbackDepth = activeZoom === 18 ? 1 : 2;

    Promise.all(
      tiles.map(async (t) => {
        const key = `${t.z}-${t.x}-${t.y}`;
        const res = await mgr.getTileResult(
          { z: t.z, x: t.x, y: t.y },
          viewBounds,
          fallbackDepth,
          controller.signal
        );
        return [key, res] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, ResolvedTileResult> = {};
      for (const [k, r] of entries) {
        if (r) next[k] = r;
      }
      setResolvedTiles(next);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeLayer, activeZoom, layerManifestReady, tiles, viewBounds, getManager]);

  const renderedTileCount = useMemo(
    () =>
      tiles.reduce((acc, t) => acc + (resolvedTiles[`${t.z}-${t.x}-${t.y}`] ? 1 : 0), 0),
    [tiles, resolvedTiles]
  );

  const safetyDepthNum = computeSafetyDepthM(navProfile);
  const safetyDepth = safetyDepthNum.toFixed(1);
  const ukcNum = computeUkcM(telDepth, navProfile?.draftM, navProfile?.bufferM) ?? (telDepth - safetyDepthNum);
  const ukcLabel = `${ukcNum >= 0 ? '+' : ''}${ukcNum.toFixed(1)}m`;
  const cogPad = String(Math.round(telCog)).padStart(3, '0');
  const hdgPad = String(Math.round(telHdg)).padStart(3, '0');
  const scaleLabel = ZOOM_TO_SCALE_LABEL[activeZoom];

  const latDeg = Math.abs(activeLat).toFixed(4);
  const latHem = activeLat >= 0 ? 'N' : 'S';
  const lonDeg = Math.abs(activeLon).toFixed(4);
  const lonHem = activeLon >= 0 ? 'E' : 'W';

  const cogRad = ((telCog - 90) * Math.PI) / 180;
  const hdgRad = ((telHdg - 90) * Math.PI) / 180;
  const wpRad = ((telWpBearing - 90) * Math.PI) / 180;
  const wpDistNorm = clampNum(telWpNm / 8, 0.2, 1.15);

  const cogX = 240 + Math.cos(cogRad) * 92;
  const cogY = 128 + Math.sin(cogRad) * 92;
  const hdgX = 240 + Math.cos(hdgRad) * 76;
  const hdgY = 128 + Math.sin(hdgRad) * 76;
  const wpX = 240 + Math.cos(wpRad) * wpDistNorm * 76;
  const wpY = 128 + Math.sin(wpRad) * wpDistNorm * 76;

  const windRad = ((effWindDir + 90) * Math.PI) / 180;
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
    setDragStart({ x: e.clientX, y: e.clientY });
    pendingPanRef.current.dx += dx;
    pendingPanRef.current.dy += dy;

    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const accDx = pendingPanRef.current.dx;
      const accDy = pendingPanRef.current.dy;
      pendingPanRef.current.dx = 0;
      pendingPanRef.current.dy = 0;
      if (Math.abs(accDx) < 1 && Math.abs(accDy) < 1) return;

      const tilePxW = Math.max(1, canvasSize.width / GRID_COLS);
      const tilePxH = Math.max(1, canvasSize.height / GRID_ROWS);
      const { xFloat, yFloat } = latLonToTileFloat(activeLat, activeLon, activeZoom);
      const nextPos = tileToLatLon(
        xFloat - accDx / tilePxW,
        yFloat - accDy / tilePxH,
        activeZoom
      );

      setPanOffset((prev) => ({
        dLat: clampNum(prev.dLat + (nextPos.lat - activeLat), -15, 15),
        dLon: clampNum(prev.dLon + (nextPos.lon - activeLon), -25, 25),
      }));
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const handleReset = () => {
    void errorTick;
    failedUrlsRef.current.clear();
    setErrorTick((n) => n + 1);
    setPanOffset({ dLat: 0, dLon: 0 });
    selectLayer('osm');
  };

  const canZoomOut = LIVE_ZOOM_STEPS.indexOf(activeZoom) > 0;
  const canZoomIn =
    LIVE_ZOOM_STEPS.indexOf(activeZoom) < LIVE_ZOOM_STEPS.length - 1;

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#F59E0B]/40 ${surfaceBg} select-none`}
    >
      <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-1 border-b border-[#F59E0B]/30 bg-[#090A0D]/95 px-2 py-1 font-mono text-[9.5px]">
        <div className="flex flex-wrap items-center gap-1">
          <span className="rounded bg-[#1E293B] px-1.5 py-0.5 font-bold text-[#38BDF8]">
            4x4 MAP
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateNavProfile?.({
                orientation: cycleChartOrientation(orientation),
              })
            }
            className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-bold text-[#38BDF8]"
          >
            {orientation.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => selectLayer('osm')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              activeLayer === 'osm'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            OSM
          </button>
          <button
            type="button"
            onClick={() => selectLayer('charts')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              activeLayer === 'charts'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Charts
          </button>
          <button
            type="button"
            onClick={() => selectLayer('aerial')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              activeLayer === 'aerial'
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Aerial
          </button>
          <div className="inline-flex items-center gap-0.5 rounded border border-[#38BDF8]/40 bg-[#0B1926] px-0.5 py-0.5">
            <button
              type="button"
              disabled={!canZoomOut}
              onClick={() => stepZoom(-1)}
              aria-label="Zoom out"
              title="Zoom out"
              className="h-4 w-4 rounded bg-[#090A0D] text-[10px] font-bold leading-none text-[#38BDF8] hover:bg-[#1E293B] disabled:opacity-35"
            >
              -
            </button>
            <span
              data-testid="zoom-level-badge"
              className="px-1 text-[9px] font-bold text-[#FBBF24]"
            >
              Z{activeZoom}
            </span>
            <button
              type="button"
              disabled={!canZoomIn}
              onClick={() => stepZoom(1)}
              aria-label="Zoom in"
              title="Zoom in"
              className="h-4 w-4 rounded bg-[#090A0D] text-[10px] font-bold leading-none text-[#38BDF8] hover:bg-[#1E293B] disabled:opacity-35"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowMetOffice((v) => !v)}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              showMetOffice
                ? 'border-[#F59E0B] bg-[#261B0A] text-[#FBBF24]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            MetOffice
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-1.5 py-0.5 text-[#F59E0B]"
          >
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[9px] text-[#F8FAFC]">
          <span>
            COG <b className="text-[#22C55E]">{cogPad}</b>
          </span>
          <span>
            SOG <b className="text-[#38BDF8]">{telSog.toFixed(1)}k</b>
          </span>
          <span>
            HDG <b>{hdgPad}</b>
          </span>
          <span>
            UKC <b className="text-[#22C55E]">{ukcLabel}</b>
          </span>
          <span>HURST N (4.3nm)</span>
          {onOpenOpenCpn && (
            <button
              type="button"
              onClick={onOpenOpenCpn}
              className="rounded border border-[#38BDF8]/40 bg-[#0B1926] px-1.5 py-0.5 text-[#38BDF8]"
            >
              OpenCPN
            </button>
          )}
        </div>
      </div>

      <div
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative h-full min-h-0 flex-1 w-full cursor-grab overflow-hidden bg-[#152232] active:cursor-grabbing"
      >
        <div
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{
            background:
              'radial-gradient(circle at 55% 48%, #29415c 0%, #1c2f44 58%, #152232 100%)',
          }}
        />

        <div className="pointer-events-none absolute inset-0 h-full w-full">
          {tiles.map((t) => {
            const k = `${t.z}-${t.x}-${t.y}`;
            const resolved = resolvedTiles[k];
            if (!resolved) return null;
            return (
              <MbtilesCropTile
                key={`${activeLayer}-${k}`}
                tile={t}
                resolved={resolved}
                opacityClass="opacity-95"
              />
            );
          })}

          {showMetOffice &&
            moTemplate &&
            tiles.map((t) => {
              const k = `${t.z}-${t.x}-${t.y}`;
              const url = buildMetOfficeTileUrl(moTemplate, t, activeLat, activeLon);
              if (!url) return null;
              const failed = failedUrlsRef.current.has(url);
              return (
                <img
                  key={`mo-${k}`}
                  src={url}
                  alt=""
                  draggable={false}
                  decoding="async"
                  onError={() => markUrlFailed(url)}
                  style={{
                    position: 'absolute',
                    left: `${t.leftPx}px`,
                    top: `${t.topPx}px`,
                    width: `${t.widthPx + 0.5}px`,
                    height: `${t.heightPx + 0.5}px`,
                    display: failed ? 'none' : 'block',
                    transform: 'translateZ(0)',
                  }}
                  className="pointer-events-none object-fill opacity-60"
                />
              );
            })}
        </div>

        <svg
          viewBox="0 0 480 256"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line x1="120" y1="0" x2="120" y2="256" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />
          <line x1="240" y1="0" x2="240" y2="256" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />
          <line x1="360" y1="0" x2="360" y2="256" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />
          <line x1="0" y1="64" x2="480" y2="64" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />
          <line x1="0" y1="128" x2="480" y2="128" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />
          <line x1="0" y1="192" x2="480" y2="192" stroke={gridStroke} strokeWidth="0.7" opacity="0.55" />

          <path
            d="M 48 196 Q 160 174, 270 186 T 448 180"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.85"
          />

          <circle cx="240" cy="128" r="44" fill="none" stroke={ringStroke} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.65" />
          <circle cx="240" cy="128" r="84" fill="none" stroke={ringStroke} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.45" />

          <polyline
            fill="none"
            stroke="#22C55E"
            strokeWidth="2.4"
            points="92,190 175,156 240,128 335,88 395,74"
          />

          <circle cx="175" cy="156" r="3.5" fill="#F59E0B" stroke="#090A0D" strokeWidth="1" />
          <circle cx="335" cy="88" r="3.5" fill="#22C55E" stroke="#090A0D" strokeWidth="1" />

          <line x1="240" y1="128" x2={cogX} y2={cogY} stroke="#22C55E" strokeWidth="1.8" />
          <line x1="240" y1="128" x2={hdgX} y2={hdgY} stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="240" y1="128" x2={wpX} y2={wpY} stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="2 2" />

          <circle cx="398" cy="58" r="16" fill="#090A0D" fillOpacity="0.7" stroke="#38BDF8" strokeWidth="1" />
          <line x1="398" y1="58" x2={windEndX} y2={windEndY} stroke="#FBBF24" strokeWidth="2" />

          <circle cx="240" cy="128" r="5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="rounded border border-[#F59E0B]/70 bg-[#261B0A]/95 px-2 py-0.5 font-mono text-[8.5px] font-bold text-[#FBBF24]">
            UI PREVIEW ONLY — NOT FOR NAVIGATION
          </span>
          <span className="rounded border border-[#38BDF8]/80 bg-[#090A0D]/95 px-2 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]">
            Z: {activeZoom} ({scaleLabel})
          </span>
        </div>

        {showMetOffice && (
          <div className="pointer-events-none absolute right-2.5 top-2.5 rounded border border-[#38BDF8]/50 bg-[#090A0D]/90 px-2.5 py-1.5 font-mono text-[9px] text-[#F8FAFC]">
            <div className="font-bold text-[#38BDF8]">{moSourceLabel}</div>
            <div className="text-[#CBD5E1]">
              WND {Math.round(effWindKn)}G{Math.round(effGustKn)}k - {effBaroHpa.toFixed(1)}hPa (
              {effBaro3h})
              {effPrecip > 0 ? ` - ${effPrecip.toFixed(1)}mm/h` : ''}
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute right-12 top-16 rounded border border-[#22C55E]/60 bg-[#09150E]/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#22C55E]">
          PORT: SOLENT
        </div>
        <div className="pointer-events-none absolute left-[45%] top-[55%] rounded border border-[#F59E0B]/60 bg-[#090A0D]/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#FBBF24]">
          HURST N (4.3nm)
        </div>
        <div className="pointer-events-none absolute left-[24%] bottom-8 rounded border border-[#F59E0B]/50 bg-[#090A0D]/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#F8FAFC]">
          ISLE OF WIGHT (N SHORE)
        </div>

        {staleFeed && (
          <div className="pointer-events-none absolute left-2.5 top-9 rounded border border-[#EF4444] bg-[#2A0B0E]/95 px-2 py-0.5 font-mono text-[9px] font-bold text-[#FCA5A5]">
            STALE CHART/GNSS WATCHDOG
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/30 bg-[#090A0D]/95 px-2.5 py-1 font-mono text-[8.5px]">
          <span className="text-[#38BDF8]">
            4x4 TILES - Z:{activeZoom} - {latDeg}
            {latHem} {lonDeg}
            {lonHem} - {viewBounds.north.toFixed(2)}..{viewBounds.south.toFixed(2)} - SAF{' '}
            {safetyDepth}m - UKC {ukcLabel} - {scaleLabel}
          </span>
          <span className="text-[#CBD5E1]">
            LAYER:{activeLayer.toUpperCase()} - Z:{activeZoom} - TILES:{renderedTileCount}/
            {tiles.length} - {layerManifestReady ? 'M:OK' : 'M:NO_MANIFEST'} - MO:
            {showMetOffice ? 'DATA' : 'OFF'}
          </span>
        </div>
      </div>
    </div>
  );
}

export function Chart(props: ChartProps) {
  return (
    <DemoChartTilesContainer
      night={props.night ?? true}
      telemetryStatus={props.telemetryStatus ?? 'UDP NMEA - SIM TICK'}
      staleFeed={props.staleFeed ?? false}
      navProfile={props.navProfile}
      telemetry={props.telemetry}
      onUpdateNavProfile={props.onUpdateNavProfile}
      onOpenOpenCpn={props.onOpenOpenCpn}
    />
  );
}

export default Chart;
