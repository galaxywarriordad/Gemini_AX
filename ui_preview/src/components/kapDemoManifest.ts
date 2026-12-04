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

export const KAP_DEMO_MANIFEST_URL = './charts/kap-demo/manifest.json';

export const DEFAULT_KAP_DEMO_MANIFEST: KapDemoManifest = {
  name: 'OSM-OpenCPN2-KAP-Channel Demo BBox',
  schemaVersion: 1,
  bounds: {
    north: 51.1,
    south: 48.0,
    west: -6.5,
    east: 3.9,
  },
  zooms: [8, 10, 16],
  tileUrlTemplate: './charts/kap-demo/{z}/{x}/{y}.png',
  availableTiles: [],
};

export function normalizeKapManifest(raw: Partial<KapDemoManifest> | null | undefined): KapDemoManifest {
  if (!raw) return DEFAULT_KAP_DEMO_MANIFEST;
  const b = raw.bounds;
  const validBounds =
    b &&
    typeof b.north === 'number' &&
    typeof b.south === 'number' &&
    typeof b.west === 'number' &&
    typeof b.east === 'number';

  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : DEFAULT_KAP_DEMO_MANIFEST.name,
    schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1,
    bounds: validBounds
      ? { north: b.north, south: b.south, west: b.west, east: b.east }
      : DEFAULT_KAP_DEMO_MANIFEST.bounds,
    zooms:
      Array.isArray(raw.zooms) && raw.zooms.length > 0
        ? raw.zooms.filter((z): z is number => typeof z === 'number' && Number.isFinite(z))
        : DEFAULT_KAP_DEMO_MANIFEST.zooms,
    tileUrlTemplate:
      typeof raw.tileUrlTemplate === 'string' && raw.tileUrlTemplate.trim()
        ? raw.tileUrlTemplate.trim()
        : DEFAULT_KAP_DEMO_MANIFEST.tileUrlTemplate,
    kapSheetsDetected: typeof raw.kapSheetsDetected === 'number' ? raw.kapSheetsDetected : undefined,
    zoomIndex: raw.zoomIndex && typeof raw.zoomIndex === 'object' ? raw.zoomIndex : undefined,
    availableTiles: Array.isArray(raw.availableTiles)
      ? raw.availableTiles.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      : [],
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
