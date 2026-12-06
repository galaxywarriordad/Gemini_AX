export const button =
  'min-h-9 cursor-pointer rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8]';

export type TideVerificationStatus =
  | 'UnverifiedMissingData'
  | 'StaleData'
  | 'Verified';

export interface MarineStreamHealth {
  valid: boolean;
  ageMs: number;
}

export interface NavTelemetrySlice {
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
  tideStatus: TideVerificationStatus;
  gnssHealth: MarineStreamHealth;
  navHealth: MarineStreamHealth;
}

export interface HydroWeatherSlice {
  windKn: number;
  windAngleDeg: number;
  baroHpa: number;
  baroTrend: 'FALLING' | 'STEADY' | 'RISING';
  baroHistory3h: number[];
  msiHealth: MarineStreamHealth;
}

export interface TrafficPowerSlice {
  batteryV: number;
  batteryPct: number;
  netCurrentA: number;
  chargeSource: 'solar' | 'alternator' | 'shore' | 'bank';
  solarW: number;
  freezerTempC: number;
  tankPct: number;
  roPct: number;
  bilgeDry: boolean;
  aisHealth: MarineStreamHealth;
}

export interface TelemetryState {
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
  tideStatus: TideVerificationStatus;
  windKn: number;
  windAngleDeg: number;
  baroHpa: number;
  baroTrend: 'FALLING' | 'STEADY' | 'RISING';
  baroHistory3h: number[];
  batteryV: number;
  batteryPct: number;
  netCurrentA: number;
  chargeSource: 'solar' | 'alternator' | 'shore' | 'bank';
  solarW: number;
  freezerTempC: number;
  tankPct: number;
  roPct: number;
  bilgeDry: boolean;
  wpLabel: string;
  wpNm: number;
  ttwMin: number;
  etaUtc: string;
  chartScaleK: number;
  nav: NavTelemetrySlice;
  hydroWeather: HydroWeatherSlice;
  trafficPower: TrafficPowerSlice;
}

export interface NavProfile {
  orientation: 'North-Up' | 'Course-Up' | 'Head-Up';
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

export const monitor1SatelliteImages = [
  {
    src: './wmsMap_2026-12-03T0730.png',
    label: '07:30 UTC · WMS Overlay',
  },
  {
    src: './wmsMap_2026-12-03T0730_base.png',
    label: '07:30 UTC · Base Layer',
  },
  {
    src: './wmsMap_2026-12-03T0745.png',
    label: '07:45 UTC · WMS Overlay',
  },
] as const;

export const rails = [
  {
    name: 'Rail 1 · Watchkeeper & Comms',
    node: 'Radxa Cubie A5E · Signal K · NMEA/AIS',
    watts: 10.4,
  },
  {
    name: 'Rail 2 · Cabin Displays & Nav Host',
    node: '2 × 15:10 Displays · OpenCPN / AvNav',
    watts: 28.6,
  },
  {
    name: 'Rail 3 · Audio & Exterior Repeater',
    node: 'FLAC_AX DAC · 792×272 1-bit E-Paper',
    watts: 4.2,
  },
] as const;

export const targets = [
  { name: 'SOLENT SPIRIT', range: 1.2, cpa: 0.6, speed: 11.4 },
  { name: 'WIGHT SKY', range: 2.4, cpa: 0.8, speed: 9.2 },
  { name: 'SEAFARER', range: 3.1, cpa: 1.4, speed: 7.5 },
  { name: 'NORDIC BREEZE', range: 4.8, cpa: 2.1, speed: 6.8 },
  { name: 'NEEDLES STAR', range: 6.2, cpa: 2.9, speed: 14.0 },
  { name: 'COWES TRADER', range: 8.5, cpa: 3.6, speed: 8.1 },
] as const;

function makePreset(
  base: Omit<TelemetryState, 'nav' | 'hydroWeather' | 'trafficPower'>
): TelemetryState {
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
      gnssHealth: { valid: base.fixAgeMs <= 5000, ageMs: base.fixAgeMs },
      navHealth: { valid: true, ageMs: 420 },
    },
    hydroWeather: {
      windKn: base.windKn,
      windAngleDeg: base.windAngleDeg,
      baroHpa: base.baroHpa,
      baroTrend: base.baroTrend,
      baroHistory3h: [...base.baroHistory3h],
      msiHealth: { valid: true, ageMs: 180000 },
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
      aisHealth: { valid: true, ageMs: 28000 },
    },
  };
}

export const scenarioPresets: Record<string, TelemetryState> = {
  'Normal Passage': makePreset({
    depthM: 12.8,
    stwKn: 5.4,
    sogKn: 5.5,
    hdgDeg: 252,
    cogDeg: 242,
    rollDeg: -4.5,
    pitchDeg: 1.8,
    rotDegPerMin: 2.0,
    fixAgeMs: 850,
    hdop: 0.9,
    wgs84DatumOk: true,
    tideStatus: 'UnverifiedMissingData',
    windKn: 16.0,
    windAngleDeg: -35,
    baroHpa: 1016,
    baroTrend: 'STEADY',
    baroHistory3h: [1017, 1017, 1016, 1016],
    batteryV: 13.3,
    batteryPct: 84,
    netCurrentA: 6.8,
    chargeSource: 'solar',
    solarW: 165,
    freezerTempC: -18.0,
    tankPct: 78,
    roPct: 0,
    bilgeDry: true,
    wpLabel: 'HURST N',
    wpNm: 4.3,
    ttwMin: 47,
    etaUtc: '15:19 UTC',
    chartScaleK: 25000,
  }),
  'Shoal Alert': makePreset({
    depthM: 3.6,
    stwKn: 4.8,
    sogKn: 5.2,
    hdgDeg: 215,
    cogDeg: 198,
    rollDeg: -7.2,
    pitchDeg: 2.4,
    rotDegPerMin: 5.0,
    fixAgeMs: 920,
    hdop: 1.0,
    wgs84DatumOk: true,
    tideStatus: 'StaleData',
    windKn: 19.5,
    windAngleDeg: -48,
    baroHpa: 1011,
    baroTrend: 'FALLING',
    baroHistory3h: [1014, 1013, 1012, 1011],
    batteryV: 13.1,
    batteryPct: 72,
    netCurrentA: -2.6,
    chargeSource: 'solar',
    solarW: 95,
    freezerTempC: -18.2,
    tankPct: 64,
    roPct: 0,
    bilgeDry: true,
    wpLabel: 'BRAMBLE',
    wpNm: 1.8,
    ttwMin: 21,
    etaUtc: '14:53 UTC',
    chartScaleK: 12000,
  }),
  'Shock / MOB': makePreset({
    depthM: 9.4,
    stwKn: 6.2,
    sogKn: 6.0,
    hdgDeg: 180,
    cogDeg: 186,
    rollDeg: -14.0,
    pitchDeg: 5.2,
    rotDegPerMin: 18.0,
    fixAgeMs: 600,
    hdop: 0.8,
    wgs84DatumOk: true,
    tideStatus: 'Verified',
    windKn: 24.0,
    windAngleDeg: 52,
    baroHpa: 1006,
    baroTrend: 'FALLING',
    baroHistory3h: [1010, 1009, 1007, 1006],
    batteryV: 12.9,
    batteryPct: 58,
    netCurrentA: -8.4,
    chargeSource: 'bank',
    solarW: 55,
    freezerTempC: -17.6,
    tankPct: 55,
    roPct: 0,
    bilgeDry: false,
    wpLabel: 'DATUM MK',
    wpNm: 0.4,
    ttwMin: 4,
    etaUtc: '14:36 UTC',
    chartScaleK: 10000,
  }),
};

export interface ForecastSlot {
  label: string;
  windKn: number;
  gustKn: number;
  windDir: string;
  baroHpa: number;
  rainMm: number;
  waveM: number;
  solarWm2: number;
  weatherLabel: MetOfficeWeatherLabel;
  note: string;
}

export const MET_OFFICE_WEATHER = {
  'Sunny day': { emoji: '☀️', group: 'Clear / Dry', note: 'Bright solar window' },
  'Partly cloudy (day)': { emoji: '⛅', group: 'Dry / Mixed', note: 'Variable cloud & gusts' },
  Cloudy: { emoji: '☁️', group: 'Overcast', note: 'Filtered solar output' },
  'Light rain': { emoji: '🌦️', group: 'Precipitation', note: 'Deck spray & damp decks' },
  'Heavy rain': { emoji: '⛈️', group: 'Squall / Rain', note: 'Reduced vis & squall risk' },
  Fog: { emoji: '🌫️', group: 'Visibility', note: 'Low visibility watch' },
} as const;

export type MetOfficeWeatherLabel = keyof typeof MET_OFFICE_WEATHER;

export const initialForecastSlots: Record<
  'Met Office' | 'Open-Meteo' | 'EUMETSAT',
  ForecastSlot[]
> = {
  'Met Office': [
    {
      label: 'Now',
      windKn: 16,
      gustKn: 21,
      windDir: 'SW',
      baroHpa: 1016,
      rainMm: 0.0,
      waveM: 0.9,
      solarWm2: 420,
      weatherLabel: 'Partly cloudy (day)',
      note: 'Solent breeze SW · steady watch',
    },
    {
      label: '+3h',
      windKn: 20,
      gustKn: 30,
      windDir: 'WSW',
      baroHpa: 1013,
      rainMm: 1.4,
      waveM: 1.3,
      solarWm2: 210,
      weatherLabel: 'Light rain',
      note: 'Gust spread +10k · baro dipping',
    },
    {
      label: '+6h',
      windKn: 23,
      gustKn: 34,
      windDir: 'W',
      baroHpa: 1010,
      rainMm: 3.2,
      waveM: 1.6,
      solarWm2: 110,
      weatherLabel: 'Heavy rain',
      note: 'Squall cells · veer toward W',
    },
    {
      label: '+9h',
      windKn: 15,
      gustKn: 20,
      windDir: 'WNW',
      baroHpa: 1013,
      rainMm: 0.2,
      waveM: 1.1,
      solarWm2: 340,
      weatherLabel: 'Partly cloudy (day)',
      note: 'Post-front easing & clearing',
    },
    {
      label: '+12h',
      windKn: 12,
      gustKn: 16,
      windDir: 'NW',
      baroHpa: 1016,
      rainMm: 0.0,
      waveM: 0.8,
      solarWm2: 490,
      weatherLabel: 'Sunny day',
      note: 'Settled breeze · good solar',
    },
  ],
  'Open-Meteo': [
    {
      label: 'Now',
      windKn: 15,
      gustKn: 19,
      windDir: 'SW',
      baroHpa: 1016,
      rainMm: 0.0,
      waveM: 0.8,
      solarWm2: 440,
      weatherLabel: 'Partly cloudy (day)',
      note: 'Model agreement on current breeze',
    },
    {
      label: '+3h',
      windKn: 15,
      gustKn: 22,
      windDir: 'SW',
      baroHpa: 1015,
      rainMm: 0.4,
      waveM: 1.0,
      solarWm2: 290,
      weatherLabel: 'Cloudy',
      note: 'Later trough timing vs Met Office',
    },
    {
      label: '+6h',
      windKn: 18,
      gustKn: 26,
      windDir: 'WSW',
      baroHpa: 1012,
      rainMm: 1.6,
      waveM: 1.3,
      solarWm2: 160,
      weatherLabel: 'Light rain',
      note: 'Moderate gust spread +8k',
    },
    {
      label: '+9h',
      windKn: 14,
      gustKn: 18,
      windDir: 'W',
      baroHpa: 1014,
      rainMm: 0.0,
      waveM: 1.0,
      solarWm2: 360,
      weatherLabel: 'Partly cloudy (day)',
      note: 'Swell moderating',
    },
    {
      label: '+12h',
      windKn: 11,
      gustKn: 15,
      windDir: 'NW',
      baroHpa: 1017,
      rainMm: 0.0,
      waveM: 0.7,
      solarWm2: 510,
      weatherLabel: 'Sunny day',
      note: 'High pressure ridge building',
    },
  ],
  EUMETSAT: [
    {
      label: 'Now',
      windKn: 17,
      gustKn: 22,
      windDir: 'SW',
      baroHpa: 1015,
      rainMm: 0.1,
      waveM: 0.9,
      solarWm2: 390,
      weatherLabel: 'Partly cloudy (day)',
      note: 'IR/VIS scan · scattered cells',
    },
    {
      label: '+3h',
      windKn: 21,
      gustKn: 32,
      windDir: 'WSW',
      baroHpa: 1012,
      rainMm: 2.0,
      waveM: 1.4,
      solarWm2: 170,
      weatherLabel: 'Heavy rain',
      note: 'Convective line approaching W',
    },
    {
      label: '+6h',
      windKn: 20,
      gustKn: 29,
      windDir: 'W',
      baroHpa: 1011,
      rainMm: 2.1,
      waveM: 1.5,
      solarWm2: 140,
      weatherLabel: 'Light rain',
      note: 'Gusty squall wake',
    },
    {
      label: '+9h',
      windKn: 15,
      gustKn: 20,
      windDir: 'WNW',
      baroHpa: 1013,
      rainMm: 0.1,
      waveM: 1.1,
      solarWm2: 330,
      weatherLabel: 'Partly cloudy (day)',
      note: 'Cell dissipation',
    },
    {
      label: '+12h',
      windKn: 12,
      gustKn: 16,
      windDir: 'NW',
      baroHpa: 1016,
      rainMm: 0.0,
      waveM: 0.8,
      solarWm2: 470,
      weatherLabel: 'Sunny day',
      note: 'Clear satellite channel',
    },
  ],
};

export const satFrames = [
  {
    step: 'T-60m',
    satSource: 'MSG IR 10.8µm',
    irTemp: '-18°C',
    weatherLabel: 'Partly cloudy (day)' as MetOfficeWeatherLabel,
    rainMm: 0.0,
    frontOffsetX: -24,
    cloudBandY: 54,
    summary: 'Pre-frontal cloud band approaching western Solent',
  },
  {
    step: 'T-30m',
    satSource: 'MSG HRV + IR',
    irTemp: '-26°C',
    weatherLabel: 'Light rain' as MetOfficeWeatherLabel,
    rainMm: 1.2,
    frontOffsetX: 0,
    cloudBandY: 60,
    summary: 'Shower line tightening over Needles / Hurst approach',
  },
  {
    step: 'NOW',
    satSource: 'MSG IR 10.8µm',
    irTemp: '-32°C',
    weatherLabel: 'Heavy rain' as MetOfficeWeatherLabel,
    rainMm: 2.8,
    frontOffsetX: 20,
    cloudBandY: 64,
    summary: 'Active squall core crossing channel · monitor gusts',
  },
  {
    step: '+30m',
    satSource: 'MSG IR 10.8µm',
    irTemp: '-21°C',
    weatherLabel: 'Partly cloudy (day)' as MetOfficeWeatherLabel,
    rainMm: 0.3,
    frontOffsetX: 36,
    cloudBandY: 56,
    summary: 'Trailing edge clearing with veering breeze',
  },
] as const;

export const chartDeck = [
  {
    id: 'coastal',
    title: 'Western Solent · Coastal Passage',
    subtitle: 'Needles Channel to Hurst Narrows · Tidal stream & shoal watch',
    scale: '1:25,000',
    stream: 'NMEA 0183 / UDP · COASTAL',
    contour: 'M 30 70 Q 190 55 340 95 T 570 85',
    shoal: 'M 30 145 Q 210 120 370 165 T 570 155',
    note: 'Watch east-going stream set across Shingles & Hurst sandbanks.',
  },
  {
    id: 'harbour',
    title: 'Cowes & Medina · Harbour Approach',
    subtitle: 'Ferry lane & harbour entrance · Close-quarters CPA check',
    scale: '1:12,500',
    stream: 'AIS + CHART · HARBOUR',
    contour: 'M 25 85 C 150 40, 310 130, 575 75',
    shoal: 'M 25 160 C 170 125, 320 195, 575 150',
    note: 'Keep ferry & commercial traffic lanes clear; verify visual marks.',
  },
  {
    id: 'routeing',
    title: 'Channel & Lyme Bay · Offshore Routeing',
    subtitle: 'Offshore leg planning · Depth contour & wind/baro trend',
    scale: '1:75,000',
    stream: 'SIGNAL K · ROUTEING',
    contour: 'M 25 60 L 210 95 L 390 72 L 575 110',
    shoal: 'M 25 175 L 220 155 L 400 185 L 575 160',
    note: 'Compare baro tendency, gust spread, and LiFePO4 runway before offshore legs.',
  },
] as const;

export const flacTracks = [
  {
    title: 'Is This Love',
    album: 'Legend (Remastered)',
    spec: '24-bit / 96kHz FLAC · Bit-Perfect',
    pct: 38,
    elapsed: '1:28',
    duration: '3:52',
  },
  {
    title: 'No Woman, No Cry (Live)',
    album: 'Legend (Remastered)',
    spec: '24-bit / 96kHz FLAC · Bit-Perfect',
    pct: 52,
    elapsed: '3:41',
    duration: '7:10',
  },
  {
    title: 'Three Little Birds',
    album: 'Legend (Remastered)',
    spec: '24-bit / 96kHz FLAC · Bit-Perfect',
    pct: 24,
    elapsed: '0:43',
    duration: '3:00',
  },
  {
    title: 'Redemption Song',
    album: 'Legend (Remastered)',
    spec: '24-bit / 96kHz FLAC · Bit-Perfect',
    pct: 67,
    elapsed: '2:32',
    duration: '3:48',
  },
] as const;
