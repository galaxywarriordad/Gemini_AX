import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { normalize360, safeNum } from '@/lib/marineMath';

export type ShardBand = 'passage' | 'detail' | 'ocean_fallback';

export interface Wgs84Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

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
  wgs84_bounds: Wgs84Bounds;
  tile_count?: number;
  size_bytes?: number;
}

export interface ShardIndexEntry {
  id: string;
  band: ShardBand | string;
  url: string;
  zooms?: number[];
  wgs84_bounds?: Wgs84Bounds | null;
  slice_count?: number;
}

export interface ShardManifest {
  band?: ShardBand | string;
  zooms?: number[];
  slice_count?: number;
  total_tiles?: number;
  slices: MbtilesSliceEntry[];
}

export interface RootLayerManifest {
  schemaVersion?: number;
  source?: string;
  defaultZoom?: number;
  allowedZooms?: number[];
  oceanFallbackZooms?: number[];
  bounds?: Wgs84Bounds | null;
  shards?: ShardIndexEntry[];
  slices?: MbtilesSliceEntry[];
}

export interface LoadedLayerManifest {
  defaultZoom: number;
  allowedZooms: number[];
  bounds: Wgs84Bounds | null;
  shards: ShardIndexEntry[];
  inlineSlices: MbtilesSliceEntry[];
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
  crop?: {
    u0: number;
    v0: number;
    u1: number;
    v1: number;
  };
}

export interface SliceManagerOptions {
  baseDirUrl: string;
  wasmUrl?: string;
  maxOpenDbs?: number;
  maxCachedUrls?: number;
  includeOceanFallback?: boolean;
  allowedZooms?: number[];
}

const DEFAULT_LIVE_ZOOMS = [10, 12, 13, 14, 15, 16, 18];

let sqlPromise: Promise<SqlJsStatic> | null = null;

function getSqlJs(wasmUrl = './sql-wasm.wasm'): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: (file) => (file.endsWith('.wasm') ? wasmUrl : file),
    });
  }
  return sqlPromise;
}

export async function loadRootLayerManifest(
  manifestUrl: string,
  signal?: AbortSignal,
  includeOceanFallback = false
): Promise<LoadedLayerManifest | null> {
  try {
    const res = await fetch(manifestUrl, { cache: 'no-cache', signal });
    if (!res.ok) return null;
    const raw = (await res.json()) as RootLayerManifest;

    const rawAllowed =
      Array.isArray(raw.allowedZooms) && raw.allowedZooms.length > 0
        ? raw.allowedZooms.filter(
            (z): z is number => typeof z === 'number' && Number.isFinite(z)
          )
        : DEFAULT_LIVE_ZOOMS;

    const filteredAllowed = includeOceanFallback
      ? Array.from(new Set([...rawAllowed, ...(raw.oceanFallbackZooms ?? [])])).sort(
          (a, b) => a - b
        )
      : rawAllowed.filter((z) => z !== 8).sort((a, b) => a - b);

    const shards = Array.isArray(raw.shards)
      ? raw.shards.filter((s) => {
          if (!s || typeof s.url !== 'string') return false;
          if (!includeOceanFallback && s.band === 'ocean_fallback') return false;
          return true;
        })
      : [];

    const inlineSlices = Array.isArray(raw.slices)
      ? raw.slices.filter((sl) => includeOceanFallback || sl.zoom_range?.min !== 8)
      : [];

    const defaultZoom =
      typeof raw.defaultZoom === 'number' &&
      Number.isFinite(raw.defaultZoom) &&
      (includeOceanFallback || raw.defaultZoom !== 8)
        ? raw.defaultZoom
        : filteredAllowed.includes(12)
          ? 12
          : (filteredAllowed[0] ?? 12);

    return {
      defaultZoom,
      allowedZooms: filteredAllowed.length > 0 ? filteredAllowed : DEFAULT_LIVE_ZOOMS,
      bounds: raw.bounds ?? null,
      shards,
      inlineSlices,
    };
  } catch {
    return null;
  }
}

function boundsIntersect(a: Wgs84Bounds | null | undefined, b: ViewportBounds): boolean {
  if (!a) return true;
  return !(
    a.east < b.west ||
    a.west > b.east ||
    a.north < b.south ||
    a.south > b.north
  );
}

function makeBoundsKey(bounds: ViewportBounds): string {
  return `${bounds.west.toFixed(3)},${bounds.south.toFixed(3)},${bounds.east.toFixed(3)},${bounds.north.toFixed(3)}`;
}

function shardMatchesZoom(shard: ShardIndexEntry, z: number): boolean {
  if (!Array.isArray(shard.zooms) || shard.zooms.length === 0) return true;
  return shard.zooms.includes(z);
}

function tileWithinSliceBounds(
  slice: MbtilesSliceEntry,
  z: number,
  x: number,
  yXyz: number,
  yTms: number
): boolean {
  if (z < slice.zoom_range.min || z > slice.zoom_range.max) return false;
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
  return true;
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
  private readonly includeOceanFallback: boolean;
  private readonly allowedZoomSet: Set<number>;

  private readonly dbCache = new Map<string, Database>();
  private readonly dbLoading = new Map<string, Promise<Database | null>>();
  private readonly tileCache = new Map<string, ResolvedTileResult | null>();
  private readonly shardCache = new Map<string, MbtilesSliceEntry[]>();
  private readonly shardLoading = new Map<string, Promise<MbtilesSliceEntry[]>>();
  private readonly candidateCache = new Map<string, MbtilesSliceEntry[]>();

  private shardIndex: ShardIndexEntry[] = [];
  private inlineSlices: MbtilesSliceEntry[] = [];

  constructor(options: SliceManagerOptions) {
    this.baseDirUrl = options.baseDirUrl.endsWith('/')
      ? options.baseDirUrl
      : `${options.baseDirUrl}/`;
    this.wasmUrl = options.wasmUrl ?? './sql-wasm.wasm';
    this.maxOpenDbs = options.maxOpenDbs ?? 8;
    this.maxCachedUrls = options.maxCachedUrls ?? 512;
    this.includeOceanFallback = options.includeOceanFallback ?? false;
    this.allowedZoomSet = new Set(
      (options.allowedZooms ?? DEFAULT_LIVE_ZOOMS).filter(
        (z) => this.includeOceanFallback || z !== 8
      )
    );
  }

  setRootManifest(manifest: LoadedLayerManifest | null): void {
    this.shardIndex = manifest?.shards ?? [];
    this.inlineSlices = (manifest?.inlineSlices ?? []).filter((sl) =>
      this.allowedZoomSet.has(sl.zoom_range.min)
    );
    this.candidateCache.clear();
  }

  private resolveAssetUrl(relOrUrl: string): string {
    if (
      relOrUrl.startsWith('http://') ||
      relOrUrl.startsWith('https://') ||
      relOrUrl.startsWith('/')
    ) {
      return relOrUrl;
    }
    const cleaned = relOrUrl.replace(/^\.\//, '');
    return `${this.baseDirUrl}${cleaned}`;
  }

  private async loadShardSlices(
    shard: ShardIndexEntry,
    signal?: AbortSignal
  ): Promise<MbtilesSliceEntry[]> {
    const resolvedUrl = this.resolveAssetUrl(shard.url);
    const cached = this.shardCache.get(resolvedUrl);
    if (cached) return cached;

    const inflight = this.shardLoading.get(resolvedUrl);
    if (inflight) return inflight;

    const task = (async (): Promise<MbtilesSliceEntry[]> => {
      try {
        const res = await fetch(resolvedUrl, { cache: 'no-cache', signal });
        if (!res.ok) return [];
        const payload = (await res.json()) as ShardManifest;
        const list = Array.isArray(payload.slices)
          ? payload.slices.filter((sl) => this.allowedZoomSet.has(sl.zoom_range.min))
          : [];
        this.shardCache.set(resolvedUrl, list);
        this.candidateCache.clear();
        return list;
      } catch {
        return [];
      } finally {
        this.shardLoading.delete(resolvedUrl);
      }
    })();

    this.shardLoading.set(resolvedUrl, task);
    return task;
  }

  async findMatchingSlices(
    z: number,
    bounds: ViewportBounds,
    signal?: AbortSignal
  ): Promise<MbtilesSliceEntry[]> {
    if (!this.allowedZoomSet.has(z)) return [];

    const cacheKey = `${z}|${makeBoundsKey(bounds)}`;
    const cachedCandidates = this.candidateCache.get(cacheKey);
    if (cachedCandidates) return cachedCandidates;

    const matched: MbtilesSliceEntry[] = this.inlineSlices.filter(
      (s) =>
        z >= s.zoom_range.min &&
        z <= s.zoom_range.max &&
        boundsIntersect(s.wgs84_bounds, bounds)
    );

    const candidateShards = this.shardIndex.filter(
      (sh) => shardMatchesZoom(sh, z) && boundsIntersect(sh.wgs84_bounds, bounds)
    );

    if (candidateShards.length > 0) {
      const shardLists = await Promise.all(
        candidateShards.map((sh) => this.loadShardSlices(sh, signal))
      );

      for (const list of shardLists) {
        for (const s of list) {
          if (
            z >= s.zoom_range.min &&
            z <= s.zoom_range.max &&
            boundsIntersect(s.wgs84_bounds, bounds)
          ) {
            matched.push(s);
          }
        }
      }
    }

    if (!signal?.aborted) {
      this.candidateCache.set(cacheKey, matched);
      if (this.candidateCache.size > 128) {
        const oldest = this.candidateCache.keys().next().value;
        if (oldest) this.candidateCache.delete(oldest);
      }
    }

    return matched;
  }

  private async openSliceDb(
    slice: MbtilesSliceEntry,
    signal?: AbortSignal
  ): Promise<Database | null> {
    const sliceUrl = this.resolveAssetUrl(slice.filename);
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
        // Ignore close errors on evicted database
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

    while (this.tileCache.size > this.maxCachedUrls * 2) {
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
    if (!this.allowedZoomSet.has(z)) return null;
    const n = Math.pow(2, z);
    if (y < 0 || y >= n) return null;
    const wrappedX = ((x % n) + n) % n;
    const tmsRow = n - 1 - y;

    const candidates = (await this.findMatchingSlices(z, bounds, signal)).filter((s) =>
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
            const copy = new Uint8Array(row.tile_data.byteLength);
            copy.set(row.tile_data);
            return URL.createObjectURL(new Blob([copy], { type: mime }));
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
    maxFallbackLevels = 2,
    signal?: AbortSignal
  ): Promise<ResolvedTileResult | null> {
    const z = Math.round(safeNum(tile.z, 12));
    const x = Math.round(safeNum(tile.x, 0));
    const y = Math.round(safeNum(tile.y, 0));
    if (!this.allowedZoomSet.has(z)) return null;

    const cacheKey = `${this.baseDirUrl}|${z}/${x}/${y}`;
    if (this.tileCache.has(cacheKey)) {
      return this.tileCache.get(cacheKey) ?? null;
    }

    const exactUrl = await this.queryExactXyzBlob(z, x, y, bounds, signal);
    if (exactUrl) {
      const res: ResolvedTileResult = { url: exactUrl };
      this.cacheTileResult(cacheKey, res);
      return res;
    }

    const minCheckZ = Math.max(10, z - maxFallbackLevels);
    const curN = Math.pow(2, z);
    const wrappedX = Math.round(normalize360(x)) % curN;

    for (let pz = z - 1; pz >= minCheckZ; pz--) {
      if (!this.allowedZoomSet.has(pz)) continue;
      if (signal?.aborted) return null;
      const dz = z - pz;
      const scale = Math.pow(2, dz);
      const pn = Math.pow(2, pz);
      const px = Math.floor(wrappedX / scale) % pn;
      const py = Math.floor(y / scale);
      if (py < 0 || py >= pn) continue;

      const parentUrl = await this.queryExactXyzBlob(pz, px, py, bounds, signal);
      if (parentUrl) {
        const subX = wrappedX - px * scale;
        const subY = y - py * scale;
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
    this.shardCache.clear();
    this.candidateCache.clear();

    for (const db of this.dbCache.values()) {
      try {
        db.close();
      } catch {
        // Ignore close errors on dispose
      }
    }
    this.dbCache.clear();
  }
}
