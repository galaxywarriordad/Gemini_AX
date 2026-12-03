export type MetOfficeWeatherLabel =
  | 'Sunny day'
  | 'Clear night'
  | 'Sunny intervals'
  | 'Partly cloudy (night)'
  | 'Cloudy'
  | 'Overcast'
  | 'Mist / Fog'
  | 'Drizzle / Light rain'
  | 'Light rain shower (day)'
  | 'Light rain shower (night)'
  | 'Heavy rain'
  | 'Heavy rain shower (day)'
  | 'Thunder shower'
  | 'Thunder'
  | 'Sleet / Hail'
  | 'Light snow / Heavy snow';

export interface TelemetryState {
  depthM: number;
  stwKn: number;
  sogKn: number;
  hdgDeg: number;
  cogDeg: number;
  windKn: number;
  windAngleDeg: number;
  baroHpa: number;
  baroHistory3h: number[];
  baroTrend: 'STEADY' | 'RISING' | 'FALLING';
  batteryV: number;
  batteryPct: number;
  solarW: number;
  roPct: number;
  gpsFix: boolean;
  wpLabel: string;
  wpNm: number;
  shockG: number;
}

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

export interface SatFrame {
  step: string;
  weatherLabel: MetOfficeWeatherLabel;
  satSource: string;
  cloudBandY: number;
  frontOffsetX: number;
  irTemp: string;
  rainMm: number;
  summary: string;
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

export const MET_OFFICE_WEATHER: Record<
  MetOfficeWeatherLabel,
  { emoji: string; group: string; note: string }
> = {
  'Sunny day': {
    emoji: '☀️',
    group: 'Clear, Cloud & Visibility',
    note: 'Standard bright sun.',
  },
  'Clear night': {
    emoji: '🌙',
    group: 'Clear, Cloud & Visibility',
    note: 'Crescent moon for clear night skies.',
  },
  'Sunny intervals': {
    emoji: '⛅',
    group: 'Clear, Cloud & Visibility',
    note: 'Sun behind small cloud.',
  },
  'Partly cloudy (night)': {
    emoji: '☁️',
    group: 'Clear, Cloud & Visibility',
    note: 'Plain cloud for night cloud cover.',
  },
  Cloudy: {
    emoji: '🌥️',
    group: 'Clear, Cloud & Visibility',
    note: 'Sun mostly obscured behind a large cloud.',
  },
  Overcast: {
    emoji: '☁️',
    group: 'Clear, Cloud & Visibility',
    note: 'Solid grey/white cloud for full sky cover.',
  },
  'Mist / Fog': {
    emoji: '🌫️',
    group: 'Clear, Cloud & Visibility',
    note: 'Standard fog/mist cloud glyph.',
  },
  'Drizzle / Light rain': {
    emoji: '🌧️',
    group: 'Rain & Drizzle',
    note: 'Standard rain cloud.',
  },
  'Light rain shower (day)': {
    emoji: '🌦️',
    group: 'Rain & Drizzle',
    note: 'Sun behind rain cloud for intermittent daytime showers.',
  },
  'Light rain shower (night)': {
    emoji: '🌧️',
    group: 'Rain & Drizzle',
    note: 'Nighttime rain shower glyph.',
  },
  'Heavy rain': {
    emoji: '🌧️',
    group: 'Rain & Drizzle',
    note: 'Heavy rain glyph.',
  },
  'Heavy rain shower (day)': {
    emoji: '🌦️',
    group: 'Rain & Drizzle',
    note: 'Daytime heavy shower glyph.',
  },
  'Thunder shower': {
    emoji: '⛈️',
    group: 'Thunder, Sleet, Hail & Snow',
    note: 'Cloud with lightning and rain.',
  },
  Thunder: {
    emoji: '🌩️',
    group: 'Thunder, Sleet, Hail & Snow',
    note: 'Cloud with lightning bolt.',
  },
  'Sleet / Hail': {
    emoji: '🌨️',
    group: 'Thunder, Sleet, Hail & Snow',
    note: 'Cloud with snow/ice pellets.',
  },
  'Light snow / Heavy snow': {
    emoji: '❄️',
    group: 'Thunder, Sleet, Hail & Snow',
    note: 'Snowflake glyph for general snow.',
  },
};

export const monitor1SatelliteImages = [
  {
    src: './wmsMap_2026-12-03T0730_base.png',
    label: '0730 UTC · Base',
  },
  {
    src: './wmsMap_2026-12-03T0730.png',
    label: '0730 UTC · IR/RGB',
  },
  {
    src: './wmsMap_2026-12-03T0745.png',
    label: '0745 UTC · Latest',
  },
] as const;

export const flacTracks = [
  {
    title: 'Three Little Birds',
    album: 'Bob Marley & The Wailers • Legend (1984)',
    spec: '24-BIT · 96.0 kHz · 2,842 kbps',
    elapsed: '1:03',
    duration: '3:00',
    pct: 35,
  },
  {
    title: 'No Woman, No Cry (Live)',
    album: 'Bob Marley & The Wailers • Legend (1984)',
    spec: '24-BIT · 96.0 kHz · 2,610 kbps',
    elapsed: '2:18',
    duration: '7:08',
    pct: 32,
  },
  {
    title: 'Is This Love',
    album: 'Bob Marley & The Wailers • Legend (1984)',
    spec: '24-BIT · 96.0 kHz · 2,754 kbps',
    elapsed: '0:49',
    duration: '3:20',
    pct: 24,
  },
] as const;

export const satFrames: SatFrame[] = [
  {
    step: 'NOW',
    weatherLabel: 'Sunny intervals',
    satSource: 'EUMETSAT MSG IR10.8',
    cloudBandY: 98,
    frontOffsetX: 0,
    irTemp: '-24°C',
    rainMm: 0.4,
    summary: 'Sunny intervals over Central Solent; light rain approaching from SW.',
  },
  {
    step: '+3h',
    weatherLabel: 'Light rain shower (day)',
    satSource: 'EUMETSAT HRV / VIS',
    cloudBandY: 112,
    frontOffsetX: 26,
    irTemp: '-29°C',
    rainMm: 2.8,
    summary: 'Light rain shower (day) across Wight and Portland; visibility dropping in showers.',
  },
  {
    step: '+6h',
    weatherLabel: 'Heavy rain',
    satSource: 'EUMETSAT IR10.8 + SOLAR',
    cloudBandY: 128,
    frontOffsetX: 54,
    irTemp: '-33°C',
    rainMm: 4.2,
    summary: 'Heavy rain & overcast cloud over Channel; solar irradiance dipping.',
  },
  {
    step: '+12h',
    weatherLabel: 'Cloudy',
    satSource: 'EUMETSAT POST-FRONTAL',
    cloudBandY: 82,
    frontOffsetX: 88,
    irTemp: '-14°C',
    rainMm: 0.2,
    summary: 'Cloudy behind trough with easing rain and lighter swell.',
  },
];

export const initialForecastSlots: Record<'Open-Meteo' | 'Met Office' | 'EUMETSAT', ForecastSlot[]> = {
  'Open-Meteo': [
    { label: '+3h', weatherLabel: 'Sunny intervals', windKn: 14.2, gustKn: 19.0, windDir: 'SW 225°', baroHpa: 1016, rainMm: 0.4, waveM: 0.8, solarWm2: 240, note: 'Sunny intervals · slight chop' },
    { label: '+6h', weatherLabel: 'Light rain shower (day)', windKn: 16.5, gustKn: 22.0, windDir: 'WSW 245°', baroHpa: 1014, rainMm: 2.6, waveM: 1.0, solarWm2: 185, note: 'Light rain shower (day) · flood backing' },
    { label: '+12h', weatherLabel: 'Heavy rain', windKn: 18.8, gustKn: 25.0, windDir: 'W 268°', baroHpa: 1011, rainMm: 4.5, waveM: 1.3, solarWm2: 90, note: 'Heavy rain & gusts · Solent' },
    { label: '+24h', weatherLabel: 'Cloudy', windKn: 12.4, gustKn: 16.5, windDir: 'NW 310°', baroHpa: 1015, rainMm: 0.6, waveM: 0.9, solarWm2: 310, note: 'Cloudy · easing rain' },
    { label: '+48h', weatherLabel: 'Sunny day', windKn: 9.5, gustKn: 13.0, windDir: 'NNE 025°', baroHpa: 1021, rainMm: 0.0, waveM: 0.6, solarWm2: 360, note: 'Sunny day · light cloud' },
  ],
  'Met Office': [
    { label: '+3h', weatherLabel: 'Sunny intervals', windKn: 15.0, gustKn: 20.5, windDir: 'SW 220°', baroHpa: 1016, rainMm: 0.5, waveM: 0.9, solarWm2: 225, note: 'Sunny intervals · overcast/rain' },
    { label: '+6h', weatherLabel: 'Light rain shower (day)', windKn: 17.5, gustKn: 24.0, windDir: 'WSW 240°', baroHpa: 1013, rainMm: 3.1, waveM: 1.1, solarWm2: 165, note: 'Light rain shower (day) · coastal band' },
    { label: '+12h', weatherLabel: 'Heavy rain', windKn: 19.5, gustKn: 26.5, windDir: 'W 270°', baroHpa: 1010, rainMm: 5.0, waveM: 1.4, solarWm2: 75, note: 'Heavy rain · mod/rough' },
    { label: '+24h', weatherLabel: 'Cloudy', windKn: 13.0, gustKn: 17.0, windDir: 'NW 315°', baroHpa: 1016, rainMm: 0.8, waveM: 0.9, solarWm2: 295, note: 'Cloudy · vis improving' },
    { label: '+48h', weatherLabel: 'Sunny day', windKn: 10.0, gustKn: 13.5, windDir: 'NE 040°', baroHpa: 1022, rainMm: 0.0, waveM: 0.6, solarWm2: 345, note: 'Sunny day · calm spells' },
  ],
  EUMETSAT: [
    { label: '+3h', weatherLabel: 'Overcast', windKn: 14.5, gustKn: 19.5, windDir: 'SW 225°', baroHpa: 1016, rainMm: 0.3, waveM: 0.8, solarWm2: 230, note: 'Overcast IR · cloud deck' },
    { label: '+6h', weatherLabel: 'Drizzle / Light rain', windKn: 17.0, gustKn: 23.0, windDir: 'WSW 245°', baroHpa: 1013, rainMm: 2.4, waveM: 1.1, solarWm2: 150, note: 'Drizzle / Light rain frontal cell' },
    { label: '+12h', weatherLabel: 'Heavy rain shower (day)', windKn: 18.5, gustKn: 24.5, windDir: 'W 265°', baroHpa: 1011, rainMm: 3.8, waveM: 1.3, solarWm2: 80, note: 'Heavy rain shower (day) across Channel' },
    { label: '+24h', weatherLabel: 'Partly cloudy (night)', windKn: 12.0, gustKn: 16.0, windDir: 'NW 305°', baroHpa: 1015, rainMm: 0.5, waveM: 0.9, solarWm2: 305, note: 'Partly cloudy (night) post-front' },
    { label: '+48h', weatherLabel: 'Clear night', windKn: 9.0, gustKn: 12.5, windDir: 'NNE 030°', baroHpa: 1020, rainMm: 0.0, waveM: 0.6, solarWm2: 350, note: 'Clear night · low cloud cover' },
  ],
};

export const scenarioPresets: Record<string, TelemetryState> = {
  'Normal Passage': {
    depthM: 12.4,
    stwKn: 6.2,
    sogKn: 5.8,
    hdgDeg: 264,
    cogDeg: 245,
    windKn: 14.2,
    windAngleDeg: -38,
    baroHpa: 1016,
    baroHistory3h: [1016, 1016, 1016, 1016],
    baroTrend: 'STEADY',
    batteryV: 13.3,
    batteryPct: 84,
    solarW: 126,
    roPct: 78,
    gpsFix: true,
    wpLabel: 'HURST N',
    wpNm: 4.3,
    shockG: 0.0,
  },
  'Spring Set/Drift': {
    depthM: 9.6,
    stwKn: 5.5,
    sogKn: 7.4,
    hdgDeg: 252,
    cogDeg: 284,
    windKn: 18.5,
    windAngleDeg: 52,
    baroHpa: 1012,
    baroHistory3h: [1017, 1015, 1014, 1012],
    baroTrend: 'FALLING',
    batteryV: 13.2,
    batteryPct: 82,
    solarW: 95,
    roPct: 77,
    gpsFix: true,
    wpLabel: 'NEEDLES',
    wpNm: 7.8,
    shockG: 0.2,
  },
  'Shoal Alert': {
    depthM: 3.1,
    stwKn: 4.1,
    sogKn: 3.7,
    hdgDeg: 78,
    cogDeg: 86,
    windKn: 11.0,
    windAngleDeg: 24,
    baroHpa: 1015,
    baroHistory3h: [1013, 1014, 1014, 1015],
    baroTrend: 'RISING',
    batteryV: 13.1,
    batteryPct: 80,
    solarW: 110,
    roPct: 76,
    gpsFix: true,
    wpLabel: 'COWES ENT',
    wpNm: 1.4,
    shockG: 0.1,
  },
  'Shock / MOB': {
    depthM: 8.8,
    stwKn: 6.6,
    sogKn: 6.1,
    hdgDeg: 215,
    cogDeg: 210,
    windKn: 22.4,
    windAngleDeg: -65,
    baroHpa: 1004,
    baroHistory3h: [1012, 1009, 1006, 1004],
    baroTrend: 'FALLING',
    batteryV: 13.0,
    batteryPct: 79,
    solarW: 68,
    roPct: 75,
    gpsFix: true,
    wpLabel: 'MOB MARK',
    wpNm: 0.2,
    shockG: 3.4,
  },
};

export const targets = [
  { name: 'SOLENT SPIRIT', type: 'Sailing', range: 1.2, cpa: 0.6, speed: 5.1 },
  { name: 'WIGHT SKY', type: 'Passenger', range: 2.4, cpa: 0.8, speed: 12.6 },
  { name: 'SEAFARER', type: 'Sailing', range: 3.1, cpa: 1.4, speed: 6.2 },
  { name: 'NORDIC BREEZE', type: 'Cargo', range: 4.8, cpa: 2.1, speed: 10.4 },
  { name: 'NEEDLES STAR', type: 'Fishing', range: 6.2, cpa: 2.9, speed: 7.0 },
  { name: 'COWES TRADER', type: 'Pilot', range: 8.5, cpa: 3.6, speed: 9.2 },
];

export const rails = [
  { name: 'Watchkeeper', node: 'Cubie A5E · Rail 1', watts: 10.2 },
  { name: 'Display host', node: 'Zero · Rail 2', watts: 6.4 },
  { name: 'Displays & audio', node: 'ZSUS × 2 · Rail 3', watts: 14.8 },
];

export const chartDeck = [
  {
    id: 'coastal',
    title: 'Coastal / Sailing Chart',
    subtitle: 'Central Solent & Needles Channel · Passage & Tidal Atlas',
    scale: '1:75,000 · SCALE 18 NM',
    stream: 'SPRING FLOOD · 1.8 kn WSW (245°)',
    contour: 'M 40 120 Q 170 95, 290 125 T 550 115',
    shoal: 'M 55 245 Q 210 215, 360 250 T 565 235',
    note: 'Coastal passage planning, leading marks, fairway buoys & hourly tidal stream vectors.',
  },
  {
    id: 'harbour',
    title: 'Harbour / Approach Chart',
    subtitle: 'Cowes & Portsmouth Approach · Pilotage & Berthing',
    scale: '1:12,500 · SCALE 3.0 NM',
    stream: 'SLACK -> EBB · 0.9 kn ENE (068°)',
    contour: 'M 45 105 L 185 105 L 235 148 L 555 148',
    shoal: 'M 65 230 C 175 255, 315 190, 550 225',
    note: 'Harbour entrance soundings, channel markers, ferry lanes & close-quarters approach detail.',
  },
  {
    id: 'routeing',
    title: 'Weather / Routeing & Tidal',
    subtitle: 'English Channel Surface Flow · Wind, Pressure & Tidal Atlas',
    scale: 'ROUTEING · 60 NM WINDOW',
    stream: 'SW 14 kn (225°) · BARO 1016 hPa',
    contour: 'M 35 135 C 150 75, 320 185, 560 110',
    shoal: 'M 40 225 C 185 180, 350 265, 565 205',
    note: 'Wind vectors, sea-state bands, tidal stream atlas overlay & passage leg timing.',
  },
] as const;

export const button =
  'min-h-11 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]';

export const seaMapUrl =
  'https://map.openseamap.org/?googsrc=ai-uk&zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';
