export const CANONICAL_SPEC_VERSION = 'v5.68';
export const CANONICAL_VAULT_KEY_INFO = 'piccolo-ax-gemini-oauth-v5.68';

export type ZeroBootMode = 'MarineTransitDualMonitor' | 'DockedMode3CleanP2Go';
export type Monitor2TransitView =
  | 'Mode1ExclusiveAisCatcher'
  | 'Mode2InstAisRadarWeather'
  | 'TransitSingleAppMovies'
  | 'TransitSingleAppMusic';
export type DockedMode3SubView =
  | 'Docked3AP2GoAndGenXEngines'
  | 'Docked3BCleanAudioVideo'
  | 'Docked3CCleanLightDesktop';
export type CabinSpeakerProfile =
  | 'Tier1_JblCharge6_FwdCentralSpace'
  | 'Tier2_SonyUltField3_MustSecure'
  | 'Tier3_SonyPairOfXps_Used25Each'
  | 'Tier4_CreativePebbleV2_Glued';
export type AlertPriorityTier =
  | 'None'
  | 'AdvisoryWeatherMsi'
  | 'WatchZoneCaution'
  | 'CollisionCpaOrIoT'
  | 'DistressDscMayday';

export interface Docked3AEngineMask {
  p2goCore: boolean;
  rmg: boolean;
  blastEm: boolean;
  cannonball: boolean;
  eDuke32: boolean;
  frontier: boolean;
  flycast: boolean;
  hatariExcluded: true;
}

export interface MarineLiteConfigState {
  zeroBootMode: ZeroBootMode;
  mon2TransitView: Monitor2TransitView;
  docked3SubView: DockedMode3SubView;
  speakerProfile: CabinSpeakerProfile;
  activeAlertTier: AlertPriorityTier;
  oneWayUdpAisEnabled: boolean;
  dualMonitorActiveTransit: boolean;
  untiledSingleFocusDocked: boolean;
  zeroCleanP2GoWhenDocked: boolean;
  gamesLockedInTransit: boolean;
  monitorDimWhenIdle: boolean;
  separate5vBuckRailsCount: 3;
  logic3v3StrictBoundary: true;
  cubieMicroSdEmptyActive: true;
  cubieWifiRfkillOffshore: true;
  starlinkAlwaysOnForbidden: true;
  starlinkActiveRequested: boolean;
  stepUpHighEffEnforced: true;
  docked3AEngines: Docked3AEngineMask;
}

export const defaultMarineLiteConfig: MarineLiteConfigState = {
  zeroBootMode: 'MarineTransitDualMonitor',
  mon2TransitView: 'Mode1ExclusiveAisCatcher',
  docked3SubView: 'Docked3AP2GoAndGenXEngines',
  speakerProfile: 'Tier1_JblCharge6_FwdCentralSpace',
  activeAlertTier: 'None',
  oneWayUdpAisEnabled: true,
  dualMonitorActiveTransit: true,
  untiledSingleFocusDocked: true,
  zeroCleanP2GoWhenDocked: true,
  gamesLockedInTransit: true,
  monitorDimWhenIdle: true,
  separate5vBuckRailsCount: 3,
  logic3v3StrictBoundary: true,
  cubieMicroSdEmptyActive: true,
  cubieWifiRfkillOffshore: true,
  starlinkAlwaysOnForbidden: true,
  starlinkActiveRequested: false,
  stepUpHighEffEnforced: true,
  docked3AEngines: {
    p2goCore: true,
    rmg: true,
    blastEm: true,
    cannonball: true,
    eDuke32: true,
    frontier: true,
    flycast: true,
    hatariExcluded: true,
  },
};

export interface MarineStreamHealth {
  ageMs: number;
  maxAgeMs: number;
  lastUpdateUtc: string;
  valid: boolean;
}

export interface MarineNavBucket {
  depthM: number;
  stwKn: number;
  sogKn: number;
  hdgDeg: number;
  cogDeg: number;
  rollDeg: number;
  pitchDeg: number;
  rotDegPerMin: number;
  fixAgeMs: number;
  hdop: number;
  wgs84DatumOk: boolean;
  tideStatus: 'Verified' | 'StaleData' | 'UnverifiedMissingData';
  wpLabel: string;
  wpNm: number;
  chartScaleK: number;
  ttwMin: number;
  etaUtc: string;
  gnssHealth: MarineStreamHealth;
  navHealth: MarineStreamHealth;
}

export interface MarineHydroWeatherBucket {
  windKn: number;
  windAngleDeg: number;
  baroHpa: number;
  baroTrend: 'FALLING' | 'STEADY' | 'RISING';
  baroHistory3h: number[];
  shockG: number;
  hydroHealth: MarineStreamHealth;
  msiHealth: MarineStreamHealth;
}

export interface MarineTrafficPowerBucket {
  batteryV: number;
  batteryPct: number;
  netCurrentA: number;
  chargeSource: 'solar' | 'alternator' | 'shore' | 'discharging';
  solarW: number;
  freezerTempC: number;
  tankPct: number;
  roPct: number;
  bilgeDry: boolean;
  aisHealth: MarineStreamHealth;
  powerHealth: MarineStreamHealth;
}

export interface TelemetryState {
  nav: MarineNavBucket;
  hydroWeather: MarineHydroWeatherBucket;
  trafficPower: MarineTrafficPowerBucket;
  depthM: number;
  stwKn: number;
  sogKn: number;
  hdgDeg: number;
  cogDeg: number;
  windKn: number;
  windAngleDeg: number;
  baroHpa: number;
  baroTrend: 'FALLING' | 'STEADY' | 'RISING';
  baroHistory3h: number[];
  batteryV: number;
  batteryPct: number;
  netCurrentA: number;
  chargeSource: 'solar' | 'alternator' | 'shore' | 'discharging';
  solarW: number;
  freezerTempC: number;
  tankPct: number;
  roPct: number;
  bilgeDry: boolean;
  shockG: number;
  wpLabel: string;
  wpNm: number;
  chartScaleK: number;
  ttwMin: number;
  etaUtc: string;
  rollDeg: number;
  pitchDeg: number;
  rotDegPerMin: number;
  fixAgeMs: number;
  hdop: number;
  wgs84DatumOk: boolean;
  tideStatus: 'Verified' | 'StaleData' | 'UnverifiedMissingData';
}

function isFreshAge(ageMs: number, maxAgeMs: number): boolean {
  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= maxAgeMs;
}

export function buildTelemetryState(
  base: Omit<TelemetryState, 'nav' | 'hydroWeather' | 'trafficPower'>,
  healthOverrides?: {
    gnssAgeMs?: number;
    navAgeMs?: number;
    hydroAgeMs?: number;
    aisAgeMs?: number;
    msiAgeMs?: number;
    powerAgeMs?: number;
    utc?: string;
  }
): TelemetryState {
  const utc = healthOverrides?.utc ?? '14:32:08 UTC';
  const gnssAgeMs = healthOverrides?.gnssAgeMs ?? 850;
  const navAgeMs = healthOverrides?.navAgeMs ?? 420;
  const hydroAgeMs = healthOverrides?.hydroAgeMs ?? 600;
  const aisAgeMs = healthOverrides?.aisAgeMs ?? 12000;
  const msiAgeMs = healthOverrides?.msiAgeMs ?? 1800000;
  const powerAgeMs = healthOverrides?.powerAgeMs ?? 1100;

  const gnssHealth: MarineStreamHealth = {
    ageMs: gnssAgeMs,
    maxAgeMs: 5000,
    lastUpdateUtc: utc,
    valid: isFreshAge(gnssAgeMs, 5000) && base.wgs84DatumOk,
  };
  const navHealth: MarineStreamHealth = {
    ageMs: navAgeMs,
    maxAgeMs: 2000,
    lastUpdateUtc: utc,
    valid: isFreshAge(navAgeMs, 2000),
  };
  const hydroHealth: MarineStreamHealth = {
    ageMs: hydroAgeMs,
    maxAgeMs: 2000,
    lastUpdateUtc: utc,
    valid: isFreshAge(hydroAgeMs, 2000),
  };
  const msiHealth: MarineStreamHealth = {
    ageMs: msiAgeMs,
    maxAgeMs: 14400000,
    lastUpdateUtc: utc,
    valid: isFreshAge(msiAgeMs, 14400000),
  };
  const aisHealth: MarineStreamHealth = {
    ageMs: aisAgeMs,
    maxAgeMs: 600000,
    lastUpdateUtc: utc,
    valid: isFreshAge(aisAgeMs, 600000),
  };
  const powerHealth: MarineStreamHealth = {
    ageMs: powerAgeMs,
    maxAgeMs: 5000,
    lastUpdateUtc: utc,
    valid: isFreshAge(powerAgeMs, 5000),
  };

  return {
    ...base,
    nav: {
      depthM: base.depthM,
      stwKn: base.stwKn,
      sogKn: base.sogKn,
      hdgDeg: base.hdgDeg,
      cogDeg: base.cogDeg,
      rollDeg: base.rollDeg,
      pitchDeg: base.pitchDeg,
      rotDegPerMin: base.rotDegPerMin,
      fixAgeMs: base.fixAgeMs,
      hdop: base.hdop,
      wgs84DatumOk: base.wgs84DatumOk,
      tideStatus: base.tideStatus,
      wpLabel: base.wpLabel,
      wpNm: base.wpNm,
      chartScaleK: base.chartScaleK,
      ttwMin: base.ttwMin,
      etaUtc: base.etaUtc,
      gnssHealth,
      navHealth,
    },
    hydroWeather: {
      windKn: base.windKn,
      windAngleDeg: base.windAngleDeg,
      baroHpa: base.baroHpa,
      baroTrend: base.baroTrend,
      baroHistory3h: base.baroHistory3h,
      shockG: base.shockG,
      hydroHealth,
      msiHealth,
    },
    trafficPower: {
      batteryV: base.batteryV,
      batteryPct: base.batteryPct,
      netCurrentA: base.netCurrentA,
      chargeSource: base.chargeSource,
      solarW: base.solarW,
      freezerTempC: base.freezerTempC,
      tankPct: base.tankPct,
      roPct: base.roPct,
      bilgeDry: base.bilgeDry,
      aisHealth,
      powerHealth,
    },
  };
}

export interface NavProfile {
  orientation: 'North-Up' | 'Head-Up';
  draftM: number;
  bufferM: number;
  showHeading: boolean;
  showCog: boolean;
  lookAhead: boolean;
  openGl: boolean;
  quiltingQ: boolean;
  declutteredText: boolean;
  fourColourDepth: boolean;
  soundingsS: boolean;
  textLabelsT: boolean;
  anchoringA: boolean;
}

export const button =
  'min-h-11 cursor-pointer rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]';

export const rails = [
  { name: 'Buck Rail 1 · Watchkeeper', node: 'Radxa Cubie A5E · NMEA / AIS', watts: 10.4 },
  { name: 'Buck Rail 2 · Host & Bridge', node: 'Zero / Main host · 15:10 displays', watts: 14.2 },
  { name: 'Buck Rail 3 · Audio & Cabin', node: '10.5" panels + 5V USB speakers', watts: 6.8 },
];

export const scenarioPresets: Record<string, TelemetryState> = {
  'Normal Passage': buildTelemetryState({
    depthM: 12.8,
    stwKn: 5.4,
    sogKn: 5.5,
    hdgDeg: 252,
    cogDeg: 242,
    windKn: 16.0,
    windAngleDeg: -35,
    baroHpa: 1016,
    baroTrend: 'STEADY',
    baroHistory3h: [1017, 1017, 1016, 1016],
    batteryV: 13.3,
    batteryPct: 84,
    netCurrentA: 6.8,
    chargeSource: 'solar',
    solarW: 145,
    freezerTempC: -18.0,
    tankPct: 78,
    roPct: 82,
    bilgeDry: true,
    shockG: 0.4,
    wpLabel: 'HURST N',
    wpNm: 4.3,
    chartScaleK: 25000,
    ttwMin: 47,
    etaUtc: '15:19 UTC',
    rollDeg: -4.5,
    pitchDeg: 1.8,
    rotDegPerMin: 2.0,
    fixAgeMs: 850,
    hdop: 0.9,
    wgs84DatumOk: true,
    tideStatus: 'UnverifiedMissingData',
  }),
  'Spring Set/Drift': buildTelemetryState({
    depthM: 18.4,
    stwKn: 5.2,
    sogKn: 7.4,
    hdgDeg: 92,
    cogDeg: 98,
    windKn: 18.4,
    windAngleDeg: -34,
    baroHpa: 1009,
    baroTrend: 'FALLING',
    baroHistory3h: [1014, 1012, 1010, 1009],
    batteryV: 13.1,
    batteryPct: 76,
    netCurrentA: 5.2,
    chargeSource: 'solar',
    solarW: 118,
    freezerTempC: -18.0,
    tankPct: 74,
    roPct: 79,
    bilgeDry: true,
    shockG: 0.8,
    wpLabel: 'SOLENT E',
    wpNm: 6.8,
    chartScaleK: 25000,
    ttwMin: 55,
    etaUtc: '15:27 UTC',
    rollDeg: -7.2,
    pitchDeg: 2.4,
    rotDegPerMin: -4.5,
    fixAgeMs: 1100,
    hdop: 1.0,
    wgs84DatumOk: true,
    tideStatus: 'Verified',
  }),
  'Shoal Alert': buildTelemetryState({
    depthM: 3.1,
    stwKn: 3.8,
    sogKn: 3.4,
    hdgDeg: 198,
    cogDeg: 204,
    windKn: 12.2,
    windAngleDeg: 42,
    baroHpa: 1012,
    baroTrend: 'FALLING',
    baroHistory3h: [1015, 1014, 1013, 1012],
    batteryV: 13.0,
    batteryPct: 71,
    netCurrentA: -3.4,
    chargeSource: 'discharging',
    solarW: 64,
    freezerTempC: -18.0,
    tankPct: 70,
    roPct: 75,
    bilgeDry: true,
    shockG: 0.6,
    wpLabel: 'NEEDLES',
    wpNm: 1.9,
    chartScaleK: 12000,
    ttwMin: 34,
    etaUtc: '15:06 UTC',
    rollDeg: 3.1,
    pitchDeg: 1.2,
    rotDegPerMin: 6.0,
    fixAgeMs: 1400,
    hdop: 1.1,
    wgs84DatumOk: true,
    tideStatus: 'UnverifiedMissingData',
  }),
  'Shock / MOB': buildTelemetryState({
    depthM: 8.6,
    stwKn: 4.1,
    sogKn: 3.9,
    hdgDeg: 315,
    cogDeg: 310,
    windKn: 24.5,
    windAngleDeg: -52,
    baroHpa: 1004,
    baroTrend: 'FALLING',
    baroHistory3h: [1010, 1008, 1006, 1004],
    batteryV: 12.8,
    batteryPct: 64,
    netCurrentA: -8.6,
    chargeSource: 'discharging',
    solarW: 38,
    freezerTempC: -17.5,
    tankPct: 68,
    roPct: 72,
    bilgeDry: false,
    shockG: 2.6,
    wpLabel: 'MOB MARK',
    wpNm: 0.2,
    chartScaleK: 12000,
    ttwMin: 3,
    etaUtc: '14:35 UTC',
    rollDeg: -14.8,
    pitchDeg: 6.2,
    rotDegPerMin: 18.0,
    fixAgeMs: 1650,
    hdop: 1.3,
    wgs84DatumOk: true,
    tideStatus: 'UnverifiedMissingData',
  }),
};

export function getScenarioTelemetry(name: string): TelemetryState {
  return scenarioPresets[name] ?? scenarioPresets['Normal Passage'];
}

export const targets = [
  { name: 'SOLENT SPIRIT', range: 1.2, cpa: 0.6, speed: 5.1 },
  { name: 'WIGHT SKY', range: 2.4, cpa: 0.8, speed: 12.6 },
  { name: 'SEAFARER', range: 3.1, cpa: 1.4, speed: 6.2 },
  { name: 'NORDIC BREEZE', range: 4.8, cpa: 2.1, speed: 10.4 },
  { name: 'NEEDLES STAR', range: 6.2, cpa: 2.9, speed: 7.0 },
  { name: 'COWES TRADER', range: 8.5, cpa: 3.6, speed: 9.2 },
];

export const seaMapUrl =
  'https://www.openseamap.org/?zoom=12&lat=50.745&lon=-1.385&layers=BFTFF0FFFFTF0FF';

export const monitor1SatelliteImages = [
  { label: 'WMS 07:30 UTC', src: './wmsMap_2026-12-03T0730.png' },
  { label: 'WMS 07:30 Base', src: './wmsMap_2026-12-03T0730_base.png' },
  { label: 'WMS 07:45 UTC', src: './wmsMap_2026-12-03T0745.png' },
];

export const chartDeck = [
  {
    id: 'coastal',
    title: 'Coastal · Western Solent & Needles Channel',
    subtitle: 'Overview & tidal stream corridor · oeSENC / OpenSeaMap',
    scale: '1:25,000',
    stream: 'AIS-catcher UDP · OpenCPN Core',
    note: 'Check shoal contours and main channel traffic before altering course.',
    contour: 'M30 220 C140 190, 220 130, 340 120 S490 75, 570 55',
    shoal: 'M45 245 C165 215, 250 165, 365 152 S505 110, 565 92',
  },
  {
    id: 'harbour',
    title: 'Harbour Approach · Yarmouth / Cowes Fairway',
    subtitle: 'Close-quarters buoyage, ferry lane & depth contour check',
    scale: '1:12,000',
    stream: 'NMEA 0183 / Signal K · Local',
    note: 'Maintain visual lookout and verify depth soundings in narrow fairways.',
    contour: 'M35 195 C135 205, 240 175, 330 135 S470 95, 565 115',
    shoal: 'M60 230 C160 225, 255 195, 350 165 S485 130, 560 150',
  },
  {
    id: 'routeing',
    title: 'Weather Routeing · English Channel Passage',
    subtitle: 'Wind/baro trend overlay & offshore CPA watch corridor',
    scale: '1:75,000',
    stream: 'NAVTEX / GRIB · Offline Cache',
    note: 'Cross-check barometric tendency and shipping forecasts ahead of departure.',
    contour: 'M25 145 C150 110, 275 165, 395 125 S505 85, 575 70',
    shoal: 'M40 185 C170 155, 285 195, 405 160 S515 125, 570 110',
  },
];

export const flacTracks = [
  {
    title: 'Three Little Birds',
    album: 'Legend (Remastered)',
    spec: '24-Bit · 96.0 kHz · 2,842 kbps · FLAC',
    elapsed: '01:18',
    duration: '03:00',
    pct: 43,
  },
  {
    title: 'No Woman, No Cry (Live)',
    album: 'Legend (Remastered)',
    spec: '24-Bit · 96.0 kHz · 2,790 kbps · FLAC',
    elapsed: '02:44',
    duration: '07:08',
    pct: 38,
  },
  {
    title: 'Is This Love',
    album: 'Legend (Remastered)',
    spec: '24-Bit · 96.0 kHz · 2,910 kbps · FLAC',
    elapsed: '01:52',
    duration: '03:52',
    pct: 48,
  },
];

export type MetOfficeWeatherLabel =
  | 'Clear night'
  | 'Sunny day'
  | 'Partly cloudy (night)'
  | 'Sunny intervals'
  | 'Mist / Fog'
  | 'Cloudy'
  | 'Overcast'
  | 'Light rain shower (night)'
  | 'Light rain shower (day)'
  | 'Drizzle / Light rain'
  | 'Heavy rain'
  | 'Heavy rain shower (day)'
  | 'Sleet / Hail'
  | 'Light snow / Heavy snow'
  | 'Thunder shower'
  | 'Thunder';

export const MET_OFFICE_WEATHER: Record<
  MetOfficeWeatherLabel,
  { emoji: string; group: string; note: string }
> = {
  'Clear night': { emoji: '🌙', group: 'Clear / Dry', note: 'Clear night sky; watch radiation cooling.' },
  'Sunny day': { emoji: '☀️', group: 'Clear / Dry', note: 'Bright sun; good solar input and visibility.' },
  'Partly cloudy (night)': { emoji: '🌤️', group: 'Dry / Mixed', note: 'Partly cloudy overnight.' },
  'Sunny intervals': { emoji: '⛅', group: 'Dry / Mixed', note: 'Sunny spells with scattered cloud.' },
  'Mist / Fog': { emoji: '🌫️', group: 'Visibility Hazard', note: 'Reduced visibility; keep radar/AIS/lookout watch.' },
  Cloudy: { emoji: '☁️', group: 'Cloudy / Overcast', note: 'Cloud cover; moderate solar output.' },
  Overcast: { emoji: '🌥️', group: 'Cloudy / Overcast', note: 'Overcast sky; low solar yield.' },
  'Light rain shower (night)': { emoji: '🌦️', group: 'Showers', note: 'Passing night shower; check cockpit/hatch seals.' },
  'Light rain shower (day)': { emoji: '🌦️', group: 'Showers', note: 'Passing daytime shower; brief gust shifts possible.' },
  'Drizzle / Light rain': { emoji: '🌧️', group: 'Rain', note: 'Light rain or drizzle; damp decks.' },
  'Heavy rain': { emoji: '🌧️', group: 'Rain', note: 'Heavy rain; visibility may drop.' },
  'Heavy rain shower (day)': { emoji: '⛈️', group: 'Heavy / Convective', note: 'Heavy convective shower; squall gusts possible.' },
  'Sleet / Hail': { emoji: '🌨️', group: 'Winter / Frozen', note: 'Sleet or hail; deck/spray hazard.' },
  'Light snow / Heavy snow': { emoji: '❄️', group: 'Winter / Frozen', note: 'Snow precipitation; cold/icing watch.' },
  'Thunder shower': { emoji: '⛈️', group: 'Heavy / Convective', note: 'Thunder shower; lightning & gust risk.' },
  Thunder: { emoji: '⚡', group: 'Heavy / Convective', note: 'Thunder activity nearby.' },
};

export interface ForecastSlot {
  label: string;
  weatherLabel: MetOfficeWeatherLabel;
  windKn: number;
  gustKn: number;
  windDir: string;
  baroHpa: number;
  rainMm: number;
  waveM: number;
  solarWm2: number;
  note: string;
}

export const initialForecastSlots: Record<'Open-Meteo' | 'Met Office' | 'EUMETSAT', ForecastSlot[]> = {
  'Met Office': [
    { label: '+3h', weatherLabel: 'Sunny intervals', windKn: 14, gustKn: 18, windDir: 'SW 225°', baroHpa: 1016, rainMm: 0.0, waveM: 0.9, solarWm2: 340, note: 'SW 4 · Solent breeze' },
    { label: '+6h', weatherLabel: 'Light rain shower (day)', windKn: 17, gustKn: 23, windDir: 'WSW 240°', baroHpa: 1014, rainMm: 0.8, waveM: 1.1, solarWm2: 210, note: 'Passing shower · gust 23kn' },
    { label: '+12h', weatherLabel: 'Cloudy', windKn: 15, gustKn: 20, windDir: 'W 265°', baroHpa: 1013, rainMm: 0.2, waveM: 1.0, solarWm2: 140, note: 'Veering W · steady' },
    { label: '+24h', weatherLabel: 'Clear night', windKn: 11, gustKn: 15, windDir: 'NW 310°', baroHpa: 1018, rainMm: 0.0, waveM: 0.7, solarWm2: 60, note: 'Easing NW · cool night' },
    { label: '+48h', weatherLabel: 'Sunny day', windKn: 13, gustKn: 17, windDir: 'NNE 025°', baroHpa: 1022, rainMm: 0.0, waveM: 0.8, solarWm2: 410, note: 'High building · good vis' },
  ],
  'Open-Meteo': [
    { label: '+3h', weatherLabel: 'Partly cloudy (night)', windKn: 13.5, gustKn: 17.5, windDir: 'SW 222°', baroHpa: 1016, rainMm: 0.0, waveM: 0.8, solarWm2: 310, note: 'Model blend · SW' },
    { label: '+6h', weatherLabel: 'Drizzle / Light rain', windKn: 16.5, gustKn: 22.0, windDir: 'WSW 238°', baroHpa: 1014, rainMm: 0.6, waveM: 1.1, solarWm2: 190, note: 'Light rain band' },
    { label: '+12h', weatherLabel: 'Overcast', windKn: 14.8, gustKn: 19.2, windDir: 'W 262°', baroHpa: 1013, rainMm: 0.1, waveM: 1.0, solarWm2: 120, note: 'Overcast · moderate' },
    { label: '+24h', weatherLabel: 'Sunny intervals', windKn: 11.4, gustKn: 15.0, windDir: 'NW 308°', baroHpa: 1018, rainMm: 0.0, waveM: 0.7, solarWm2: 290, note: 'Settling NW' },
    { label: '+48h', weatherLabel: 'Sunny day', windKn: 12.8, gustKn: 16.4, windDir: 'NNE 022°', baroHpa: 1021, rainMm: 0.0, waveM: 0.8, solarWm2: 395, note: 'Ridge building' },
  ],
  EUMETSAT: [
    { label: '+3h', weatherLabel: 'Sunny intervals', windKn: 14.2, gustKn: 18.4, windDir: 'SW 226°', baroHpa: 1016, rainMm: 0.0, waveM: 0.9, solarWm2: 330, note: 'IR/VIS clear over Wight' },
    { label: '+6h', weatherLabel: 'Light rain shower (day)', windKn: 17.4, gustKn: 23.5, windDir: 'WSW 242°', baroHpa: 1014, rainMm: 0.9, waveM: 1.2, solarWm2: 180, note: 'Convective cell west' },
    { label: '+12h', weatherLabel: 'Cloudy', windKn: 15.1, gustKn: 19.8, windDir: 'W 266°', baroHpa: 1013, rainMm: 0.2, waveM: 1.0, solarWm2: 135, note: 'Stratus deck clearing' },
    { label: '+24h', weatherLabel: 'Clear night', windKn: 10.9, gustKn: 14.5, windDir: 'NW 312°', baroHpa: 1018, rainMm: 0.0, waveM: 0.7, solarWm2: 50, note: 'Clear channel skies' },
    { label: '+48h', weatherLabel: 'Sunny day', windKn: 13.1, gustKn: 17.0, windDir: 'NNE 024°', baroHpa: 1022, rainMm: 0.0, waveM: 0.8, solarWm2: 405, note: 'High pressure ridge' },
  ],
};

export interface SatFrame {
  step: string;
  weatherLabel: MetOfficeWeatherLabel;
  satSource: string;
  rainMm: number;
  irTemp: string;
  frontOffsetX: number;
  cloudBandY: number;
  summary: string;
}

export const satFrames: SatFrame[] = [
  { step: 'T+0h', weatherLabel: 'Sunny intervals', satSource: 'MSG4 HRV', rainMm: 0.0, irTemp: '-12°C', frontOffsetX: -20, cloudBandY: 74, summary: 'Scattered cumulus over central Channel' },
  { step: 'T+3h', weatherLabel: 'Light rain shower (day)', satSource: 'MSG4 IR10.8', rainMm: 0.7, irTemp: '-24°C', frontOffsetX: 8, cloudBandY: 86, summary: 'Shower band approaching western Solent' },
  { step: 'T+6h', weatherLabel: 'Cloudy', satSource: 'Metop AVHRR', rainMm: 0.2, irTemp: '-18°C', frontOffsetX: 32, cloudBandY: 96, summary: 'Mid-level cloud band crossing Wight' },
  { step: 'T+12h', weatherLabel: 'Clear night', satSource: 'MSG4 IR10.8', rainMm: 0.0, irTemp: '-8°C', frontOffsetX: 55, cloudBandY: 62, summary: 'Clearing behind trough into NW flow' },
];
