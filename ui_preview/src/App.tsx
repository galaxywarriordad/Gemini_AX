import { useEffect, useState, type PointerEvent } from 'react';

type IconName =
  | 'grid'
  | 'screen'
  | 'paper'
  | 'power'
  | 'settings'
  | 'anchor'
  | 'arrow'
  | 'sun'
  | 'bell'
  | 'check'
  | 'expand'
  | 'waves'
  | 'close';

function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    screen: 'M3 4h18v13H3z M8 21h8 M12 17v4',
    paper: 'M3 5h18v14H3z M7 9h5 M7 13h10 M17 9h.01',
    power: 'M12 2v10 M6 5a9 9 0 1 0 12 0',
    settings: 'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M9 15v6',
    anchor: 'M12 3v17 M8 6h8 M4 13v3a8 8 0 0 0 16 0v-3 M1 16l3-3 3 3 M17 16l3-3 3 3',
    arrow: 'M5 12h14 M14 7l5 5-5 5',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',
    bell: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 21h4',
    check: 'M5 12l4 4L19 6',
    expand: 'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6',
    waves: 'M2 7q3-4 6 0t6 0 6 0 M2 12q3-4 6 0t6 0 6 0 M2 17q3-4 6 0t6 0 6 0',
    close: 'M6 6l12 12 M6 18L18 6',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

type MetOfficeWeatherLabel =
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

const MET_OFFICE_WEATHER: Record<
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

const monitor1SatelliteImages = [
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

const flacTracks = [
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

interface TelemetryState {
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

interface ForecastSlot {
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

interface SatFrame {
  step: string;
  weatherLabel: MetOfficeWeatherLabel;
  satSource: string;
  cloudBandY: number;
  frontOffsetX: number;
  irTemp: string;
  rainMm: number;
  summary: string;
}

const satFrames: SatFrame[] = [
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

const initialForecastSlots: Record<'Open-Meteo' | 'Met Office' | 'EUMETSAT', ForecastSlot[]> = {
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

const scenarioPresets: Record<string, TelemetryState> = {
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

const targets = [
  { name: 'SOLENT SPIRIT', type: 'Sailing', range: 1.2, cpa: 0.6, speed: 5.1 },
  { name: 'WIGHT SKY', type: 'Passenger', range: 2.4, cpa: 0.8, speed: 12.6 },
  { name: 'SEAFARER', type: 'Sailing', range: 3.1, cpa: 1.4, speed: 6.2 },
  { name: 'NORDIC BREEZE', type: 'Cargo', range: 4.8, cpa: 2.1, speed: 10.4 },
  { name: 'NEEDLES STAR', type: 'Fishing', range: 6.2, cpa: 2.9, speed: 7.0 },
  { name: 'COWES TRADER', type: 'Pilot', range: 8.5, cpa: 3.6, speed: 9.2 },
];

const rails = [
  { name: 'Watchkeeper', node: 'Cubie A5E · Rail 1', watts: 10.2 },
  { name: 'Display host', node: 'Zero · Rail 2', watts: 6.4 },
  { name: 'Displays & audio', node: 'ZSUS × 2 · Rail 3', watts: 14.8 },
];

const chartDeck = [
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

const button =
  'min-h-11 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]';

const seaMapUrl =
  'https://map.openseamap.org/?googsrc=ai-uk&zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';

interface NavProfile {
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

function DepthGaugeCard({
  depthM,
  safetyDepthM,
}: {
  depthM: number;
  safetyDepthM: number;
}) {
  const clearanceM = +(depthM - safetyDepthM).toFixed(1);
  const shoalRisk = clearanceM < 1.5;
  const maxDepthScale = Math.max(20, Math.ceil(depthM * 1.15));
  const depthPct = Math.min(100, Math.max(4, (depthM / maxDepthScale) * 100));
  const safePct = Math.min(95, Math.max(4, (safetyDepthM / maxDepthScale) * 100));

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">DEPTH &amp; KEEL</span>
        <span className={shoalRisk ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
          {shoalRisk ? 'SHALLOW' : `CLR ${clearanceM}m`}
        </span>
      </div>
      <div className="my-1 flex items-baseline justify-between">
        <span className={`text-xl font-bold ${shoalRisk ? 'text-[#EF4444]' : 'text-[#F8FAFC]'}`}>
          {depthM.toFixed(1)} <span className="text-[11px] text-[#38BDF8]">m</span>
        </span>
        <span className="text-[11px] font-semibold text-[#F59E0B]">
          Safe {safetyDepthM.toFixed(1)}m
        </span>
      </div>
      <div>
        <div className="relative h-3.5 overflow-hidden rounded border border-[#38BDF8]/40 bg-[#070B10]">
          <div
            className={`h-full transition-all duration-300 ${
              shoalRisk ? 'bg-[#EF4444]' : 'bg-[#38BDF8]'
            }`}
            style={{ width: `${depthPct}%` }}
          />
          <div
            title={`Safety contour ${safetyDepthM.toFixed(1)}m`}
            className="absolute inset-y-0 w-0.5 bg-[#F59E0B]"
            style={{ left: `${safePct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#38BDF8]">
          <span>0m</span>
          <span className="text-[#F59E0B]">| Safe {safetyDepthM.toFixed(1)}m</span>
          <span>{maxDepthScale}m</span>
        </div>
      </div>
    </div>
  );
}

function SpeedGaugeCard({ stwKn, sogKn }: { stwKn: number; sogKn: number }) {
  const maxSpeedScale = Math.max(12, Math.ceil(Math.max(stwKn, sogKn) * 1.25));
  const stwPct = Math.min(100, Math.max(5, (stwKn / maxSpeedScale) * 100));
  const sogPct = Math.min(100, Math.max(5, (sogKn / maxSpeedScale) * 100));
  const deltaKn = +(sogKn - stwKn).toFixed(1);

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">STW vs SOG</span>
        <span className={deltaKn >= 0 ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
          {deltaKn >= 0 ? `+${deltaKn}` : deltaKn} kn
        </span>
      </div>

      <div className="my-1 space-y-1.5 text-[11px]">
        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#38BDF8]">STW</span>
            <span className="text-xs font-bold text-[#F8FAFC]">{stwKn.toFixed(1)} kn</span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${stwPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#22C55E]">SOG</span>
            <span className="text-xs font-bold text-[#F8FAFC]">{sogKn.toFixed(1)} kn</span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#22C55E] transition-all duration-300"
              style={{ width: `${sogPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function WindDialGauge({ angleDeg }: { angleDeg: number }) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const tipX = 90 + Math.cos(rad) * 74;
  const tipY = 90 + Math.sin(rad) * 74;

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Wind angle dial"
      >
        <circle cx="90" cy="90" r="80" fill="#090A0D" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="3" />
        <circle cx="90" cy="90" r="52" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="90" y1="6" x2="90" y2="174" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
        <line x1="6" y1="90" x2="174" y2="90" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#F59E0B">B</text>
        <text x="12" y="96" fontSize="15" fontWeight="800" fill="#EF4444">P</text>
        <text x="157" y="96" fontSize="15" fontWeight="800" fill="#22C55E">S</text>
        <line x1="90" y1="90" x2={tipX} y2={tipY} stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx={tipX} cy={tipY} r="6.5" fill="#22C55E" />
        <circle cx="90" cy="90" r="7" fill="#F59E0B" />
      </svg>
    </div>
  );
}

function HeadingCogDial({ hdgDeg, cogDeg }: { hdgDeg: number; cogDeg: number }) {
  const hRad = ((hdgDeg - 90) * Math.PI) / 180;
  const cRad = ((cogDeg - 90) * Math.PI) / 180;
  const hX = 90 + Math.cos(hRad) * 74;
  const hY = 90 + Math.sin(hRad) * 74;
  const cX = 90 + Math.cos(cRad) * 65;
  const cY = 90 + Math.sin(cRad) * 65;

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Heading and course over ground dial"
      >
        <circle cx="90" cy="90" r="80" fill="#090A0D" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="3" />
        <circle cx="90" cy="90" r="52" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="90" y1="6" x2="90" y2="174" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="6" y1="90" x2="174" y2="90" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#38BDF8">N</text>
        <line x1="90" y1="90" x2={hX} y2={hY} stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx={hX} cy={hY} r="6" fill="#F59E0B" />
        <line x1="90" y1="90" x2={cX} y2={cY} stroke="#22C55E" strokeWidth="3.6" strokeDasharray="6 3" strokeLinecap="round" />
        <circle cx={cX} cy={cY} r="6" fill="#22C55E" />
        <circle cx="90" cy="90" r="6.5" fill="#F8FAFC" />
      </svg>
    </div>
  );
}

function BarometerGauge({
  hpa,
  trend,
  history3h,
}: {
  hpa: number;
  trend: TelemetryState['baroTrend'];
  history3h: number[];
}) {
  const series = history3h.length >= 2 ? history3h : [hpa, hpa, hpa, hpa];
  const delta3h = series[series.length - 1] - series[0];
  const minVal = Math.min(...series) - 1;
  const maxVal = Math.max(...series) + 1;
  const span = Math.max(1, maxVal - minVal);

  const coords = series.map((val, i) => {
    const x = 10 + (i / Math.max(1, series.length - 1)) * 116;
    const y = 34 - ((val - minVal) / span) * 26;
    return { x, y, val };
  });
  const polylinePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');

  const trendColor =
    trend === 'FALLING' ? 'text-[#EF4444]' : trend === 'RISING' ? 'text-[#22C55E]' : 'text-[#38BDF8]';
  const strokeColor =
    delta3h < 0 ? '#EF4444' : delta3h > 0 ? '#22C55E' : '#38BDF8';

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">BARO · 3H</span>
        <span className={trendColor}>{trend}</span>
      </div>

      <div className="flex items-baseline justify-between gap-1">
        <span className="text-base font-bold text-[#F8FAFC]">
          {hpa} <span className="text-[10px] font-semibold text-[#38BDF8]">hPa</span>
        </span>
        <span className="font-mono text-[10px] font-bold" style={{ color: strokeColor }}>
          {delta3h > 0 ? `+${delta3h}` : delta3h} hPa
        </span>
      </div>

      <div className="rounded border border-[#38BDF8]/30 bg-[#070B10] px-1 pt-1">
        <svg
          viewBox="0 0 136 42"
          className="h-10 w-full"
          role="img"
          aria-label={`Barometric pressure over the last 3 hours: ${series.join(', ')} hPa`}
        >
          <line x1="10" y1="8" x2="126" y2="8" stroke="#38BDF8" strokeOpacity="0.16" strokeDasharray="2 2" />
          <line x1="10" y1="34" x2="126" y2="34" stroke="#38BDF8" strokeOpacity="0.16" strokeDasharray="2 2" />
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          {coords.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="2.6" fill={strokeColor} />
          ))}
        </svg>
        <div className="flex justify-between px-1 pb-0.5 text-[9px] font-semibold text-[#F59E0B]">
          <span>-3h ({series[0]})</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  );
}

function FallbackSolentChart({
  navProfile,
  telemetry,
  staleFeed,
  telemetryStatus,
}: {
  navProfile: NavProfile;
  telemetry: TelemetryState;
  staleFeed: boolean;
  telemetryStatus: string;
}) {
  const active = chartDeck[0];
  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);

  return (
    <div className="h-full w-full bg-[#070B10] p-1">
      <svg
        viewBox="0 0 600 260"
        className="h-full w-full"
        role="img"
        aria-label="Fallback Solent nautical chart view"
      >
        {[45, 95, 145, 195, 240].map((y) => (
          <line
            key={y}
            x1="20"
            y1={y}
            x2="580"
            y2={y}
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="4 4"
          />
        ))}
        {[100, 200, 300, 400, 500].map((x) => (
          <line
            key={x}
            x1={x}
            y1="15"
            x2={x}
            y2="245"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="4 4"
          />
        ))}

        <path d={active.contour} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
        {navProfile.fourColourDepth && (
          <path
            d={active.shoal}
            fill="none"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
        )}

        <circle cx="290" cy="150" r="24" fill="none" stroke="#F59E0B" strokeDasharray="3 3" />
        {navProfile.showHeading && (
          <line x1="290" y1="150" x2="225" y2="132" stroke="#F59E0B" strokeWidth="2" />
        )}
        {navProfile.showCog && (
          <line
            x1="290"
            y1="150"
            x2="215"
            y2="172"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}
        <path d="M290 138l6 18-6-4-6 4Z" fill="#F59E0B" />

        {navProfile.textLabelsT && (
          <text x="304" y="154" fontSize="11" fontWeight="700" fill="#F8FAFC">
            SOLSTICE · {Math.round(telemetry.hdgDeg)}°
          </text>
        )}

        {navProfile.soundingsS && (
          <text x="48" y="196" fontSize="10" fontWeight="700" fill="#38BDF8">
            SAFE {safetyDepth}m · DEPTH {telemetry.depthM.toFixed(1)}m
          </text>
        )}

        <text x="28" y="30" fontSize="10" fontWeight="700" fill="#38BDF8">
          SOLENT N50°44.4&apos; W1°22.8&apos; · {staleFeed ? 'STALE' : telemetryStatus}
        </text>
      </svg>
    </div>
  );
}

function Chart({
  night,
  telemetryStatus,
  staleFeed,
  navProfile,
  telemetry,
}: {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}) {
  const [viewKind, setViewKind] = useState<'chart' | 'satellite'>('chart');
  const [satIndex, setSatIndex] = useState(0);
  const [satDragStartX, setSatDragStartX] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [useFallbackChart, setUseFallbackChart] = useState(false);
  const [nightBoost, setNightBoost] = useState(true);

  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const activeSat = monitor1SatelliteImages[satIndex] ?? monitor1SatelliteImages[0];

  const rotateSat = (direction: -1 | 1) => {
    setSatIndex(
      (prev) => (prev + direction + monitor1SatelliteImages.length) % monitor1SatelliteImages.length
    );
  };

  const handleViewportPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setSatDragStartX(e.clientX);
  };

  const handleViewportPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (satDragStartX === null) return;
    const dx = e.clientX - satDragStartX;
    setSatDragStartX(null);
    if (viewKind === 'satellite' && Math.abs(dx) >= 45) {
      rotateSat(dx < 0 ? 1 : -1);
    }
  };

  const iframeFilterClass = night
    ? nightBoost
      ? 'bg-[#090A0D] invert hue-rotate-180 contrast-135 brightness-80 saturate-75 opacity-95'
      : 'bg-[#090A0D] brightness-70 contrast-125 opacity-90'
    : 'bg-[#090A0D] brightness-90 contrast-115 opacity-95';

  const satFilterClass = night
    ? nightBoost
      ? 'bg-[#090A0D] brightness-75 contrast-125 sepia hue-rotate-[-15deg] saturate-125'
      : 'bg-[#090A0D] brightness-85 contrast-115'
    : 'bg-[#090A0D] brightness-95 contrast-110';

  return (
    <div className="flex h-full flex-col bg-[#090A0D] text-[#F59E0B] tabular-nums">
      <div className="flex h-5 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-b border-[#F59E0B]/30 px-2 text-[9px]">
        <div className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="font-bold text-[#38BDF8]">
            {viewKind === 'satellite'
              ? `SAT ${satIndex + 1}/${monitor1SatelliteImages.length} · ${activeSat.label}`
              : 'OpenCPN / OpenSeaMap · Solent'}
          </span>
          <span className="font-semibold text-[#F59E0B]">
            {navProfile.orientation.toUpperCase()} · SAFE {safetyDepth}M · 15:10
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={viewKind === 'satellite'}
            className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
              viewKind === 'satellite'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
            }`}
            onClick={() => setViewKind(viewKind === 'satellite' ? 'chart' : 'satellite')}
          >
            {viewKind === 'satellite' ? 'Chart' : 'Sat'}
          </button>
          {viewKind === 'satellite' && (
            <>
              <button
                type="button"
                aria-label="Previous satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[8px] font-bold text-[#38BDF8]"
                onClick={() => rotateSat(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.5 text-[8px] font-bold text-[#38BDF8]"
                onClick={() => rotateSat(1)}
              >
                →
              </button>
            </>
          )}
          {night && (
            <button
              type="button"
              aria-pressed={nightBoost}
              className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                nightBoost
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
              }`}
              onClick={() => setNightBoost(!nightBoost)}
            >
              Night {nightBoost ? 'ON' : 'OFF'}
            </button>
          )}
          {viewKind === 'chart' && (
            <>
              <button
                type="button"
                aria-pressed={useFallbackChart}
                className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                  useFallbackChart
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
                }`}
                onClick={() => setUseFallbackChart(!useFallbackChart)}
              >
                {useFallbackChart ? 'Map' : 'Grid'}
              </button>
              <button
                type="button"
                className="cursor-pointer rounded border border-[#F59E0B]/50 px-1 py-0.5 text-[8px] font-semibold text-[#F59E0B]"
                onClick={() => {
                  setAttempt(attempt + 1);
                  setHidden(false);
                  setUseFallbackChart(false);
                }}
              >
                Reload
              </button>
              <a
                className="text-[8px] font-semibold text-[#38BDF8] underline"
                href={seaMapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Full ↗
              </a>
            </>
          )}
        </div>
      </div>

      <div
        onPointerDown={handleViewportPointerDown}
        onPointerUp={handleViewportPointerUp}
        className="relative min-h-0 flex-1 select-none bg-[#090A0D]"
      >
        {viewKind === 'satellite' ? (
          <div className="relative h-full w-full overflow-hidden bg-[#05080D]">
            <img
              src={activeSat.src}
              alt={`UK & Channel WMS satellite image — ${activeSat.label}`}
              className={`h-full w-full object-cover transition-[filter,opacity] duration-200 ${satFilterClass}`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-1 flex items-center justify-between px-2 text-[8px] font-bold text-[#F8FAFC]">
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#38BDF8]">
                {activeSat.label} ({satIndex + 1}/{monitor1SatelliteImages.length})
              </span>
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#22C55E]">
                Swipe ←/→ Rotate
              </span>
            </div>
          </div>
        ) : hidden ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center">
            <span className="text-[11px] font-medium text-[#F59E0B]">Map hidden</span>
            <button
              type="button"
              className="cursor-pointer rounded border border-[#F59E0B] px-2.5 py-1 text-[10px] font-bold text-[#F59E0B]"
              onClick={() => setHidden(false)}
            >
              Show map
            </button>
          </div>
        ) : useFallbackChart ? (
          <FallbackSolentChart
            navProfile={navProfile}
            telemetry={telemetry}
            staleFeed={staleFeed}
            telemetryStatus={telemetryStatus}
          />
        ) : (
          <iframe
            key={attempt}
            src={seaMapUrl}
            title="OpenSeaMap interactive nautical map — Solent, UK"
            onError={() => setUseFallbackChart(true)}
            className={`h-full w-full border-0 transition-[filter,opacity] duration-200 ${iframeFilterClass}`}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>

      <div className="flex h-4 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-[#F59E0B]/30 bg-[#090A0D] px-2 text-[8px] font-semibold">
        <span className={`truncate ${staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'}`}>
          {viewKind === 'satellite'
            ? `Satellite ${activeSat.label} · Swipe ←/→ image · ${telemetryStatus}`
            : `Draft ${navProfile.draftM.toFixed(1)}+${navProfile.bufferM.toFixed(1)}m (Safe ${safetyDepth}m) · oeSENC pending · ${telemetryStatus}`}
        </span>
        {viewKind === 'chart' ? (
          <button
            type="button"
            aria-pressed={hidden}
            className="shrink-0 cursor-pointer text-[8px] font-bold text-[#F59E0B] underline"
            onClick={() => setHidden(!hidden)}
          >
            {hidden ? 'Show' : 'Hide'}
          </button>
        ) : (
          <button
            type="button"
            className="shrink-0 cursor-pointer text-[8px] font-bold text-[#22C55E] underline"
            onClick={() => setViewKind('chart')}
          >
            Chart
          </button>
        )}
      </div>
    </div>
  );
}

function CpaPlot({ staleFeed }: { staleFeed: boolean }) {
  const [rangeNm, setRangeNm] = useState<5 | 10 | 15>(5);
  const sixTargets = targets.slice(0, 6);
  const tightCount = sixTargets.filter((t) => t.cpa < 1.0).length;
  const radius = 98;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#090A0D] px-2.5 py-1.5 text-[#F59E0B] tabular-nums">
      <div className="relative flex min-h-0 flex-[4] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {([5, 10, 15] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rangeNm === r}
                onClick={() => setRangeNm(r)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                  rangeNm === r
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                {r}nm
              </button>
            ))}
          </div>
          <span className="rounded border border-[#EF4444] bg-[#240B0E] px-1.5 py-0.5 text-[9px] font-bold text-[#EF4444]">
            {tightCount} CPA &lt; 1.0 NM · {rangeNm}NM
          </span>
        </div>

        <div className="min-h-0 flex-1">
          <svg
            viewBox="0 0 260 220"
            className="h-full w-full"
            role="img"
            aria-label={`AIS radar plot, ${rangeNm} nautical mile range`}
          >
            {[1, 2, 3].map((n) => (
              <g key={n}>
                <circle
                  cx="130"
                  cy="110"
                  r={(radius * n) / 3}
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.4"
                  strokeDasharray="3 4"
                />
                <text
                  x="134"
                  y={110 - (radius * n) / 3 + 10}
                  fill="#38BDF8"
                  fontSize="9"
                  fontWeight="600"
                >
                  {((rangeNm * n) / 3).toFixed(1)}nm
                </text>
              </g>
            ))}
            <path d="M130 10v200 M30 110h200" stroke="#38BDF8" strokeOpacity="0.35" />
            <text x="127" y="8" fontSize="9" fontWeight="700" fill="#38BDF8">
              N
            </text>
            {sixTargets.map((t, i) => {
              const angle = ((i * 58 + 28) * Math.PI) / 180;
              const clampedRange = Math.min(t.range, rangeNm);
              const x = 130 + ((Math.sin(angle) * clampedRange) / rangeNm) * radius;
              const y = 110 - ((Math.cos(angle) * clampedRange) / rangeNm) * radius;
              const cpaRatio = Math.min(1, t.cpa / rangeNm);
              const cpaX = 130 + ((Math.sin(angle) * cpaRatio) * radius);
              const cpaY = 110 - ((Math.cos(angle) * cpaRatio) * radius);
              const tightCpa = t.cpa < 1.0;
              const strokeColor = tightCpa ? '#EF4444' : '#22C55E';

              return (
                <g key={t.name}>
                  <path
                    d={`M${x} ${y}L${cpaX} ${cpaY}`}
                    stroke={strokeColor}
                    strokeWidth={tightCpa ? '2' : '1.2'}
                    strokeDasharray={tightCpa ? undefined : '3 3'}
                  />
                  {tightCpa && (
                    <circle cx={cpaX} cy={cpaY} r="3.5" fill="none" stroke="#EF4444" strokeWidth="1.6" />
                  )}
                  <path d={`M${x} ${y - 5}l5 9h-10Z`} fill={strokeColor} />
                  <text
                    x={x + 6}
                    y={y + 3}
                    fontSize="9"
                    fontWeight={tightCpa ? '800' : '600'}
                    fill={strokeColor}
                  >
                    {i + 1}
                    {tightCpa ? '!' : ''}
                  </text>
                </g>
              );
            })}
            <path d="M130 102l5 14-5-3-5 3Z" fill="#F59E0B" />
          </svg>
        </div>
      </div>

      <div className="mt-1 grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-1.5 border-t border-[#F59E0B]/35 pt-1.5 text-[10px] leading-tight">
        {sixTargets.map((t, idx) => {
          const tightCpa = t.cpa < 1.0;
          return (
            <div
              key={t.name}
              className={`truncate rounded border px-2 py-1 ${
                tightCpa
                  ? 'border-[#EF4444]/70 bg-[#240B0E]/60 text-[#EF4444]'
                  : 'border-[#F59E0B]/25 bg-[#0D0E12] text-[#F59E0B]'
              }`}
            >
              <div className="truncate font-bold">
                {idx + 1}·{t.name}
              </div>
              <div className="truncate text-[9px] font-semibold text-[#38BDF8]">
                R{t.range.toFixed(1)} · CPA{t.cpa.toFixed(1)} · {t.speed.toFixed(1)}kn
              </div>
            </div>
          );
        })}
      </div>

      <div className={`mt-0.5 truncate text-[8px] font-semibold ${staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'}`}>
        AIS-catcher -x · {staleFeed ? 'STALE WATCHDOG' : `UDP NMEA · ${rangeNm}NM`}
      </div>
    </div>
  );
}

function SwipeChartDeck({
  chartIndex,
  onChangeChart,
  staleFeed,
  telemetryStatus,
  navProfile,
  telemetry,
}: {
  chartIndex: number;
  onChangeChart: (nextIndex: number) => void;
  staleFeed: boolean;
  telemetryStatus: string;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}) {
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const active = chartDeck[chartIndex];
  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);

  const prevChart = () =>
    onChangeChart((chartIndex + chartDeck.length - 1) % chartDeck.length);
  const nextChart = () => onChangeChart((chartIndex + 1) % chartDeck.length);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setDragStartX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (dragStartX === null) return;
    const deltaX = e.clientX - dragStartX;
    setDragStartX(null);
    if (Math.abs(deltaX) >= 50) {
      if (deltaX < 0) nextChart();
      else prevChart();
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="flex h-full select-none flex-col justify-between bg-[#090A0D] p-3 text-[#F59E0B] tabular-nums"
      role="region"
      aria-roledescription="carousel"
      aria-label="Monitor 02 chart switcher: Coastal, Harbour Approach, and Weather Routeing"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#38BDF8]/60 bg-[#0B1926] px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
              CHART {chartIndex + 1}/{chartDeck.length} · SWIPE CHART L/R
            </span>
            <span className="text-[11px] font-semibold text-[#22C55E]">{active.scale}</span>
            <span className="text-[11px] font-semibold text-[#38BDF8]">
              {navProfile.orientation} · Safe {safetyDepth}m
            </span>
          </div>
          <h3 className="mt-1 text-base font-bold text-[#F8FAFC]">{active.title}</h3>
          <p className="text-[11px] font-medium text-[#38BDF8]">{active.subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous chart"
            onClick={prevChart}
            className="min-h-8 cursor-pointer rounded-lg border border-[#38BDF8]/60 bg-[#0B1926] px-2.5 text-xs font-bold text-[#38BDF8] hover:bg-[#112538]"
          >
            ← Prev
          </button>
          <button
            type="button"
            aria-label="Next chart"
            onClick={nextChart}
            className="min-h-8 cursor-pointer rounded-lg border border-[#38BDF8]/60 bg-[#0B1926] px-2.5 text-xs font-bold text-[#38BDF8] hover:bg-[#112538]"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="my-1.5 min-h-0 flex-1 rounded-xl border border-[#38BDF8]/35 bg-[#070B10] p-2">
        <svg
          viewBox="0 0 600 280"
          className="h-full w-full"
          role="img"
          aria-label={`${active.title}: ${active.stream}`}
        >
          {[50, 100, 150, 200, 250].map((y) => (
            <line
              key={y}
              x1="25"
              y1={y}
              x2="575"
              y2={y}
              stroke="#38BDF8"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
          ))}
          {[100, 200, 300, 400, 500].map((x) => (
            <line
              key={x}
              x1={x}
              y1="20"
              x2={x}
              y2="260"
              stroke="#38BDF8"
              strokeOpacity="0.16"
              strokeDasharray="4 4"
            />
          ))}

          <path d={active.contour} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
          <path
            d={active.shoal}
            fill="none"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="6 4"
          />

          <circle cx="300" cy="165" r="24" fill="none" stroke="#F59E0B" strokeDasharray="3 3" />
          {navProfile.showHeading && (
            <line x1="300" y1="165" x2="235" y2="148" stroke="#F59E0B" strokeWidth="2" />
          )}
          {navProfile.showCog && (
            <line
              x1="300"
              y1="165"
              x2="225"
              y2="188"
              stroke="#22C55E"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}
          <path d="M300 153l6 18-6-4-6 4Z" fill="#F59E0B" />
          {navProfile.textLabelsT && (
            <text x="312" y="169" fontSize="12" fontWeight="700" fill="#F8FAFC">
              S/Y SOLSTICE · {Math.round(telemetry.hdgDeg)}°
            </text>
          )}

          {navProfile.soundingsS && (
            <text x="72" y="205" fontSize="11" fontWeight="700" fill="#38BDF8">
              {navProfile.declutteredText
                ? `SAFE ${safetyDepth}m`
                : `DRAFT ${navProfile.draftM.toFixed(1)}m + ${navProfile.bufferM.toFixed(1)}m`}
            </text>
          )}

          <circle cx="430" cy="112" r="6" fill="none" stroke="#EF4444" strokeWidth="2" />
          <text x="442" y="116" fontSize="11" fontWeight="700" fill="#EF4444">
            CPA 0.6 NM FLAG
          </text>

          <rect
            x="28"
            y="24"
            width="285"
            height="24"
            rx="4"
            fill="#0B1926"
            stroke="#38BDF8"
            strokeOpacity="0.5"
          />
          <text x="38" y="40" fontSize="11" fontWeight="700" fill="#38BDF8">
            {active.stream}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/30 pt-2 text-[11px]">
        <span className="truncate font-medium text-[#F59E0B]">{active.note}</span>
        <div className="flex items-center gap-1.5">
          {chartDeck.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Select ${item.title}`}
              aria-pressed={chartIndex === idx}
              onClick={() => onChangeChart(idx)}
              className={`min-h-7 cursor-pointer rounded-lg px-2 text-[10px] font-bold ${
                chartIndex === idx
                  ? 'border border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                  : 'border border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
              }`}
            >
              {idx === 0 ? 'Coastal' : idx === 1 ? 'Harbour' : 'Routeing'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-1 text-[10px] font-semibold text-[#38BDF8]">
        Illustrative preview · {telemetryStatus}
        {staleFeed ? ' · CHECK WATCHDOG' : ''}
      </div>
    </div>
  );
}

function WeatherForecastPanel({
  telemetry,
  onUpdateBaro,
  alert,
  staleFeed,
  telemetryStatus,
  onNotify,
}: {
  telemetry: TelemetryState;
  onUpdateBaro: (nextHpa: number, nextHistory3h: number[], nextTrend: TelemetryState['baroTrend']) => void;
  alert: string;
  staleFeed: boolean;
  telemetryStatus: string;
  onNotify: (msg: string) => void;
}) {
  const [paneMode, setPaneMode] = useState<'forecast' | 'satellite'>('forecast');
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const [satIdx, setSatIdx] = useState(0);
  const [source, setSource] = useState<'Open-Meteo' | 'Met Office' | 'EUMETSAT'>('Met Office');
  const [slotsBySource, setSlotsBySource] = useState(initialForecastSlots);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [fetchNote, setFetchNote] = useState('Proxy ready (/api/weather) · Sensor GPS Solent 50.74°N, 1.38°W');

  const slots = slotsBySource[source];
  const activeSlot = slots[selectedSlotIdx] ?? slots[0];
  const activeSlotMeta = MET_OFFICE_WEATHER[activeSlot.weatherLabel];
  const activeSat = satFrames[satIdx] ?? satFrames[0];
  const activeSatMeta = MET_OFFICE_WEATHER[activeSat.weatherLabel];

  const handleWeatherPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setSwipeStartX(e.clientX);
  };

  const handleWeatherPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (swipeStartX === null) return;
    const dx = e.clientX - swipeStartX;
    setSwipeStartX(null);
    if (Math.abs(dx) >= 45) {
      setPaneMode(dx < 0 ? 'satellite' : 'forecast');
    }
  };

  const mapWeatherStringToLabel = (raw?: string): MetOfficeWeatherLabel => {
    const s = (raw || '').toLowerCase();
    if (s.includes('snow')) return 'Light snow / Heavy snow';
    if (s.includes('sleet') || s.includes('hail')) return 'Sleet / Hail';
    if (s.includes('thunder') && s.includes('shower')) return 'Thunder shower';
    if (s.includes('thunder')) return 'Thunder';
    if (s.includes('heavy rain') && s.includes('shower')) return 'Heavy rain shower (day)';
    if (s.includes('heavy rain')) return 'Heavy rain';
    if (s.includes('shower') && s.includes('night')) return 'Light rain shower (night)';
    if (s.includes('shower')) return 'Light rain shower (day)';
    if (s.includes('drizzle') || s.includes('light rain') || s.includes('rain')) {
      return 'Drizzle / Light rain';
    }
    if (s.includes('fog') || s.includes('mist')) return 'Mist / Fog';
    if (s.includes('overcast')) return 'Overcast';
    if (s.includes('clear night')) return 'Clear night';
    if (s.includes('partly cloudy') && s.includes('night')) return 'Partly cloudy (night)';
    if (s.includes('sunny') && s.includes('interval')) return 'Sunny intervals';
    if (s.includes('sunny')) return 'Sunny day';
    return 'Cloudy';
  };

  const syncProxyWeather = async (lane: 'routine' | 'hazard' | 'ai' = 'routine') => {
    setFetching(true);
    const sensorLat = 50.74;
    const sensorLon = -1.38;
    try {
      const res = await fetch(
        `/api/weather?lat=${encodeURIComponent(sensorLat)}&lon=${encodeURIComponent(sensorLon)}&lane=${encodeURIComponent(lane)}`
      );
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !Array.isArray(data.hourly) || data.hourly.length === 0) {
        const msg = data?.error || data?.gateNote || `Proxy status ${res.status}`;
        setFetchNote(`Kept cached forecast (${msg})`);
        onNotify(`Weather proxy fallback: ${msg}`);
        return;
      }

      const labels = ['+3h', '+6h', '+12h', '+24h', '+48h'];
      const indices = [0, 1, 2, 3, 4].map((n) => Math.min(data.hourly.length - 1, n));
      const waves: number[] = Array.isArray(data?.marine?.wave_height) ? data.marine.wave_height : [];

      const nextSlots: ForecastSlot[] = indices.map((idx, i) => {
        const row = data.hourly[idx] || data.hourly[0];
        const kn = typeof row.windKn === 'number' ? row.windKn : 14.0;
        const gKn = typeof row.gustKn === 'number' ? row.gustKn : +(kn * 1.3).toFixed(1);
        const hpa = typeof row.mslpHpa === 'number' ? Math.round(row.mslpHpa) : telemetry.baroHpa;
        const rainMm = typeof row.precipMm === 'number' ? row.precipMm : 0;
        const waveM = typeof waves[idx] === 'number' ? +waves[idx].toFixed(1) : +(Math.max(0.4, kn * 0.065)).toFixed(1);
        const wLabel = mapWeatherStringToLabel(row.weather);
        return {
          label: labels[i],
          weatherLabel: wLabel,
          windKn: kn,
          gustKn: gKn,
          windDir: typeof row.windDirDeg === 'number' ? `${Math.round(row.windDirDeg)}°` : 'SW 225°',
          baroHpa: hpa,
          rainMm,
          waveM,
          solarWm2: Math.max(40, 320 - Math.round(rainMm * 55)),
          note: `${wLabel} · ${kn} kn`,
        };
      });

      const h3 = [0, 1, 2, 3].map((i) => {
        const r = data.hourly[Math.min(data.hourly.length - 1, i)];
        return typeof r?.mslpHpa === 'number' ? Math.round(r.mslpHpa) : telemetry.baroHpa;
      });
      const diff3h = h3[3] - h3[0];
      const trend: TelemetryState['baroTrend'] =
        diff3h <= -1.5 ? 'FALLING' : diff3h >= 1.5 ? 'RISING' : 'STEADY';
      onUpdateBaro(h3[3], h3, trend);

      setSlotsBySource((prev) => ({ ...prev, 'Met Office': nextSlots }));
      setSource('Met Office');
      setSelectedSlotIdx(0);
      const qRem = data?.quota?.remaining;
      setFetchNote(
        `${data.cached ? 'Cached' : 'Live'} proxy · ${data.stale ? 'STALE ' : ''}${
          typeof qRem === 'number' ? `Quota rem: ${qRem}` : 'BPF + Marine'
        }`
      );
      onNotify(`Weather updated via /api/weather (${lane} lane).`);
    } catch {
      setFetchNote('Proxy unreachable · Preserved last-known forecast data');
      onNotify('Weather sync offline · Preserved existing forecast data.');
    } finally {
      setFetching(false);
    }
  };

  return (
    <div
      onPointerDown={handleWeatherPointerDown}
      onPointerUp={handleWeatherPointerUp}
      className="flex h-full select-none flex-col justify-between overflow-y-auto bg-[#090A0D] p-2.5 text-[#F59E0B]"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={paneMode === 'forecast'}
            onClick={() => setPaneMode('forecast')}
            className="min-h-7 cursor-pointer rounded-lg border border-[#38BDF8] bg-[#38BDF8] px-2 text-[10px] font-bold text-[#090A0D]"
          >
            1/2 · Forecast &amp; Brief
          </button>
          <button
            type="button"
            aria-pressed={paneMode === 'satellite'}
            onClick={() => setPaneMode('satellite')}
            className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
              paneMode === 'satellite'
                ? 'border-[#22C55E] bg-[#22C55E] text-[#090A0D]'
                : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
            }`}
          >
            2/2 · Satellite Forecast (Swipe)
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {paneMode === 'forecast' ? (
            <button
              type="button"
              disabled={fetching}
              onClick={() => syncProxyWeather('routine')}
              className="min-h-7 cursor-pointer rounded-lg border border-[#22C55E] bg-[#09150E] px-2 text-[10px] font-bold text-[#22C55E] disabled:opacity-50"
            >
              {fetching ? 'Fetching…' : 'Sync /api/weather'}
            </button>
          ) : (
            <span className="rounded border border-[#22C55E]/60 bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
              {activeSatMeta.emoji} {activeSat.weatherLabel} · {activeSat.satSource}
            </span>
          )}
          <span className="rounded border border-[#38BDF8]/60 bg-[#0B1926] px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
            {telemetry.baroHpa} hPa · {telemetry.baroTrend}
          </span>
        </div>
      </div>

      {paneMode === 'satellite' ? (
        <div className="my-1 flex min-h-0 flex-1 flex-col justify-between gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {satFrames.map((fr, idx) => {
                const meta = MET_OFFICE_WEATHER[fr.weatherLabel];
                return (
                  <button
                    key={fr.step}
                    type="button"
                    aria-pressed={satIdx === idx}
                    title={`${fr.weatherLabel}: ${meta.note}`}
                    onClick={() => setSatIdx(idx)}
                    className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                      satIdx === idx
                        ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                        : 'border-[#F59E0B]/40 bg-[#0D0E12] text-[#F59E0B]'
                    }`}
                  >
                    {meta.emoji} {fr.step} · {fr.weatherLabel}
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] font-semibold text-[#38BDF8]">
              Rain <strong className="text-[#22C55E]">{activeSat.rainMm}mm</strong> · IR{' '}
              <strong className="text-[#F8FAFC]">{activeSat.irTemp}</strong>
            </span>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-[#38BDF8]/40 bg-[#05080D]">
            <svg
              viewBox="0 0 520 190"
              className="h-full w-full"
              role="img"
              aria-label={`Satellite weather forecast ${activeSat.step} (${activeSat.weatherLabel}): ${activeSat.summary}`}
            >
              <rect x="0" y="0" width="520" height="190" fill="#05080D" />
              {[38, 76, 114, 152].map((y) => (
                <line key={y} x1="0" y1={y} x2="520" y2={y} stroke="#38BDF8" strokeOpacity="0.14" strokeDasharray="3 4" />
              ))}
              {[104, 208, 312, 416].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="190" stroke="#38BDF8" strokeOpacity="0.14" strokeDasharray="3 4" />
              ))}

              <path
                d="M 110 22 L 155 18 L 190 48 L 235 66 L 265 92 L 220 112 L 165 104 L 118 82 Z"
                fill="#0D1824"
                stroke="#38BDF8"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              <path
                d="M 145 145 L 260 132 L 380 124 L 495 138 L 495 185 L 145 185 Z"
                fill="#0A131D"
                stroke="#38BDF8"
                strokeOpacity="0.4"
                strokeWidth="1.2"
              />

              <ellipse
                cx={210 + activeSat.frontOffsetX}
                cy={activeSat.cloudBandY}
                rx="92"
                ry="34"
                fill="#38BDF8"
                fillOpacity="0.22"
                stroke="#38BDF8"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
              <ellipse
                cx={235 + activeSat.frontOffsetX}
                cy={activeSat.cloudBandY - 8}
                rx="56"
                ry="18"
                fill="#F8FAFC"
                fillOpacity="0.18"
              />

              <circle cx="215" cy="108" r="5" fill="#F59E0B" />
              <text x="224" y="112" fontSize="11" fontWeight="700" fill="#F59E0B">
                SOLENT ({activeSat.step})
              </text>
            </svg>
          </div>

          <div className="rounded-lg border border-[#38BDF8]/30 bg-[#0B1926]/75 px-2.5 py-1 text-[11px] text-[#F8FAFC]">
            <div className="font-bold text-[#38BDF8]">
              {activeSatMeta.emoji} {activeSat.weatherLabel} ({activeSatMeta.group}) · {activeSat.summary}
            </div>
            <div className="text-[10px] text-[#F59E0B]">{activeSatMeta.note}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="my-1 flex flex-wrap items-center gap-1.5">
            {(['Met Office', 'Open-Meteo', 'EUMETSAT'] as const).map((src) => (
              <button
                key={src}
                type="button"
                aria-pressed={source === src}
                onClick={() => {
                  setSource(src);
                  setSelectedSlotIdx(0);
                }}
                className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                  source === src
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="my-1 grid gap-2 sm:grid-cols-[148px_1fr]">
            <BarometerGauge
              hpa={telemetry.baroHpa}
              trend={telemetry.baroTrend}
              history3h={telemetry.baroHistory3h}
            />

            <div className="flex flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/75 p-2 text-[11px]">
              <div className="flex items-center justify-between gap-2 font-bold text-[#38BDF8]">
                <span>
                  {activeSlotMeta.emoji} {activeSlot.weatherLabel} · SHIPPING BRIEF
                </span>
                <span className="text-[9px] text-[#22C55E]">WIGHT · PORTLAND · PLYMOUTH</span>
              </div>
              <p className="mt-0.5 leading-4 text-[#F8FAFC]">
                <strong>Wight:</strong> SW 4–5 (occ 6), becoming cyclonic 2–4. Drizzle / Light rain; vis good, occ Mist / Fog.
                <br />
                <strong>Portland / Plymouth:</strong> Cyclonic becoming SE 3–5 (occ 6 Portland). Light rain shower (day); vis mod/good.
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#38BDF8]/25 pt-1 text-[9px] text-[#38BDF8]">
                <span>{fetchNote}</span>
                <span className="font-bold text-[#22C55E]">{activeSlot.note}</span>
              </div>
            </div>
          </div>

          <div className="my-1">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
              <span className="text-[#38BDF8]">FORECAST HORIZON (SCROLL L/R OR SELECT)</span>
              <span className="text-[#22C55E]">
                {activeSlotMeta.emoji} {activeSlot.label} · {activeSlot.weatherLabel}: {activeSlot.windKn} kn ({activeSlot.windDir}) · Rain {activeSlot.rainMm}mm · {activeSlot.baroHpa} hPa
              </span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {slots.map((slot, idx) => {
                const meta = MET_OFFICE_WEATHER[slot.weatherLabel];
                const active = selectedSlotIdx === idx;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    aria-pressed={active}
                    title={`${slot.weatherLabel}: ${meta.note}`}
                    onClick={() => setSelectedSlotIdx(idx)}
                    className={`min-w-[132px] shrink-0 cursor-pointer rounded-lg border p-1.5 text-left ${
                      active
                        ? 'border-[#38BDF8] bg-[#0B1926] text-[#F8FAFC]'
                        : 'border-[#F59E0B]/35 bg-[#0D0E12] text-[#F59E0B]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-extrabold">
                      <span className="text-[#38BDF8]">
                        {meta.emoji} {slot.label}
                      </span>
                      <span className="text-[#22C55E]">{slot.baroHpa}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] font-bold text-[#F8FAFC]">
                      {slot.weatherLabel}
                    </div>
                    <div className="text-xs font-bold text-[#F8FAFC]">
                      {slot.windKn} <span className="text-[9px] text-[#38BDF8]">kn</span>
                    </div>
                    <div className="text-[9px] font-semibold text-[#F59E0B]">
                      {slot.windDir} · G{slot.gustKn} · {slot.rainMm}mm
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] px-2 py-1 text-[11px]">
            <div>
              <span className="font-bold text-[#F59E0B]">MSI &amp; SHOCK: </span>
              <span
                className={`font-bold ${
                  telemetry.shockG >= 2.0 ? 'text-[#EF4444]' : 'text-[#22C55E]'
                }`}
              >
                {telemetry.shockG.toFixed(1)}G
              </span>
              <span className="ml-2 text-[9px] text-[#38BDF8]">
                NAVTEX 518/490 kHz · Alert: {alert} · Starlink OFF
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onNotify('MOB drill logged in preview only. No distress/DSC signal transmitted.')
              }
              className="min-h-7 cursor-pointer rounded-lg border border-[#EF4444] bg-[#240B0E] px-2 text-[10px] font-extrabold text-[#EF4444]"
            >
              MOB MARK
            </button>
          </div>
        </>
      )}

      <div
        className={`mt-1 border-t border-[#F59E0B]/30 pt-0.5 text-center text-[10px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        {telemetryStatus}
      </div>
    </div>
  );
}

function FlacNowPlayingPanel({
  alertWake,
  playing,
  onTogglePlay,
}: {
  alertWake: boolean;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  const [trackIdx, setTrackIdx] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const track = flacTracks[trackIdx] ?? flacTracks[0];

  const prevTrack = () =>
    setTrackIdx((prev) => (prev + flacTracks.length - 1) % flacTracks.length);
  const nextTrack = () => {
    if (shuffle) {
      setTrackIdx((prev) => (prev + 1) % flacTracks.length);
    } else {
      setTrackIdx((prev) => (prev + 1) % flacTracks.length);
    }
  };

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#11100e] p-3 text-[#f5f5f0] tabular-nums">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{
          background:
            'linear-gradient(90deg, #1db954 0% 33.3%, #f4b41a 33.3% 66.6%, #d93829 66.6% 100%)',
        }}
      />

      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[#9e9b91]">
        <span>24-Bit Direct Output · DAC Exclusive</span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#f4b41a]/40 bg-[#f4b41a]/15 px-2 py-0.5 text-[9px] font-bold text-[#f4b41a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f4b41a]" />
          FLAC
        </span>
      </div>

      <div className="my-1.5 flex min-h-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1c1a17] p-3">
        <div
          className="flex h-full w-44 shrink-0 flex-col justify-between rounded-xl p-2.5"
          style={{
            background:
              'radial-gradient(circle at 80% 20%, rgba(244, 180, 26, 0.25), transparent 55%), radial-gradient(circle at 20% 85%, rgba(217, 56, 41, 0.22), transparent 55%), linear-gradient(145deg, #2b2419 0%, #14120e 100%)',
          }}
        >
          <div>
            <div className="text-lg font-black tracking-[0.14em] text-[#f4b41a]">LEGEND</div>
            <div className="text-[9px] uppercase tracking-widest text-white/80">
              Bob Marley &amp; The Wailers
            </div>
          </div>
          <div className="flex h-12 w-12 items-center justify-center self-end rounded-full bg-[#141414] shadow-md">
            <div
              className="flex h-5 w-5 items-center justify-center rounded-full"
              style={{
                background:
                  'conic-gradient(#1db954 0deg 120deg, #f4b41a 120deg 240deg, #d93829 240deg 360deg)',
              }}
            >
              <div className="h-1.5 w-1.5 rounded-full bg-[#1c1a17]" />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="truncate text-base font-bold text-[#f8fafc]">{track.title}</div>
            <div className="truncate text-xs text-[#9e9b91]">{track.album}</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px] text-[#b5b1a6]">
              <span className="rounded bg-white/5 px-2 py-0.5">24-BIT</span>
              <span className="rounded bg-white/5 px-2 py-0.5">96.0 kHz</span>
              <span className="rounded bg-white/5 px-2 py-0.5">
                {track.spec.split('·')[2]?.trim() || '2,842 kbps'}
              </span>
            </div>
          </div>

          <div className="mt-2">
            <div className="mb-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${track.pct}%`,
                  background: 'linear-gradient(90deg, #1db954, #f4b41a)',
                }}
              />
            </div>
            <div className="flex justify-between font-mono text-[10px] text-[#9e9b91]">
              <span>{track.elapsed}</span>
              <span>{track.duration}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1c1a17] px-3 py-1.5">
        <button
          type="button"
          aria-label="Shuffle"
          aria-pressed={shuffle}
          onClick={() => setShuffle(!shuffle)}
          className={`cursor-pointer rounded p-1.5 ${
            shuffle ? 'text-[#f4b41a]' : 'text-[#9e9b91] hover:text-[#f5f5f0]'
          }`}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Previous"
          onClick={prevTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </button>

        <button
          type="button"
          disabled={alertWake}
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={onTogglePlay}
          className="flex h-10 w-10 cursor-pointer items-
