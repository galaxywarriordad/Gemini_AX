export interface KapZoomIndexEntry {
  xRange?: [number, number];
  yRange?: [number, number];
  count?: number;
  tiles?: Array<[number, number]>;
}

export interface KapDemoManifest {
  name: string;
  schemaVersion: number;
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

export interface ParsedKapTileEntry {
  raw: string;
  key: string; // normalized "z/x/y"
  z: number;
  x: number;
  y: number;
  fileName: string; // e.g. "L16-21968-32912-8-8_16.png" or "88.png"
}

export const KAP_DEMO_MANIFEST_URL = './charts/manifest.json';

export const DEFAULT_KAP_DEMO_MANIFEST: KapDemoManifest = {
  name: 'OSM-OpenCPN2-KAP-Channel Demo BBox',
  schemaVersion: 1,
  bounds: {
    north: 50.9,
    south: 43.1,
    west: -1.65,
    east: 5.6,
  },
  zooms: [8, 10, 16],
  tileUrlTemplate: './charts/{file}',
  kapSheetsDetected: 1426,
  availableTiles: [],
};

// Matches flat filenames like:
// L16-21968-32912-8-8_16.png
// L10-336-504-16-16_10.jpg
const FLAT_L_TILE_RE =
  /^(?:.*\/)?L(\d+)-(\d+)-(\d+)-(\d+-\d+)(?:_\d+)?\.(png|jpe?g|webp)$/i;

export function parseKapTileEntry(entry: string): ParsedKapTileEntry | null {
  const trimmed = entry.trim();
  if (!trimmed) return null;

  const flatMatch = trimmed.match(FLAT_L_TILE_RE);
  if (flatMatch) {
    const z = Number(flatMatch[1]);
    const y = Number(flatMatch[2]);
    const x = Number(flatMatch[3]);
    if (!Number.isFinite(z) || !Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }
    const parts = trimmed.split('/');
    const fileName = parts[parts.length - 1];
    return {
      raw: trimmed,
      key: `${z}/${x}/${y}`,
      z,
      x,
      y,
      fileName,
    };
  }

  const slashParts = trimmed.split('/').filter(Boolean);
  if (slashParts.length >= 3) {
    const yPart = slashParts[slashParts.length - 1].replace(/\.(png|jpe?g|webp)$/i, '');
    const xPart = slashParts[slashParts.length - 2];
    const zPart = slashParts[slashParts.length - 3];
    const z = Number(zPart);
    const x = Number(xPart);
    const y = Number(yPart);
    if (Number.isFinite(z) && Number.isFinite(x) && Number.isFinite(y)) {
      const fileName = slashParts[slashParts.length - 1];
      return {
        raw: trimmed,
        key: `${z}/${x}/${y}`,
        z,
        x,
        y,
        fileName,
      };
    }
  }

  return null;
}

function sanitizeTileTemplate(tpl: string | undefined): string {
  const fallback = DEFAULT_KAP_DEMO_MANIFEST.tileUrlTemplate;
  if (!tpl || !tpl.trim()) return fallback;
  const cleaned = tpl
    .trim()
    .replace(/kap\.mo\/10\/kap-demo\//gi, '')
    .replace(/kap\.mo\//gi, '');
  return cleaned || fallback;
}

export function normalizeKapManifest(
  raw: Partial<KapDemoManifest> | null | undefined
): KapDemoManifest {
  if (!raw) return DEFAULT_KAP_DEMO_MANIFEST;
  const b = raw.bounds;
  const validBounds =
    b &&
    typeof b.north === 'number' &&
    Number.isFinite(b.north) &&
    typeof b.south === 'number' &&
    Number.isFinite(b.south) &&
    typeof b.west === 'number' &&
    Number.isFinite(b.west) &&
    typeof b.east === 'number' &&
    Number.isFinite(b.east);

  const parsedEntries = Array.isArray(raw.availableTiles)
    ? raw.availableTiles
        .filter((k): k is string => typeof k === 'string')
        .map((k) => parseKapTileEntry(k))
        .filter((p): p is ParsedKapTileEntry => p !== null)
    : [];

  const availableTiles = Array.from(new Set(parsedEntries.map((p) => p.raw)));

  const derivedZooms = Array.from(new Set(parsedEntries.map((p) => p.z))).sort(
    (a, bZoom) => a - bZoom
  );

  const zooms =
    Array.isArray(raw.zooms) && raw.zooms.length > 0
      ? Array.from(
          new Set([
            ...raw.zooms.filter(
              (z): z is number => typeof z === 'number' && Number.isFinite(z)
            ),
            ...derivedZooms,
          ])
        )
      : derivedZooms.length > 0
      ? derivedZooms
      : DEFAULT_KAP_DEMO_MANIFEST.zooms;

  const hasFlatFiles = parsedEntries.some((p) => FLAT_L_TILE_RE.test(p.fileName));
  const rawTemplate = sanitizeTileTemplate(raw.tileUrlTemplate);
  const tileUrlTemplate =
    hasFlatFiles && !rawTemplate.includes('{file}')
      ? './charts/{file}'
      : rawTemplate;

  return {
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim()
        : DEFAULT_KAP_DEMO_MANIFEST.name,
    schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1,
    bounds: validBounds
      ? { north: b.north, south: b.south, west: b.west, east: b.east }
      : DEFAULT_KAP_DEMO_MANIFEST.bounds,
    zooms,
    tileUrlTemplate,
    kapSheetsDetected:
      typeof raw.kapSheetsDetected === 'number' ? raw.kapSheetsDetected : undefined,
    zoomIndex:
      raw.zoomIndex && typeof raw.zoomIndex === 'object' ? raw.zoomIndex : undefined,
    availableTiles,
  };
}

export async function loadKapDemoManifest(
  url: string = KAP_DEMO_MANIFEST_URL,
  signal?: AbortSignal
): Promise<{ manifest: KapDemoManifest; loaded: boolean }> {
  try {
    const res = await fetch(url, { cache: 'no-cache', signal });
    if (!res.ok) {
      return { manifest: DEFAULT_KAP_DEMO_MANIFEST, loaded: false };
    }
    const raw = (await res.json()) as Partial<KapDemoManifest>;
    return { manifest: normalizeKapManifest(raw), loaded: true };
  } catch {
    return { manifest: DEFAULT_KAP_DEMO_MANIFEST, loaded: false };
  }
}
