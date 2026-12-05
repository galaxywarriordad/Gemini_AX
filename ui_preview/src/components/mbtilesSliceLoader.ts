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
      }
    }
    this.dbCache.clear();
  }
}
