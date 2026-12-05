import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';

export interface MbtilesSliceEntry {
  filename: string;
  zoom_range: {
    min: number;
    max: number;
  };
  tile_bounds?: {
    tms_raw?: {
      min_x: number;
      max_x: number;
      min_y_tms: number;
      max_y_tms: number;
    };
    xyz?: {
      min_x: number;
      max_x: number;
      min_y_xyz: number;
      max_y_xyz: number;
    };
  };
  wgs84_bounds: {
    west: number;
    south: number;
    east: number;
    north: number;
  };
  tile_count?: number;
  size_bytes?: number;
}

export interface MbtilesManifest {
  generated_for_dir?: string;
  slice_count?: number;
  total_tiles?: number;
  slices: MbtilesSliceEntry[];
}

export interface ViewportBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface TileRequest {
  z: number;
  x: number;
  y: number;
}

export interface ResolvedTileResult {
  url: string;
  /** Crop rectangle inside the source tile in normalized 0..1 coordinates when using a parent zoom fallback */
  crop?: {
    u0: number;
    v0: number;
    u1: number;
    v1: number;
  };
}

let sqlPromise: Promise<SqlJsStatic> | null = null;

function getSqlJs(wasmUrl = './sql-wasm.wasm'): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: (file) => (file.endsWith('.wasm') ? wasmUrl : file),
    });
  }
  return sqlPromise;
}

export async function loadMbtilesManifest(
  manifestUrl: string,
  signal?: AbortSignal
): Promise<MbtilesManifest | null> {
  try {
    const res = await fetch(manifestUrl, { cache: 'no-cache', signal });
    if (!res.ok) return null;
    const data = (await res.json()) as MbtilesManifest;
    if (!Array.isArray(data.slices)) return null;
    return data;
  } catch {
    return null;
  }
}

function boundsIntersect(a: ViewportBounds, b: ViewportBounds): boolean {
  return !(
    a.east < b.west ||
    a.west > b.east ||
    a.north < b.south ||
    a.south > b.north
  );
}

function tileWithinSliceBounds(
  slice: MbtilesSliceEntry,
  z: number,
  x: number,
  yXyz: number,
  yTms: number
): boolean {
  const tb = slice.tile_bounds;
  if (!tb) return true;
  if (tb.xyz) {
    if (
      x < tb.xyz.min_x ||
      x > tb.xyz.max_x ||
      yXyz < tb.xyz.min_y_xyz ||
      yXyz > tb.xyz.max_y_xyz
    ) {
      return false;
    }
  }
  if (tb.tms_raw) {
    if (
      x < tb.tms_raw.min_x ||
      x > tb.tms_raw.max_x ||
      yTms < tb.tms_raw.min_y_tms ||
      yTms > tb.tms_raw.max_y_tms
    ) {
      return false;
    }
  }
  return z >= slice.zoom_range.min && z <= slice.zoom_range.max;
}

function detectImageMime(bytes: Uint8Array): string {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'image/png';
}

export class MbtilesSliceManager {
  private readonly baseDirUrl: string;
  private readonly wasmUrl: string;
  private readonly maxOpenDbs: number;
  private readonly maxCachedUrls: number;
  private readonly dbCache = new Map<string, Database>();
  private readonly dbLoading = new Map<string, Promise<Database | null>>();
  private readonly tileCache = new Map<string, ResolvedTileResult | null>();
  private slices: MbtilesSliceEntry[] = [];

  constructor(
    baseDirUrl: string,
    wasmUrl = './sql-wasm.wasm',
    maxOpenDbs = 8,
    maxCachedUrls = 512
  ) {
    this.baseDirUrl = baseDirUrl.endsWith('/') ? baseDirUrl : `${baseDirUrl}/`;
    this.wasmUrl = wasmUrl;
    this.maxOpenDbs = maxOpenDbs;
    this.maxCachedUrls = maxCachedUrls;
  }

  setManifest(manifest: MbtilesManifest | null): void {
    this.slices = manifest?.slices ?? [];
  }

  findMatchingSlices(z: number, bounds: ViewportBounds): MbtilesSliceEntry[] {
    return this.slices.filter(
      (s) =>
        z >= s.zoom_range.min &&
        z <= s.zoom_range.max &&
        boundsIntersect(s.wgs84_bounds, bounds)
    );
  }

  private async openSliceDb(
    slice: MbtilesSliceEntry,
    signal?: AbortSignal
  ): Promise<Database | null> {
    const sliceUrl = `${this.baseDirUrl}${slice.filename}`;
    const existing = this.dbCache.get(sliceUrl);
    if (existing) {
      this.dbCache.delete(sliceUrl);
      this.dbCache.set(sliceUrl, existing);
      return existing;
    }

    const inflight = this.dbLoading.get(sliceUrl);
    if (inflight) return inflight;

    const task = (async (): Promise<Database | null> => {
      try {
        const [SQL, res] = await Promise.all([
          getSqlJs(this.wasmUrl),
          fetch(sliceUrl, { signal }),
        ]);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        const db = new SQL.Database(new Uint8Array(buf));
        this.dbCache.set(sliceUrl, db);
        this.evictOldDbsIfNeeded();
        return db;
      } catch {
        return null;
      } finally {
        this.dbLoading.delete(sliceUrl);
      }
    })();

    this.dbLoading.set(sliceUrl, task);
    return task;
  }

  private evictOldDbsIfNeeded(): void {
    while (this.dbCache.size > this.maxOpenDbs) {
      const oldestKey = this.dbCache.keys().next().value;
      if (!oldestKey) break;
      const oldestDb = this.dbCache.get(oldestKey);
      this.dbCache.delete(oldestKey);
      try {
        oldestDb?.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  private cacheTileResult(
    cacheKey: string,
    result: ResolvedTileResult | null
  ): void {
    if (this.tileCache.has(cacheKey)) {
      this.tileCache.delete(cacheKey);
    }
    this.tileCache.set(cacheKey, result);

    while (this.tileCache.size > this.maxCachedUrls) {
      const oldestKey = this.tileCache.keys().next().value;
      if (!oldestKey) break;
      const prev = this.tileCache.get(oldestKey);
      this.tileCache.delete(oldestKey);
      if (prev?.url) URL.revokeObjectURL(prev.url);
    }
  }

  private async queryExactXyzBlob(
    z: number,
    x: number,
    y: number,
    bounds: ViewportBounds,
    signal?: AbortSignal
  ): Promise<string | null> {
    const n = Math.pow(2, z);
    if (y < 0 || y >= n) return null;
    const wrappedX = ((x % n) + n) % n;
    const tmsRow = n - 1 - y;

    const candidates = this.findMatchingSlices(z, bounds).filter((s) =>
      tileWithinSliceBounds(s, z, wrappedX, y, tmsRow)
    );
    for (const slice of candidates) {
      if (signal?.aborted) return null;
      const db = await this.openSliceDb(slice, signal);
      if (!db) continue;

      const stmt = db.prepare(
        'SELECT tile_data FROM tiles WHERE zoom_level = :z AND tile_column = :x AND tile_row = :y LIMIT 1'
      );
      try {
        stmt.bind({ ':z': z, ':x': wrappedX, ':y': tmsRow });
        if (stmt.step()) {
          const row = stmt.getAsObject() as { tile_data?: unknown };
          if (row.tile_data instanceof Uint8Array && row.tile_data.byteLength > 0) {
            const mime = detectImageMime(row.tile_data);
            return URL.createObjectURL(
              new Blob([row.tile_data], { type: mime })
            );
          }
        }
      } finally {
        stmt.free();
      }
    }
    return null;
  }

  async getTileResult(
    tile: TileRequest,
    bounds: ViewportBounds,
    maxFallbackLevels = 4,
    signal?: AbortSignal
  ): Promise<ResolvedTileResult | null> {
    const cacheKey = `${this.baseDirUrl}|${tile.z}/${tile.x}/${tile.y}`;
    if (this.tileCache.has(cacheKey)) {
      return this.tileCache.get(cacheKey) ?? null;
    }

    const exactUrl = await this.queryExactXyzBlob(
      tile.z,
      tile.x,
      tile.y,
      bounds,
      signal
    );
    if (exactUrl) {
      const res: ResolvedTileResult = { url: exactUrl };
      this.cacheTileResult(cacheKey, res);
      return res;
    }

    const minCheckZ = Math.max(0, tile.z - maxFallbackLevels);
    const curN = Math.pow(2, tile.z);
    const wrappedX = ((tile.x % curN) + curN) % curN;

    for (let pz = tile.z - 1; pz >= minCheckZ; pz--) {
      if (signal?.aborted) return null;
      const dz = tile.z - pz;
      const scale = Math.pow(2, dz);
      const pn = Math.pow(2, pz);
      const px = Math.floor(wrappedX / scale) % pn;
      const py = Math.floor(tile.y / scale);
      if (py < 0 || py >= pn) continue;

      const parentUrl = await this.queryExactXyzBlob(
        pz,
        px,
        py,
        bounds,
        signal
      );
      if (parentUrl) {
        const subX = wrappedX - px * scale;
        const subY = tile.y - py * scale;
        const u0 = subX / scale;
        const v0 = subY / scale;
        const u1 = (subX + 1) / scale;
        const v1 = (subY + 1) / scale;
        const res: ResolvedTileResult = {
          url: parentUrl,
          crop: { u0, v0, u1, v1 },
        };
        this.cacheTileResult(cacheKey, res);
        return res;
      }
    }

    this.cacheTileResult(cacheKey, null);
    return null;
  }

  dispose(): void {
    for (const entry of this.tileCache.values()) {
      if (entry?.url) URL.revokeObjectURL(entry.url);
    }
    this.tileCache.clear();

    for (const db of this.dbCache.values()) {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
    }
    this.dbCache.clear();
  }
}
```[cite: 12]

### 2. Full `ui_preview/src/components/Monitor1Chart.tsx`

```tsx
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
const OSM_MANIFEST_URL = './OSM/charts_manifest.json';
const OSM_BASE_DIR_URL = './OSM/';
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
  opacityClass = 'opacity-90',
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
  const osmManagerRef = useRef<MbtilesSliceManager | null>(null);
  if (!osmManagerRef.current) {
    osmManagerRef.current = new MbtilesSliceManager(OSM_BASE_DIR_URL, SQL_WASM_URL);
  }

  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 420,
  });
  const [manifest, setManifest] = useState<KapDemoManifest>(DEFAULT_KAP_DEMO_MANIFEST);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [osmManifestReady, setOsmManifestReady] = useState(false);
  const [osmTileResults, setOsmTileResults] = useState<
    Record<string, ResolvedTileResult>
  >({});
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
  const [errorTick, setErrorTick] = useState(0);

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
    loadMbtilesManifest(OSM_MANIFEST_URL, controller.signal).then((mbtManifest) => {
      if (controller.signal.aborted || !osmManagerRef.current) return;
      osmManagerRef.current.setManifest(mbtManifest);
      setOsmManifestReady(Boolean(mbtManifest && mbtManifest.slices.length > 0));
    });
    return () => {
      controller.abort();
      osmManagerRef.current?.dispose();
      osmManagerRef.current = null;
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

  useEffect(() => {
    const mgr = osmManagerRef.current;
    if (!showOpenSeaMap || !osmManifestReady || !mgr || !tiles.length) {
      setOsmTileResults({});
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    Promise.all(
      tiles.map(async (t) => {
        const key = `${t.z}-${t.x}-${t.y}`;
        const res = await mgr.getTileResult(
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
      setOsmTileResults(next);
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [showOpenSeaMap, osmManifestReady, tiles, viewBounds]);

  const kapExactEntries = useMemo(() => {
    void errorTick;
    if (!showKapDemo) return [];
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
  }, [errorTick, showKapDemo, tiles, exactKapByKey, manifest.tileUrlTemplate]);

  const satAllFailed = useMemo(() => {
    void errorTick;
    if (!showSatellite || !tiles.length) return false;
    return tiles.every((t) =>
      failedUrlsRef.current.has(buildTileUrl(SATELLITE_TILE_TEMPLATE, t))
    );
  }, [errorTick, showSatellite, tiles]);

  const osmActive = showOpenSeaMap && osmManifestReady;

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
            onClick={() => setShowKapDemo((v) => !v)}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              showKapDemo
                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#F59E0B]'
            }`}
          >
            KAP-Demo
          </button>
          <button
            type="button"
            onClick={() => setShowOpenSeaMap((v) => !v)}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              showOpenSeaMap
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            OpenSeaMap
          </button>
          <button
            type="button"
            onClick={() => setShowSatellite((v) => !v)}
            className={`rounded border px-1.5 py-0.5 font-semibold ${
              showSatellite
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/30 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            Satellite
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
          {showSatellite &&
            !satAllFailed &&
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

          {showKapDemo &&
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

          {osmActive &&
            tiles.map((t) => {
              const k = `${t.z}-${t.x}-${t.y}`;
              const resolved = osmTileResults[k];
              if (!resolved) return null;
              return (
                <MbtilesCropTile
                  key={`osm-mbt-${k}`}
                  tile={t}
                  resolved={resolved}
                  opacityClass="opacity-90"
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
            4x4 - KAP:{activeKapCount}/16({manifestLoaded ? 'M:OK' : 'M:DEF'}) - OSM:
            {osmActive ? 'ON' : 'OFF'} - SAT:
            {showSatellite && !satAllFailed ? 'ON' : 'OFF'} - MO:{showMetOffice ? 'DATA' : 'OFF'}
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
