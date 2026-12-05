import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import type { NavProfile, TelemetryState } from '@/types/marineUi';
import {
  DEFAULT_KAP_DEMO_MANIFEST,
  KAP_DEMO_MANIFEST_URL,
  loadKapDemoManifest,
  parseKapTileEntry,
  type KapDemoManifest,
  type KapZoomIndexEntry,
  type ParsedKapTileEntry,
} from './kapDemoManifest';
import {
  loadMbtilesManifest,
  MbtilesSliceManager,
  type ResolvedTileResult,
} from './mbtilesSliceLoader';

export type { KapDemoManifest, KapZoomIndexEntry };
export { DEFAULT_KAP_DEMO_MANIFEST, KAP_DEMO_MANIFEST_URL };

export type ChartLayerMode = 'solent' | 'channel' | 'satellite' | 'kap' | 'none';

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

interface TileCoord {
  x: number;
  y: number;
  z: number;
  leftPx: number;
  topPx: number;
  widthPx: number;
  heightPx: number;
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

const GRID_COLS = 4;
const GRID_ROWS = 4;

const SATELLITE_TILE_TEMPLATE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SOLENT_MANIFEST_URL = './charts/charts_manifest.json';
const SOLENT_BASE_DIR_URL = './charts/';
const CHANNEL_MANIFEST_URL = './OSM/charts_manifest.json';
const CHANNEL_BASE_DIR_URL = './OSM/';
const SQL_WASM_URL = './sql-wasm.wasm';

function safeNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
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
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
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
    const topPx = Math.round((rawY - topLeftYFloat) * tileH);
    const nextTopPx = Math.round((rawY + 1 - topLeftYFloat) * tileH);
    const heightPx = Math.max(1, nextTopPx - topPx);

    for (let rawX = startX; rawX <= endX; rawX++) {
      const leftPx = Math.round((rawX - topLeftXFloat) * tileW);
      const nextLeftPx = Math.round((rawX + 1 - topLeftXFloat) * tileW);
      const widthPx = Math.max(1, nextLeftPx - leftPx);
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

function scaleToZoom(chartScaleK: number): number {
  const denom = Math.max(1000, chartScaleK);
  if (denom <= 5000) return 15;
  if (denom <= 12000) return 14;
  if (denom <= 25000) return 13;
  if (denom <= 50000) return 12;
  if (denom <= 100000) return 11;
  if (denom <= 250000) return 10;
  return 8;
}

function buildTileUrl(template: string, t: TileCoord): string {
  const n = Math.pow(2, t.z);
  return template
    .replaceAll('{z}', String(t.z))
    .replaceAll('{x}', String(t.x))
    .replaceAll('{y}', String(t.y))
    .replaceAll('{-y}', String(n - 1 - t.y));
}

function buildKapEntryUrl(template: string, entry: ParsedKapTileEntry): string {
  const n = Math.pow(2, entry.z);
  return template
    .replaceAll('{file}', entry.fileName)
    .replaceAll('{raw}', entry.raw)
    .replaceAll('{z}', String(entry.z))
    .replaceAll('{x}', String(entry.x))
    .replaceAll('{y}', String(entry.y))
    .replaceAll('{-y}', String(n - 1 - entry.y));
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
  opacityClass = 'opacity-100',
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
          width: `${tile.widthPx}px`,
          height: `${tile.heightPx}px`,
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
        width: `${tile.widthPx}px`,
        height: `${tile.heightPx}px`,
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
  const solentManagerRef = useRef<MbtilesSliceManager | null>(null);
  const channelManagerRef = useRef<MbtilesSliceManager | null>(null);

  if (!solentManagerRef.current) {
    solentManagerRef.current = new MbtilesSliceManager(
      SOLENT_BASE_DIR_URL,
      SQL_WASM_URL
    );
  }
  if (!channelManagerRef.current) {
    channelManagerRef.current = new MbtilesSliceManager(
      CHANNEL_BASE_DIR_URL,
      SQL_WASM_URL
    );
  }

  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 420,
  });
  const [activeLayer, setActiveLayer] = useState<ChartLayerMode>('solent');
  const [manifest, setManifest] = useState<KapDemoManifest>(DEFAULT_KAP_DEMO_MANIFEST);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [solentManifestReady, setSolentManifestReady] = useState(false);
  const [channelManifestReady, setChannelManifestReady] = useState(false);
  const [mbtTileResults, setMbtTileResults] = useState<
    Record<string, ResolvedTileResult>
  >({});
  const [showMetOffice, setShowMetOffice] = useState(true);
  const [useSolentCorridor, setUseSolentCorridor] = useState(true);
  const [mapOffset, setMapOffset] = useState<MapOffset>({
    dLat: 0,
    dLon: 0,
    zoomOffset: 0,
  });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [errorTick, setErrorTick] = useState(0);

  const selectExclusiveLayer = useCallback((mode: ChartLayerMode) => {
    setActiveLayer((prev) => (prev === mode ? 'none' : mode));
    setMbtTileResults({});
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
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW > 0 && nextH > 0) {
        setCanvasSize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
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
    loadKapDemoManifest(KAP_DEMO_MANIFEST_URL, controller.signal).then(
      ({ manifest: loaded, loaded: ok }) => {
        if (controller.signal.aborted) return;
        setManifest(loaded);
        setManifestLoaded(ok);
      }
    );
    return () => {
      controller.abort();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      loadMbtilesManifest(SOLENT_MANIFEST_URL, controller.signal),
      loadMbtilesManifest(CHANNEL_MANIFEST_URL, controller.signal),
    ]).then(([solentManifest, channelManifest]) => {
      if (controller.signal.aborted) return;
      solentManagerRef.current?.setManifest(solentManifest);
      channelManagerRef.current?.setManifest(channelManifest);
      setSolentManifestReady(
        Boolean(solentManifest && solentManifest.slices.length > 0)
      );
      setChannelManifestReady(
        Boolean(channelManifest && channelManifest.slices.length > 0)
      );
    });

    return () => {
      controller.abort();
      solentManagerRef.current?.dispose();
      channelManagerRef.current?.dispose();
      solentManagerRef.current = null;
      channelManagerRef.current = null;
    };
  }, []);

  const moData: MetOfficeOverlayData | undefined = (
    telemetry as TelemetryState & { metOffice?: MetOfficeOverlayData }
  ).metOffice;

  const telLat = safeNum(telemetry?.latDeg, SOLENT_DEFAULT_CENTER.lat);
  const telLon = safeNum(telemetry?.lonDeg, SOLENT_DEFAULT_CENTER.lon);
  const telScaleK = safeNum(telemetry?.chartScaleK, 100000);
  const telCog = safeNum(telemetry?.cogDeg, 242);
  const telHdg = safeNum(telemetry?.hdgDeg, 252);
  const telSog = safeNum(telemetry?.sogKn, 5.2);
  const telDepth = safeNum(telemetry?.depthM, 12.8);
  const telWpBearing = safeNum(telemetry?.wpBearingDeg, 195);
  const telWpNm = safeNum(telemetry?.wpNm, 3.4);

  const effWindKn = safeNum(moData?.windKn ?? telemetry?.windKn, 16.0);
  const effGustKn = safeNum(moData?.gustKn ?? telemetry?.gustKn, 21.0);
  const effWindDir = safeNum(moData?.windDirDeg ?? telemetry?.windAngleDeg, 225);
  const effBaroHpa = safeNum(moData?.pressureHpa ?? telemetry?.baroHpa, 1016);
  const effBaro3h = String(moData?.pressureDelta3h ?? telemetry?.baroTrend ?? '0.0');
  const effPrecip = safeNum(moData?.precipMmHr, 0);
  const moSourceLabel = moData?.sourceLabel || 'MET OFFICE - SOLENT / WIGHT';
  const moTemplate = moData?.tileUrlTemplate ?? null;

  const baseLat = useSolentCorridor ? SOLENT_DEFAULT_CENTER.lat : telLat;
  const baseLon = useSolentCorridor ? SOLENT_DEFAULT_CENTER.lon : telLon;
  const activeLat = Math.max(-85, Math.min(85, baseLat + mapOffset.dLat));
  const activeLon = Math.max(-180, Math.min(180, baseLon + mapOffset.dLon));

  const zoom = Math.max(
    8,
    Math.min(18, scaleToZoom(telScaleK) + mapOffset.zoomOffset)
  );

  const tiles = useMemo(
    () =>
      computeTileGrid(
        activeLat,
        activeLon,
        zoom,
        canvasSize.width,
        canvasSize.height,
        GRID_COLS,
        GRID_ROWS
      ),
    [activeLat, activeLon, zoom, canvasSize.width, canvasSize.height]
  );

  const exactKapByKey = useMemo(() => {
    const map = new Map<string, ParsedKapTileEntry>();
    for (const raw of manifest.availableTiles || []) {
      const parsed = parseKapTileEntry(raw);
      if (parsed && !map.has(parsed.key)) {
        map.set(parsed.key, parsed);
      }
    }
    return map;
  }, [manifest.availableTiles]);

  const viewBounds = useMemo(() => {
    const { xFloat, yFloat } = latLonToTileFloat(activeLat, activeLon, zoom);
    const tileW = Math.max(1, canvasSize.width / GRID_COLS);
    const tileH = Math.max(1, canvasSize.height / GRID_ROWS);
    const halfCols = canvasSize.width / (2 * tileW);
    const halfRows = canvasSize.height / (2 * tileH);
    const nw = tileToLatLon(xFloat - halfCols, yFloat - halfRows, zoom);
    const se = tileToLatLon(xFloat + halfCols, yFloat + halfRows, zoom);
    return {
      north: nw.lat,
      south: se.lat,
      west: nw.lon,
      east: se.lon,
    };
  }, [activeLat, activeLon, zoom, canvasSize.width, canvasSize.height]);

  const activeMbtManager = useMemo(() => {
    if (activeLayer === 'solent' && solentManifestReady) {
      return solentManagerRef.current;
    }
    if (activeLayer === 'channel' && channelManifestReady) {
      return channelManagerRef.current;
    }
    return null;
  }, [activeLayer, solentManifestReady, channelManifestReady]);

  useEffect(() => {
    if (!activeMbtManager || !tiles.length) {
      setMbtTileResults({});
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    Promise.all(
      tiles.map(async (t) => {
        const key = `${t.z}-${t.x}-${t.y}`;
        const res = await activeMbtManager.getTileResult(
          { z: t.z, x: t.x, y: t.y },
          viewBounds,
          6,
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
      setMbtTileResults(next);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeMbtManager, tiles, viewBounds]);

  const kapExactEntries = useMemo(() => {
    void errorTick;
    if (activeLayer !== 'kap') return [];
    const matched: Array<{ tile: TileCoord; key: string; src: string }> = [];
    for (const t of tiles) {
      const key = `${t.z}/${t.x}/${t.y}`;
      const entry = exactKapByKey.get(key);
      if (!entry) continue;
      const src = buildKapEntryUrl(manifest.tileUrlTemplate, entry);
      if (failedUrlsRef.current.has(src)) continue;
      matched.push({ tile: t, key, src });
    }
    return matched;
  }, [errorTick, activeLayer, tiles, exactKapByKey, manifest.tileUrlTemplate]);

  const satAllFailed = useMemo(() => {
    void errorTick;
    if (activeLayer !== 'satellite' || !tiles.length) return false;
    return tiles.every((t) =>
      failedUrlsRef.current.has(buildTileUrl(SATELLITE_TILE_TEMPLATE, t))
    );
  }, [errorTick, activeLayer, tiles]);

  const solentActive = activeLayer === 'solent' && solentManifestReady;
  const channelActive = activeLayer === 'channel' && channelManifestReady;
  const satelliteActive = activeLayer === 'satellite' && !satAllFailed;
  const kapActive = activeLayer === 'kap';

  const draftM = safeNum(navProfile?.draftM, 2.0);
  const bufferM = safeNum(navProfile?.bufferM, 0.8);
  const safetyDepth = (draftM + bufferM).toFixed(1);
  const ukcNum = telDepth - (draftM + bufferM);
  const ukcLabel = `${ukcNum >= 0 ? '+' : ''}${ukcNum.toFixed(1)}m`;
  const cogPad = String(Math.round(telCog)).padStart(3, '0');
  const hdgPad = String(Math.round(telHdg)).padStart(3, '0');
  const scaleLabel = `1:${Math.max(1, Math.round(telScaleK / 1000))},000`;

  const latDeg = Math.abs(activeLat).toFixed(4);
  const latHem = activeLat >= 0 ? 'N' : 'S';
  const lonDeg = Math.abs(activeLon).toFixed(4);
  const lonHem = activeLon >= 0 ? 'E' : 'W';

  const cogRad = ((telCog - 90) * Math.PI) / 180;
  const hdgRad = ((telHdg - 90) * Math.PI) / 180;
  const wpRad = ((telWpBearing - 90) * Math.PI) / 180;
  const wpDistNorm = Math.min(1.15, Math.max(0.2, telWpNm / 8));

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
      const { xFloat, yFloat } = latLonToTileFloat(activeLat, activeLon, zoom);
      const nextPos = tileToLatLon(
        xFloat - accDx / tilePxW,
        yFloat - accDy / tilePxH,
        zoom
      );

      setMapOffset((prev) => ({
        ...prev,
        dLat: Math.max(-15, Math.min(15, prev.dLat + (nextPos.lat - activeLat))),
        dLon: Math.max(-25, Math.min(25, prev.dLon + (nextPos.lon - activeLon))),
      }));
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 1 : -1;
    setMapOffset((prev) => ({
      ...prev,
      zoomOffset: Math.max(-4, Math.min(8, prev.zoomOffset + step)),
    }));
  };

  const handleReset = () => {
    failedUrlsRef.current.clear();
    setErrorTick((n) => n + 1);
    setMapOffset({ dLat: 0, dLon: 0, zoomOffset: 0 });
    setUseSolentCorridor(true);
  };

  const activeKapCount = kapExactEntries.length;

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
                orientation:
                  navProfile.orientation === 'North-Up' ? 'Course-Up' : 'North-Up',
              })
            }
            className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-bold text-[#38BDF8]"
          >
            {navProfile.orientation.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => selectExclusiveLayer('solent')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              solentActive
                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#F59E0B]'
            }`}
          >
            Solent
          </button>
          <button
            type="button"
            onClick={() => selectExclusiveLayer('channel')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              channelActive
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Channel
          </button>
          <button
            type="button"
            onClick={() => selectExclusiveLayer('satellite')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              satelliteActive
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => selectExclusiveLayer('kap')}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              kapActive
                ? 'border-[#F59E0B] bg-[#261B0A] text-[#FBBF24]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            KAP-Demo
          </button>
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
            onClick={() => setUseSolentCorridor((v) => !v)}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              useSolentCorridor
                ? 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#CBD5E1]'
            }`}
          >
            10NM-SOLENT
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
        onWheel={handleWheel}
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
          {satelliteActive &&
            tiles.map((t) => {
              const k = `${t.z}-${t.x}-${t.y}`;
              const url = buildTileUrl(SATELLITE_TILE_TEMPLATE, t);
              const failed = failedUrlsRef.current.has(url);
              return (
                <img
                  key={`sat-${k}`}
                  src={url}
                  alt=""
                  draggable={false}
                  decoding="async"
                  onError={() => markUrlFailed(url)}
                  style={{
                    position: 'absolute',
                    left: `${t.leftPx}px`,
                    top: `${t.topPx}px`,
                    width: `${t.widthPx}px`,
                    height: `${t.heightPx}px`,
                    display: failed ? 'none' : 'block',
                    transform: 'translateZ(0)',
                  }}
                  className="pointer-events-none object-fill opacity-100"
                />
              );
            })}

          {kapActive &&
            kapExactEntries.map(({ tile: t, key, src }) => (
              <img
                key={`kap-${key}-${t.leftPx}-${t.topPx}`}
                src={src}
                alt=""
                draggable={false}
                decoding="async"
                onError={() => markUrlFailed(src)}
                style={{
                  position: 'absolute',
                  left: `${t.leftPx}px`,
                  top: `${t.topPx}px`,
                  width: `${t.widthPx}px`,
                  height: `${t.heightPx}px`,
                  transform: 'translateZ(0)',
                }}
                className="pointer-events-none object-fill opacity-100"
              />
            ))}

          {(solentActive || channelActive) &&
            tiles.map((t) => {
              const k = `${t.z}-${t.x}-${t.y}`;
              const resolved = mbtTileResults[k];
              if (!resolved) return null;
              return (
                <MbtilesCropTile
                  key={`mbt-${activeLayer}-${k}`}
                  tile={t}
                  resolved={resolved}
                  opacityClass="opacity-100"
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
                    width: `${t.widthPx}px`,
                    height: `${t.heightPx}px`,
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
          <line
            x1="120"
            y1="0"
            x2="120"
            y2="256"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />
          <line
            x1="240"
            y1="0"
            x2="240"
            y2="256"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />
          <line
            x1="360"
            y1="0"
            x2="360"
            y2="256"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />
          <line
            x1="0"
            y1="64"
            x2="480"
            y2="64"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />
          <line
            x1="0"
            y1="128"
            x2="480"
            y2="128"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />
          <line
            x1="0"
            y1="192"
            x2="480"
            y2="192"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity="0.55"
          />

          <path
            d="M 48 196 Q 160 174, 270 186 T 448 180"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.85"
          />

          <circle
            cx="240"
            cy="128"
            r="44"
            fill="none"
            stroke={ringStroke}
            strokeWidth="0.9"
            strokeDasharray="3 3"
            opacity="0.65"
          />
          <circle
            cx="240"
            cy="128"
            r="84"
            fill="none"
            stroke={ringStroke}
            strokeWidth="0.9"
            strokeDasharray="3 3"
            opacity="0.45"
          />

          <polyline
            fill="none"
            stroke="#22C55E"
            strokeWidth="2.4"
            points="92,190 175,156 240,128 335,88 395,74"
          />

          <circle
            cx="175"
            cy="156"
            r="3.5"
            fill="#F59E0B"
            stroke="#090A0D"
            strokeWidth="1"
          />
          <circle
            cx="335"
            cy="88"
            r="3.5"
            fill="#22C55E"
            stroke="#090A0D"
            strokeWidth="1"
          />

          <line
            x1="240"
            y1="128"
            x2={cogX}
            y2={cogY}
            stroke="#22C55E"
            strokeWidth="1.8"
          />
          <line
            x1="240"
            y1="128"
            x2={hdgX}
            y2={hdgY}
            stroke="#38BDF8"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <line
            x1="240"
            y1="128"
            x2={wpX}
            y2={wpY}
            stroke="#F59E0B"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />

          <circle
            cx="398"
            cy="58"
            r="16"
            fill="#090A0D"
            fillOpacity="0.7"
            stroke="#38BDF8"
            strokeWidth="1"
          />
          <line
            x1="398"
            y1="58"
            x2={windEndX}
            y2={windEndY}
            stroke="#FBBF24"
            strokeWidth="2"
          />

          <circle
            cx="240"
            cy="128"
            r="5"
            fill="#38BDF8"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>

        <div className="pointer-events-none absolute left-2.5 top-2.5 rounded border border-[#F59E0B]/70 bg-[#261B0A]/95 px-2 py-0.5 font-mono text-[8.5px] font-bold text-[#FBBF24]">
          UI PREVIEW ONLY — NOT FOR NAVIGATION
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
        <div className="pointer-events-none absolute left-[45%] top-[55%] rounded border border-[#F59E0B]/60 bg-[#090A0D]/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#F59E0B]">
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
            4x4 TILES - {latDeg}
            {latHem} {lonDeg}
            {lonHem} - {viewBounds.north.toFixed(2)}..{viewBounds.south.toFixed(2)} - SAF{' '}
            {safetyDepth}m - UKC {ukcLabel} - {scaleLabel}
          </span>
          <span className="text-[#CBD5E1]">
            MODE:{activeLayer.toUpperCase()} - KAP:{activeKapCount}/16(
            {manifestLoaded ? 'M:OK' : 'M:DEF'}) - SOL:{solentActive ? 'ON' : 'OFF'} - CHN:
            {channelActive ? 'ON' : 'OFF'} - SAT:{satelliteActive ? 'ON' : 'OFF'} - MO:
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
