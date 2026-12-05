import { normalize360, safeNum } from '@/lib/marineMath';
import type { TelemetryState } from '@/types/marineUi';

export interface UkmoGeoContext {
  lat: number;
  lon: number;
  source: 'SOLENT_DEFAULT' | 'GNSS' | string;
  regionId: string;
  regionLabel: string;
  shippingArea: string;
  inshoreArea: string;
  highSeasArea: string;
  beachArea: string;
  transmitter: string;
  obsStations: string[];
  bbox: [[number, number], [number, number]];
  bboxParam: string;
}

export interface UkmoLayerEntry {
  id: string;
  label: string;
  tier: string;
  upstreamUrl: string;
  status: string;
  fetchedAtUtc: string;
  lastAttemptUtc: string;
  maxAgeMin: number;
  cachedImages: string[];
  candidateImageCount: number;
  summaryLines: string[];
}

export interface UkmoBulletinEntry {
  id: string;
  label: string;
  url: string;
  status: string;
  fetchedAtUtc: string;
  lastAttemptUtc?: string;
  maxAgeMin: number;
  changed?: boolean;
  digest?: string;
  localFile?: string;
  lines: string[];
}

export interface UkmoManifest {
  schemaVersion: string;
  fetchedAtUtc: string;
  syncTier: string;
  schedulePolicy?: {
    fastMinutes: number;
    ukvMinutes: number;
    synopticMinutes: number;
    bulletinsMinutes: number;
    preDepartureFullCheck: boolean;
  };
  geoContext: UkmoGeoContext;
  layers: Record<string, UkmoLayerEntry>;
  bulletins: Record<string, UkmoBulletinEntry>;
  kindleSummary: string;
  departureCheck?: {
    departureReady: boolean;
    checkedAtUtc: string;
    totalLayers: number;
    totalBulletins: number;
    issues: string[];
  };
}

export interface BeaufortEntry {
  force: number;
  knotsLabel: string;
  minKn: number;
  maxKn: number;
  name: string;
  seaState: string;
}

export const BEAUFORT_SCALE: BeaufortEntry[] = [
  { force: 0, knotsLabel: '<1', minKn: 0, maxKn: 0.9, name: 'Calm', seaState: 'Sea like a mirror.' },
  { force: 1, knotsLabel: '1-3', minKn: 1, maxKn: 3.4, name: 'Light air', seaState: 'Ripples with appearance of scales; no foam crests.' },
  { force: 2, knotsLabel: '4-6', minKn: 3.5, maxKn: 6.4, name: 'Light breeze', seaState: 'Small wavelets; crests of glassy appearance, not breaking.' },
  { force: 3, knotsLabel: '7-10', minKn: 6.5, maxKn: 10.4, name: 'Gentle breeze', seaState: 'Large wavelets; crests begin to break; scattered white horses.' },
  { force: 4, knotsLabel: '11-16', minKn: 10.5, maxKn: 16.4, name: 'Moderate breeze', seaState: 'Small waves, becoming longer; fairly frequent white horses.' },
  { force: 5, knotsLabel: '17-21', minKn: 16.5, maxKn: 21.4, name: 'Fresh breeze', seaState: 'Moderate waves, taking a more pronounced long form; many white horses.' },
  { force: 6, knotsLabel: '22-27', minKn: 21.5, maxKn: 27.4, name: 'Strong breeze', seaState: 'Large waves begin to form; white foam crests extensive; some spray.' },
  { force: 7, knotsLabel: '28-33', minKn: 27.5, maxKn: 33.4, name: 'Near gale', seaState: 'Sea heaps up and white foam from breaking waves begins to blow in streaks.' },
  { force: 8, knotsLabel: '34-40', minKn: 33.5, maxKn: 40.4, name: 'Gale', seaState: 'Moderately high waves of greater length; edges of crests break into spindrift.' },
  { force: 9, knotsLabel: '41-47', minKn: 40.5, maxKn: 47.4, name: 'Strong gale', seaState: 'High waves; dense streaks of foam; crests begin to topple and roll over.' },
  { force: 10, knotsLabel: '48-55', minKn: 47.5, maxKn: 55.4, name: 'Storm', seaState: 'Very high waves with long overhanging crests; sea surface takes white appearance.' },
  { force: 11, knotsLabel: '56-63', minKn: 55.5, maxKn: 63.4, name: 'Violent storm', seaState: 'Exceptionally high waves; sea completely covered with long white patches of foam.' },
  { force: 12, knotsLabel: '64+', minKn: 63.5, maxKn: 200, name: 'Hurricane', seaState: 'Air filled with foam and spray; sea completely white with driving spray.' },
];

export const SOLENT_FALLBACK_GEO: UkmoGeoContext = {
  lat: 50.802,
  lon: -1.135,
  source: 'SOLENT_DEFAULT',
  regionId: 'solent_wight',
  regionLabel: 'Solent / Wight',
  shippingArea: 'Wight',
  inshoreArea: 'Lyme Regis to Selsey Bill',
  highSeasArea: 'METAREA 1 · Wight / Northern Biscay',
  beachArea: 'Portsmouth / Cowes / Hurst Point',
  transmitter: 'Niton [I] · 518 kHz',
  obsStations: ['Chimet', "St Catherine's Point", 'Hurst Spit'],
  bbox: [
    [48.802, -4.135],
    [52.802, 1.865],
  ],
  bboxParam: '[[48.802,-4.135],[52.802,1.865]]',
};

export const FALLBACK_UKMO_MANIFEST: UkmoManifest = {
  schemaVersion: '1.0.0',
  fetchedAtUtc: '2026-12-05T22:30:27Z',
  syncTier: 'departure',
  geoContext: SOLENT_FALLBACK_GEO,
  layers: {
    'surface-pressure': {
      id: 'surface-pressure',
      label: 'Surface Pressure',
      tier: 'synoptic',
      upstreamUrl: 'https://weather.metoffice.gov.uk/maps-and-charts/surface-pressure',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:16Z',
      lastAttemptUtc: '2026-12-05T22:30:16Z',
      maxAgeMin: 240,
      cachedImages: [
        'ukmo_cache/surface-pressure_solent_wight_00.png',
        'ukmo_cache/surface-pressure_solent_wight_01.png',
        'ukmo_cache/surface-pressure_solent_wight_02.png',
        'ukmo_cache/surface-pressure_solent_wight_03.png',
      ],
      candidateImageCount: 18,
      summaryLines: ['Surface Pressure Charts - Met Office'],
    },
    'weather-symbols': {
      id: 'weather-symbols',
      label: 'UK Weather (UKV)',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/uk-weather-map#?model=ukmo-ukv&layer=weather-symbols&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:18Z',
      lastAttemptUtc: '2026-12-05T22:30:18Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/weather-symbols_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK weather map - Met Office'],
    },
    'wind-speed-and-direction': {
      id: 'wind-speed-and-direction',
      label: 'Wind Speed/Dir',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/wind-map#?model=ukmo-ukv&layer=wind-speed-and-direction&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:19Z',
      lastAttemptUtc: '2026-12-05T22:30:19Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/wind-speed-and-direction_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK wind map - Met Office'],
    },
    'wind-gust-and-direction': {
      id: 'wind-gust-and-direction',
      label: 'Wind Gusts',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/wind-gusts-map#?model=ukmo-ukv&layer=wind-gust-and-direction&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:20Z',
      lastAttemptUtc: '2026-12-05T22:30:20Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/wind-gust-and-direction_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK wind gust map - Met Office'],
    },
    'rainfall-rate': {
      id: 'rainfall-rate',
      label: 'Rainfall Radar',
      tier: 'fast',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/rainfall-radar-forecast-map#?model=ukmo-ukv&layer=rainfall-rate&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:20Z',
      lastAttemptUtc: '2026-12-05T22:30:20Z',
      maxAgeMin: 45,
      cachedImages: ['ukmo_cache/rainfall-rate_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK rainfall radar map - Met Office'],
    },
    'precipitation-type': {
      id: 'precipitation-type',
      label: 'Precip Type',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/precipitation-map#?model=ukmo-ukv&layer=precipitation-type&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:21Z',
      lastAttemptUtc: '2026-12-05T22:30:21Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/precipitation-type_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK precipitation map - Met Office'],
    },
    'cloud-amount-total': {
      id: 'cloud-amount-total',
      label: 'Cloud Cover',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/cloud-cover-map#?model=ukmo-ukv&layer=cloud-amount-total&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:21Z',
      lastAttemptUtc: '2026-12-05T22:30:21Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/cloud-amount-total_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK cloud cover map - Met Office'],
    },
    lightning: {
      id: 'lightning',
      label: 'Lightning',
      tier: 'fast',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/lightning-map#?model=ukmo-ukv&layer=lightning&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:22Z',
      lastAttemptUtc: '2026-12-05T22:30:22Z',
      maxAgeMin: 45,
      cachedImages: ['ukmo_cache/lightning_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['Lightning strikes - Met Office'],
    },
    temperature: {
      id: 'temperature',
      label: 'Temperature',
      tier: 'ukv',
      upstreamUrl:
        'https://weather.metoffice.gov.uk/maps-and-charts/temperature-map#?model=ukmo-ukv&layer=temperature&bbox=[[48.802,-4.135],[52.802,1.865]]',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:22Z',
      lastAttemptUtc: '2026-12-05T22:30:22Z',
      maxAgeMin: 90,
      cachedImages: ['ukmo_cache/temperature_solent_wight_00.png'],
      candidateImageCount: 1,
      summaryLines: ['UK temperature map - Met Office'],
    },
    observations: {
      id: 'observations',
      label: 'Coastal Obs',
      tier: 'fast',
      upstreamUrl: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/observations',
      status: 'OK_RASTER',
      fetchedAtUtc: '2026-12-05T22:30:22Z',
      lastAttemptUtc: '2026-12-05T22:30:22Z',
      maxAgeMin: 75,
      cachedImages: [
        'ukmo_cache/observations_solent_wight_00.png',
        'ukmo_cache/observations_solent_wight_01.png',
        'ukmo_cache/observations_solent_wight_02.png',
        'ukmo_cache/observations_solent_wight_03.png',
      ],
      candidateImageCount: 7,
      summaryLines: ['Marine observations - Met Office'],
    },
  },
  bulletins: {
    inshore: {
      id: 'inshore',
      label: 'Inshore Waters',
      url: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/inshore-waters-forecast',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:24Z',
      maxAgeMin: 420,
      lines: [
        'Inshore area: Lyme Regis to Selsey Bill (TX: Niton [I] · 518 kHz)',
        '24 hour forecast:',
        'Wind: Southwest 4 or 5, occasionally 6 later.',
        'Sea state: Slight or moderate.',
        'Weather: Fair at first, showers later.',
        'Visibility: Good.',
      ],
    },
    shipping: {
      id: 'shipping',
      label: 'Shipping Forecast',
      url: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:25Z',
      maxAgeMin: 420,
      lines: [
        'Sea area: Wight',
        'Wind: Southwesterly 4 to 6.',
        'Sea state: Moderate.',
        'Weather: Showers.',
        'Visibility: Good.',
      ],
    },
    'high-seas': {
      id: 'high-seas',
      label: 'High Seas Forecast',
      url: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/high-seas-forecast',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:26Z',
      maxAgeMin: 420,
      lines: [
        'The general synopsis for UK',
        'Issued at: 20:00 (UTC) on Sat 05 Dec 2026.',
        'Sole: Variable 2 to 4 becoming southeasterly 3 to 5. Moderate or rough.',
      ],
    },
    beach: {
      id: 'beach',
      label: 'Beach & Tides',
      url: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/beach-forecast-and-tide-times',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:26Z',
      maxAgeMin: 420,
      lines: [
        'Beach forecast and tide times - Met Office (Portsmouth / Solent default)',
        'Client-rendered tide/beach view: open upstream link or inspect coastal tide tables.',
      ],
    },
    extended: {
      id: 'extended',
      label: 'Extended Outlook',
      url: 'https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/extended-outlook',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:27Z',
      maxAgeMin: 420,
      lines: [
        'Extended outlook - Met Office',
        'Transmitter / Coverage resolved by geolocation (Solent -> Niton [I]).',
      ],
    },
    beaufort: {
      id: 'beaufort',
      label: 'Beaufort Scale Guide',
      url: 'https://weather.metoffice.gov.uk/guides/coast-and-sea/beaufort-scale',
      status: 'OK',
      fetchedAtUtc: '2026-12-05T22:30:27Z',
      maxAgeMin: 10080,
      lines: ['Beaufort wind force scale - Met Office'],
    },
  },
  kindleSummary:
    'UKMO SYNC 2026-12-05T22:30:27Z | POS 50.80N 1.14W (SOLENT_DEFAULT)\nAREA: WIGHT | INSHORE: Lyme Regis to Selsey Bill | TX: Niton [I] · 518 kHz',
  departureCheck: {
    departureReady: true,
    checkedAtUtc: '2026-12-05T22:30:27Z',
    totalLayers: 10,
    totalBulletins: 6,
    issues: [],
  },
};

export function windKnotsToBeaufort(windKn: number): BeaufortEntry {
  const w = Math.max(0, safeNum(windKn, 0));
  for (const entry of BEAUFORT_SCALE) {
    if (w <= entry.maxKn) return entry;
  }
  return BEAUFORT_SCALE[BEAUFORT_SCALE.length - 1];
}

export function resolveGeoFromTelemetry(telemetry?: TelemetryState): UkmoGeoContext {
  const latRaw = telemetry?.nav?.latDeg ?? telemetry?.latDeg;
  const lonRaw = telemetry?.nav?.lonDeg ?? telemetry?.lonDeg;
  if (
    typeof latRaw === 'number' &&
    typeof lonRaw === 'number' &&
    Number.isFinite(latRaw) &&
    Number.isFinite(lonRaw)
  ) {
    const lat = +latRaw.toFixed(4);
    const lon = +lonRaw.toFixed(4);
    const bbox: [[number, number], [number, number]] = [
      [+(lat - 2.0).toFixed(4), +(lon - 3.0).toFixed(4)],
      [+(lat + 2.0).toFixed(4), +(lon + 3.0).toFixed(4)],
    ];
    return {
      ...SOLENT_FALLBACK_GEO,
      lat,
      lon,
      source: 'GNSS',
      bbox,
      bboxParam: JSON.stringify(bbox),
    };
  }
  return SOLENT_FALLBACK_GEO;
}

export function sanitizeBulletinLines(lines: string[]): string[] {
  if (!Array.isArray(lines)) return [];
  const filtered = lines.filter((line) => {
    const low = line.toLowerCase();
    if (low.startsWith('select the inshore area')) return false;
    if (low.startsWith('select a sea area')) return false;
    if (low === 'skip to main content' || low === 'menu' || low === 'back') return false;
    if (low === 'find a forecast' || low === 'warnings & advice') return false;
    return true;
  });
  return filtered.length > 0 ? filtered : lines.slice(0, 6);
}

export function formatKindleUkmoText({
  manifest,
  telemetry,
  offshoreMode,
}: {
  manifest: UkmoManifest;
  telemetry: TelemetryState;
  offshoreMode: boolean;
}): string {
  const geo = manifest.geoContext ?? SOLENT_FALLBACK_GEO;
  const windKn = safeNum(telemetry?.hydroWeather?.windKn ?? telemetry?.windKn, 16.0);
  const bf = windKnToBeaufort(windKn);
  const baroHpa = safeNum(telemetry?.hydroWeather?.baroHpa ?? telemetry?.baroHpa, 1016);
  const hdg = Math.round(normalize360(safeNum(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg, 240)));
  const latDir = geo.lat >= 0 ? 'N' : 'S';
  const lonDir = geo.lon >= 0 ? 'E' : 'W';
  const inshoreClean = sanitizeBulletinLines(manifest.bulletins?.inshore?.lines ?? []);
  const windLine =
    inshoreClean.find((l) => l.toLowerCase().startsWith('wind')) ??
    inshoreClean[1] ??
    'See cached inshore bulletin';

  return [
    `UKMO · ${geo.shippingArea.toUpperCase()} · TX:${geo.transmitter.split('·')[0].trim()}`,
    `POS ${Math.abs(geo.lat).toFixed(2)}${latDir} ${Math.abs(geo.lon).toFixed(2)}${lonDir} (${geo.source}) · HDG ${String(hdg).padStart(3, '0')}°`,
    `WIND ${windKn.toFixed(1)}kt (F${bf.force} ${bf.name}) · BARO ${baroHpa.toFixed(0)}hPa · ${offshoreMode ? 'OFFSHORE' : 'COASTAL'}`,
    `INSHORE: ${windLine}`,
  ].join('\n');
}

export async function loadUkmoManifest(): Promise<UkmoManifest> {
  try {
    const res = await fetch('./ukmo_cache/manifest.json', { cache: 'no-store' });
    if (!res.ok) return FALLBACK_UKMO_MANIFEST;
    const parsed = (await res.json()) as UkmoManifest;
    if (!parsed || typeof parsed !== 'object' || !parsed.layers || !parsed.bulletins) {
      return FALLBACK_UKMO_MANIFEST;
    }
    return parsed;
  } catch {
    return FALLBACK_UKMO_MANIFEST;
  }
}
