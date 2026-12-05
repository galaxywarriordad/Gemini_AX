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

function detectImageMime(bytes: Uint8Array): string {
  // PNG: 89 50 4E 47
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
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
  private readonly tileUrlCache = new Map<string, string | null>();
  private slices: MbtilesSliceEntry[] = [];

  constructor(
    baseDirUrl: string,
    wasmUrl = './sql-wasm.wasm',
    maxOpenDbs = 6,
    maxCachedUrls = 256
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

  private cacheTileUrl(cacheKey: string, url: string | null): void {
    if (this.tileUrlCache.has(cacheKey)) {
      this.tileUrlCache.delete(cacheKey);
    }
    this.tileUrlCache.set(cacheKey, url);

    while (this.tileUrlCache.size > this.maxCachedUrls) {
      const oldestKey = this.tileUrlCache.keys().next().value;
      if (!oldestKey) break;
      const prevUrl = this.tileUrlCache.get(oldestKey);
      this.tileUrlCache.delete(oldestKey);
      if (prevUrl) URL.revokeObjectURL(prevUrl);
    }
  }

  async getTileObjectUrl(
    tile: TileRequest,
    bounds: ViewportBounds,
    signal?: AbortSignal
  ): Promise<string | null> {
    const cacheKey = `${this.baseDirUrl}|${tile.z}/${tile.x}/${tile.y}`;
    if (this.tileUrlCache.has(cacheKey)) {
      return this.tileUrlCache.get(cacheKey) ?? null;
    }

    const candidates = this.findMatchingSlices(tile.z, bounds);
    if (!candidates.length) {
      this.cacheTileUrl(cacheKey, null);
      return null;
    }

    const tmsRow = Math.pow(2, tile.z) - 1 - tile.y;

    for (const slice of candidates) {
      if (signal?.aborted) return null;
      const db = await this.openSliceDb(slice, signal);
      if (!db) continue;

      const stmt = db.prepare(
        'SELECT tile_data FROM tiles WHERE zoom_level = :z AND tile_column = :x AND tile_row = :y LIMIT 1'
      );
      try {
        stmt.bind({ ':z': tile.z, ':x': tile.x, ':y': tmsRow });
        let blobData: Uint8Array | null = null;
        if (stmt.step()) {
          const row = stmt.getAsObject() as { tile_data?: unknown };
          if (row.tile_data instanceof Uint8Array) {
            blobData = row.tile_data;
          }
        }
        if (blobData && blobData.byteLength > 0) {
          const mime = detectImageMime(blobData);
          const url = URL.createObjectURL(
            new Blob([blobData], { type: mime })
          );
          this.cacheTileUrl(cacheKey, url);
          return url;
        }
      } finally {
        stmt.free();
      }
    }

    this.cacheTileUrl(cacheKey, null);
    return null;
  }

  dispose(): void {
    for (const url of this.tileUrlCache.values()) {
      if (url) URL.revokeObjectURL(url);
    }
    this.tileUrlCache.clear();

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
