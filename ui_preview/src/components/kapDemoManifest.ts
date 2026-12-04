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
  zooms: [8, 10],
  tileUrlTemplate: './charts/{z}/{x}/{y}.png',
  kapSheetsDetected: 1426,
  availableTiles: [],
};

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

  const zooms =
    Array.isArray(raw.zooms) && raw.zooms.length > 0
      ? raw.zooms.filter((z): z is number => typeof z === 'number' && Number.isFinite(z))
      : DEFAULT_KAP_DEMO_MANIFEST.zooms;

  const availableTiles = Array.isArray(raw.availableTiles)
    ? Array.from(
        new Set(
          raw.availableTiles
            .filter((k): k is string => typeof k === 'string')
            .map((k) => k.trim())
            .filter((k) => k.split('/').length === 3)
        )
      )
    : [];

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
    tileUrlTemplate: sanitizeTileTemplate(raw.tileUrlTemplate),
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
