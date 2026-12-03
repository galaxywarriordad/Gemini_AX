import { useEffect, useState, type PointerEvent, type WheelEvent } from 'react';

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

  const handleViewportWheel = (e: WheelEvent<HTMLDivElement>) => {
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);

    if (absX > absY && Math.abs(e.deltaX) >= 12) {
      e.preventDefault();
      e.stopPropagation();
      setViewKind('satellite');
      rotateSat(e.deltaX > 0 ? 1 : -1);
      return;
    }

    if (absY >= 12) {
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY < 0) {
        setViewKind('satellite');
      } else {
        setViewKind('chart');
      }
    }
  };

  const handleViewportPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setSatDragStartX(e.clientX);
  };

  const handleViewportPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (satDragStartX === null) return;
    const dx = e.clientX - satDragStartX;
    setSatDragStartX(null);
    if (Math.abs(dx) >= 45) {
      setViewKind('satellite');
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
            {navProfile.orientation.toUpperCase()} · SAFE {safetyDepth}M · ↑Sat ↓Chart ←/→
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={viewKind === 'satellite'}
            className={`cursor-pointer rounded border px-1 py-0.2 text-[8px] font-bold ${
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
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.2 text-[8px] font-bold text-[#38BDF8]"
                onClick={() => rotateSat(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next satellite image"
                className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1 py-0.2 text-[8px] font-bold text-[#38BDF8]"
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
              className={`cursor-pointer rounded border px-1 py-0.2 text-[8px] font-bold ${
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
                className={`cursor-pointer rounded border px-1 py-0.2 text-[8px] font-bold ${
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
                className="cursor-pointer rounded border border-[#F59E0B]/50 px-1 py-0.2 text-[8px] font-semibold text-[#F59E0B]"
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
        onWheel={handleViewportWheel}
        onPointerDown={handleViewportPointerDown}
        onPointerUp={handleViewportPointerUp}
        className="relative min-h-0 flex-1 select-none bg-[#090A0D]"
      >
        {viewKind === 'satellite' ? (
          <div className="relative h-full w-full overflow-hidden bg-[#05080D]">
            <img
              src={activeSat.src}
              alt={`UK & Channel WMS satellite image — ${activeSat.label}`}
              className={`h-full w-full object-contain transition-[filter,opacity] duration-200 ${satFilterClass}`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-1 flex items-center justify-between px-2 text-[8px] font-bold text-[#F8FAFC]">
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#38BDF8]">
                {activeSat.label} ({satIndex + 1}/{monitor1SatelliteImages.length})
              </span>
              <span className="rounded bg-[#090A0D]/80 px-1.5 py-0.5 text-[#22C55E]">
                Scroll ↓ Chart · ←/→ Rotate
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
            ? `Satellite ${activeSat.label} · Scroll ↑/↓ mode · Swipe/Scroll ←/→ image · ${telemetryStatus}`
            : `Draft ${navProfile.draftM.toFixed(1)}+${navProfile.bufferM.toFixed(1)}m (Safe ${safetyDepth}m) · Scroll ↑ Sat · ${telemetryStatus}`}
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
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#f4b41a] text-[#14120e] shadow-md disabled:cursor-not-allowed disabled:border disabled:border-[#EF4444] disabled:bg-[#240B0E] disabled:text-[#EF4444]"
        >
          {alertWake ? (
            <Icon name="bell" className="h-4 w-4" />
          ) : playing ? (
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          ) : (
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          aria-label="Next"
          onClick={nextTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 6h2v12h-2zm-10 12 8.5-6L6 6z" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Repeat"
          aria-pressed={repeat}
          onClick={() => setRepeat(!repeat)}
          className={`cursor-pointer rounded p-1.5 ${
            repeat ? 'text-[#f4b41a]' : 'text-[#9e9b91] hover:text-[#f5f5f0]'
          }`}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M17 1l4 4-4 4" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <path d="M7 23l-4-4 4-4" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        </button>
      </div>

      <div className="mt-1 text-center text-[10px] font-semibold text-[#f4b41a]">
        {alertWake ? 'Priority alert · Playback suspended' : playing ? 'Playing · flac_ax' : 'Paused · flac_ax'}
      </div>
    </div>
  );
}

function App() {
  const [nav, setNav] = useState('Overview');
  const [secondary, setSecondary] = useState('AIS traffic');
  const [chartIndex, setChartIndex] = useState(0);
  const [monitor2DragStartX, setMonitor2DragStartX] = useState<number | null>(null);
  const [docked, setDocked] = useState(false);
  const [theme, setTheme] = useState<'Day' | 'Night Dim' | 'Alert Wake'>('Night Dim');
  const [staleFeed, setStaleFeed] = useState(false);
  const [liveTick, setLiveTick] = useState(true);
  const [activeScenario, setActiveScenario] = useState<string>('Normal Passage');
  const [telemetry, setTelemetry] = useState<TelemetryState>(scenarioPresets['Normal Passage']);
  const [alert, setAlert] = useState('Normal');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialPage, setDialPage] = useState(0);
  const [page, setPage] = useState(0);
  const [brightness, setBrightness] = useState(75);
  const [notice, setNotice] = useState('');
  const [playing, setPlaying] = useState(true);
  const [refresh, setRefresh] = useState('14:32:08');

  const [navProfile, setNavProfile] = useState<NavProfile>({
    orientation: 'North-Up',
    draftM: 2.0,
    bufferM: 0.8,
    showHeading: true,
    showCog: true,
    lookAhead: true,
    openGl: true,
    quiltingQ: true,
    declutteredText: true,
    fourColourDepth: true,
    soundingsS: true,
    textLabelsT: true,
    anchoringA: true,
  });

  useEffect(() => {
    if (!liveTick || staleFeed) return;
    const timer = window.setInterval(() => {
      setTelemetry((prev) => {
        const nextWindAngle = Math.max(-140, Math.min(140, prev.windAngleDeg + (Math.random() - 0.5) * 6));
        const nextWindKn = Math.max(2, +(prev.windKn + (Math.random() - 0.5) * 0.6).toFixed(1));
        const nextStw = Math.max(0.5, +(prev.stwKn + (Math.random() - 0.5) * 0.25).toFixed(1));
        const nextSog = Math.max(0.5, +(prev.sogKn + (Math.random() - 0.5) * 0.3).toFixed(1));
        const nextHdg = ((prev.hdgDeg + (Math.random() - 0.5) * 4) % 360 + 360) % 360;
        const nextCog = ((prev.cogDeg + (Math.random() - 0.5) * 5) % 360 + 360) % 360;
        const nextDepth = Math.max(1.2, +(prev.depthM + (Math.random() - 0.5) * 0.2).toFixed(1));
        return {
          ...prev,
          depthM: nextDepth,
          stwKn: nextStw,
          sogKn: nextSog,
          hdgDeg: nextHdg,
          cogDeg: nextCog,
          windKn: nextWindKn,
          windAngleDeg: nextWindAngle,
        };
      });
    }, 2000);
    return () => window.clearInterval(timer);
  }, [liveTick, staleFeed]);

  const applyScenario = (name: string) => {
    const preset = scenarioPresets[name];
    if (!preset) return;
    setActiveScenario(name);
    setTelemetry(preset);
    if (name === 'Shock / MOB') {
      setAlert('High-Urgency');
      setTheme('Alert Wake');
      setPlaying(false);
    } else if (name === 'Shoal Alert') {
      setAlert('Watch-Zone');
    } else {
      setAlert('Normal');
    }
  };

  const night = theme === 'Night Dim';
  const alertWake = theme === 'Alert Wake';
  const telemetryStatus = staleFeed
    ? 'STALE WATCHDOG · NO LIVE FEED'
    : liveTick
    ? `UDP NMEA · SIM TICK · ${activeScenario.toUpperCase()}`
    : `UDP NMEA · PAUSED · ${activeScenario.toUpperCase()}`;

  const paperPages = ['OVERVIEW', 'POWER', 'WEATHER', 'WATCHKEEPER', 'ALERTS'];
  const total = rails.reduce((n, r) => n + r.watts, 0);
  const nearestCpa = Math.min(...targets.map((t) => t.cpa));
  const tabs = docked
    ? ['3A · Games', '3B · Now playing', '3C · Desktop']
    : [
        'AIS traffic',
        'Charts (Swipe)',
        '2A · Instruments',
        '2B · Weather / MSI',
        'OpenCPN Profile',
        'Now playing',
      ];

  const cycleSecondaryView = (direction: -1 | 1) => {
    const currentIdx = Math.max(0, tabs.indexOf(secondary));
    const nextIdx = (currentIdx + direction + tabs.length) % tabs.length;
    setSecondary(tabs[nextIdx]);
  };

  const handleMonitor2PointerDown = (e: PointerEvent<HTMLElement>) => {
    setMonitor2DragStartX(e.clientX);
  };

  const handleMonitor2PointerUp = (e: PointerEvent<HTMLElement>) => {
    if (monitor2DragStartX === null) return;
    const deltaX = e.clientX - monitor2DragStartX;
    setMonitor2DragStartX(null);
    if (Math.abs(deltaX) >= 50) {
      cycleSecondaryView(deltaX < 0 ? 1 : -1);
    }
  };

  const notify = (message: string) => setNotice(message);

  const cycleTheme = () => {
    const next = theme === 'Day' ? 'Night Dim' : theme === 'Night Dim' ? 'Alert Wake' : 'Day';
    if (next === 'Alert Wake') setPlaying(false);
    setTheme(next);
  };

  const changeMode = () => {
    const nextDocked = !docked;
    setDocked(nextDocked);
    setSecondary(nextDocked ? '3A · Games' : 'AIS traffic');
    notify(
      nextDocked
        ? 'Docked preview selected. Real hardware requires a clean Piccolo-2go reboot; no boot commands were sent.'
        : 'Transit preview selected. Games and desktop are locked. No hardware commands were sent.'
    );
  };

  const focused = nav === 'Displays';
  const cardSurface = 'border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]';

  const monitorPalette = `tabular-nums border-[#F59E0B] bg-[#090A0D] text-[#F59E0B] ${
    alertWake ? 'ring-4 ring-[#EF4444]' : ''
  }`;

  const safetyDepthNum = navProfile.draftM + navProfile.bufferM;
  const keelClearanceM = (telemetry.depthM - safetyDepthNum).toFixed(1);
  const windSideLabel = telemetry.windAngleDeg < 0 ? 'PORT' : 'STBD';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090A0D] font-sans text-[#F59E0B] tabular-nums">
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <filter id="epaper-1bit" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues="0 1" />
              <feFuncG type="discrete" tableValues="0 1" />
              <feFuncB type="discrete" tableValues="0 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[216px] flex-col border-r border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B] lg:flex">
        <div className="flex h-24 items-center gap-3 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#38BDF8]/40 bg-[#0B1926] text-[#38BDF8]">
            <Icon name="waves" />
          </div>
          <div className="text-xl font-semibold tracking-tight text-[#F8FAFC]">
            piccolo<span className="text-[#F59E0B]">–ax</span>
            <div className="mt-1 text-xs font-normal tracking-[.2em] text-[#F59E0B]">
              MARINE-LITE
            </div>
          </div>
        </div>

        <div className="px-6 pb-4 pt-7 text-xs font-semibold tracking-[.16em] text-[#38BDF8]">
          WORKSPACE
        </div>

        <nav className="space-y-2 px-3">
          {(['Overview', 'Displays', 'E-paper', 'Power & system', 'Settings'] as const).map(
            (item, i) => (
              <button
                key={item}
                onClick={() => setNav(item)}
                aria-current={nav === item ? 'page' : undefined}
                className={`${button} flex w-full items-center gap-3 px-4 text-left text-sm font-medium ${
                  nav === item
                    ? 'border border-[#F59E0B]/60 bg-[#261B0A] text-[#F8FAFC]'
                    : 'text-[#F59E0B] hover:bg-[#16120B]'
                }`}
              >
                <Icon
                  name={(['grid', 'screen', 'paper', 'power', 'settings'] as IconName[])[i]}
                  className={nav === item ? 'h-5 w-5 text-[#22C55E]' : 'h-5 w-5 text-[#F59E0B]'}
                />
                {item}
                {nav === item && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-[#22C55E]" />
                )}
              </button>
            )
          )}
        </nav>

        <div className="mx-5 mt-auto mb-5 rounded-xl border border-[#22C55E]/40 bg-[#09150E] p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#22C55E]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            Watchkeeper independent
          </div>
          <p className="text-xs leading-5 text-[#F59E0B]">
            Cubie A5E stays on watch.
            <br />
            One-way data. No handshakes.
          </p>
          <div className="mt-4 border-t border-[#22C55E]/30 pt-3 font-mono text-xs text-[#38BDF8]">
            PICCOLO-2GO / v1.2
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-[#F59E0B]/35 px-6 py-5">
          <Icon name="anchor" className="h-5 w-5 text-[#38BDF8]" />
          <div className="text-sm font-semibold text-[#F8FAFC]">
            S/Y Solstice
            <div className="mt-1 text-xs font-normal text-[#F59E0B]">Bavaria 38 Cruiser</div>
          </div>
        </div>
      </aside>

      <div className="lg:ml-[216px]">
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-[#F59E0B]/40 bg-[#090A0D] px-5 py-4 text-[#F59E0B] md:px-8">
          <div className="flex items-center gap-3 text-sm font-medium">
            <span className="text-[#38BDF8]">Workspace</span>
            <span>/</span>
            <span className="font-bold text-[#F8FAFC]">{nav}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-semibold text-[#EF4444] md:flex">
              <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
              DEMO SYSTEM
            </span>
            <span className="font-mono text-sm font-semibold text-[#38BDF8]">14:32 UTC</span>
            <button
              aria-label={`Display theme: ${theme}. Cycle display palette`}
              className={`${button} flex items-center gap-2 border px-3 text-sm font-semibold ${
                alertWake
                  ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]'
                  : 'border-[#F59E0B] bg-[#090A0D] text-[#F59E0B]'
              }`}
              onClick={cycleTheme}
            >
              <Icon name="sun" />
              {theme}
            </button>
            <button
              aria-label="View system advisories"
              className={`${button} relative border border-[#38BDF8]/50 bg-[#090A0D] px-3 text-[#38BDF8]`}
              onClick={() =>
                notify('Simulated status only. AIS is a supplemental aid; maintain a proper lookout.')
              }
            >
              <Icon name="bell" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#22C55E] bg-[#09150E] text-xs font-bold text-[#22C55E]">
              AX
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-5 md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#0D0E12] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold tracking-wider text-[#F8FAFC]">SCENARIO:</span>
              {Object.keys(scenarioPresets).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={activeScenario === name}
                  onClick={() => applyScenario(name)}
                  className={`${button} min-h-8 border px-2.5 text-[11px] font-bold ${
                    activeScenario === name
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {name}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={liveTick}
                onClick={() => setLiveTick(!liveTick)}
                className={`${button} min-h-8 border px-2.5 text-[11px] font-bold ${
                  liveTick && !staleFeed
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                {liveTick && !staleFeed ? 'Tick: ON' : 'Tick: OFF'}
              </button>
            </div>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${
                staleFeed
                  ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                  : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
              }`}
            >
              {telemetryStatus}
            </span>
          </div>

          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[.16em] text-[#38BDF8]">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                YOUR ONBOARD WORKSPACE · DARK NAV BASELINE
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC]">
                {nav === 'Overview'
                  ? 'A clear view. A quieter passage.'
                  : nav === 'Displays'
                  ? 'Two displays. One clear focus.'
                  : nav === 'E-paper'
                  ? 'The essentials, always in sight.'
                  : nav === 'Settings'
                  ? 'Your onboard preferences.'
                  : 'Every watt accounted for.'}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#F59E0B]">
                Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater.
              </p>
            </div>

            <div className="flex rounded-xl border border-[#F59E0B]/50 bg-[#090A0D] p-1">
              {['Transit', 'Docked · Mode 3'].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={docked === !!i}
                  onClick={() => {
                    if (docked !== !!i) changeMode();
                  }}
                  className={`${button} px-4 text-sm font-semibold ${
                    docked === !!i ? 'bg-[#F59E0B] text-[#090A0D]' : 'text-[#F59E0B]'
                  }`}
                >
                  {i === 0 ? '↗ ' : '⚓ '}
                  {v}
                </button>
              ))}
            </div>
          </div>

          <nav className="mb-5 flex gap-2 overflow-x-auto lg:hidden">
            {['Overview', 'Displays', 'E-paper', 'Power & system', 'Settings'].map((v) => (
              <button
                className={`${button} shrink-0 border px-3 text-sm font-semibold ${
                  nav === v
                    ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
                onClick={() => setNav(v)}
                key={v}
              >
                {v}
              </button>
            ))}
          </nav>

          {notice && (
            <div
              role="status"
              className="mb-5 flex items-center gap-3 rounded-xl border border-[#38BDF8] bg-[#0B1926] p-4 text-sm font-medium text-[#F8FAFC]"
            >
              <Icon name="check" className="h-5 w-5 text-[#22C55E]" />
              <span className="flex-1">{notice}</span>
              <button
                className={`${button} px-3 text-[#F59E0B]`}
                aria-label="Dismiss notification"
                onClick={() => setNotice('')}
              >
                <Icon name="close" />
              </button>
            </div>
          )}

          {(nav === 'Overview' || focused) && (
            <>
              <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className={`rounded-xl border p-5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-[#38BDF8]">
                    DISPLAY NETWORK
                    <Icon name="screen" className="h-4 w-4 text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-tight text-[#F8FAFC]">
                    3 devices
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#22C55E]">
                    2 × 15:10 cabin · 1 × 1-bit exterior
                  </div>
                </div>

                <div className={`rounded-xl border p-5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-[#38BDF8]">
                    OPERATING MODE
                    <Icon name="anchor" className="h-4 w-4 text-[#38BDF8]" />
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-tight text-[#F8FAFC]">
                    {docked ? 'Docked' : 'Transit'}
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#F59E0B]">
                    {docked ? 'Clean Piccolo-2go preview' : 'Navigation-first workspace'}
                  </div>
                </div>

                <div className={`rounded-xl border p-5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-[#38BDF8]">
                    STACK POWER
                    <Icon name="power" className="h-4 w-4 text-[#22C55E]" />
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-tight text-[#F8FAFC]">
                    {total.toFixed(1)} W
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#22C55E]">
                    3 isolated buck rails · nominal
                  </div>
                </div>

                <div className={`rounded-xl border p-5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-[#38BDF8]">
                    WATCHKEEPER
                    <Icon name="waves" className="h-4 w-4 text-[#22C55E]" />
                  </div>
                  <div className="mt-3 flex items-center text-2xl font-bold tracking-tight text-[#22C55E]">
                    On watch
                    <span
                      className={`ml-2 inline-block h-2.5 w-2.5 rounded-full ${
                        staleFeed ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                      }`}
                    />
                  </div>
                  <div
                    className={`mt-1 text-xs font-semibold ${
                      staleFeed ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                    }`}
                  >
                    {staleFeed ? 'Cubie A5E · UDP feed stale' : 'Cubie A5E · independent'}
                  </div>
                </div>
              </section>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#F8FAFC]">
                  Cabin displays{' '}
                  <span className="ml-2 rounded border border-[#38BDF8]/50 bg-[#0B1926] px-2 py-1 text-xs font-semibold text-[#38BDF8]">
                    2 × 1920×1280 (15:10)
                  </span>
                </h2>
                <span className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
                  <Icon name="screen" className="h-4 w-4 text-[#38BDF8]" />
                  1920 × 1280 · 15:10 · Dry cabin only
                </span>
              </div>

              <section className="grid items-stretch gap-5 xl:grid-cols-2">
                {[false, true].map((second) => (
                  <article
                    key={String(second)}
                    onPointerDown={second ? handleMonitor2PointerDown : undefined}
                    onPointerUp={second ? handleMonitor2PointerUp : undefined}
                    className={`flex min-w-0 flex-col overflow-hidden rounded-xl border ${
                      second ? 'select-none' : ''
                    } ${monitorPalette}`}
                  >
                    {alertWake && (
                      <p
                        role="alert"
                        className="border-y-2 border-[#EF4444] bg-[#240B0E] px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#EF4444]"
                      >
                        ## PRIORITY ALERT · ALERT WAKE ~16–18 W · MEDIA SUSPENDED ##
                      </p>
                    )}

                    <div
                      className={`flex items-center justify-between border-b border-[#F59E0B]/30 px-3 ${
                        !second ? 'py-1' : 'py-1.5'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2 truncate">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]">
                          <Icon name="screen" className="h-3 w-3" />
                        </span>
                        <div className="truncate text-xs font-bold text-[#F8FAFC]">
                          Monitor {second ? '02' : '01'}
                          <span className="ml-1.5 text-[10px] font-medium text-[#38BDF8]">
                            {second
                              ? 'Secondary · Single-focus switcher (15:10)'
                              : 'Primary · Chartplotter (15:10)'}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
                        ● Online
                      </span>
                    </div>

                    {second && (
                      <div className="flex h-9 items-center gap-2 overflow-x-auto border-b border-[#F59E0B]/30 px-3">
                        <div
                          role="tablist"
                          aria-label="Secondary display view"
                          className="flex h-full gap-3"
                        >
                          {tabs.map((t) => (
                            <button
                              role="tab"
                              aria-selected={secondary === t}
                              className={`${button} min-h-7 shrink-0 rounded-none border-b-2 text-[11px] ${
                                secondary === t
                                  ? 'border-b-2 border-[#38BDF8] font-bold text-[#38BDF8]'
                                  : 'border-transparent font-medium text-[#F59E0B]'
                              }`}
                              key={t}
                              onClick={() => setSecondary(t)}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="h-[410px] w-full overflow-hidden sm:h-[450px]">
                      {second && secondary === 'AIS traffic' ? (
                        <CpaPlot staleFeed={staleFeed} />
                      ) : second && secondary === 'Charts (Swipe)' && !docked ? (
                        <SwipeChartDeck
                          chartIndex={chartIndex}
                          onChangeChart={setChartIndex}
                          staleFeed={staleFeed}
                          telemetryStatus={telemetryStatus}
                          navProfile={navProfile}
                          telemetry={telemetry}
                        />
                      ) : second && secondary === 'OpenCPN Profile' && !docked ? (
                        <div className="flex h-full flex-col justify-between overflow-auto bg-[#090A0D] p-3 text-[#F59E0B]">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-2">
                              <div>
                                <h3 className="text-sm font-bold text-[#F8FAFC]">
                                  OpenCPN / OpenPlotter Core &amp; Chart Settings
                                </h3>
                                <p className="text-[11px] text-[#38BDF8]">
                                  UK tidal safety, vector rendering &amp; quick layer hotkeys (S / T / A)
                                </p>
                              </div>
                              <span className="rounded border border-[#22C55E]/60 bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
                                SAFE DEPTH: {safetyDepthNum.toFixed(1)} m
                              </span>
                            </div>

                            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                              <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2.5">
                                <div className="text-[11px] font-bold text-[#38BDF8]">
                                  ORIENTATION &amp; RELATIVE MOTION
                                </div>
                                <div className="mt-1.5 flex gap-2">
                                  {(['North-Up', 'Head-Up'] as const).map((mode) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      aria-pressed={navProfile.orientation === mode}
                                      onClick={() =>
                                        setNavProfile((prev) => ({ ...prev, orientation: mode }))
                                      }
                                      className={`min-h-8 flex-1 cursor-pointer rounded-lg border px-2 text-xs font-bold ${
                                        navProfile.orientation === mode
                                          ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                                          : 'border-[#F59E0B]/40 text-[#F59E0B]'
                                      }`}
                                    >
                                      {mode}
                                    </button>
                                  ))}
                                </div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    aria-pressed={navProfile.lookAhead}
                                    onClick={() =>
                                      setNavProfile((prev) => ({
                                        ...prev,
                                        lookAhead: !prev.lookAhead,
                                      }))
                                    }
                                    className={`min-h-8 cursor-pointer rounded-lg border px-2 text-[11px] font-bold ${
                                      navProfile.lookAhead
                                        ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                                        : 'border-[#F59E0B]/40 text-[#F59E0B]'
                                    }`}
                                  >
                                    Look-Ahead: {navProfile.lookAhead ? 'ON' : 'OFF'}
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={navProfile.showHeading}
                                    onClick={() =>
                                      setNavProfile((prev) => ({
                                        ...prev,
                                        showHeading: !prev.showHeading,
                                      }))
                                    }
                                    className={`min-h-8 cursor-pointer rounded-lg border px-2 text-[11px] font-bold ${
                                      navProfile.showHeading
                                        ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                                        : 'border-[#F59E0B]/30 text-[#F59E0B]/60'
                                    }`}
                                  >
                                    Heading Line
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={navProfile.showCog}
                                    onClick={() =>
                                      setNavProfile((prev) => ({
                                        ...prev,
                                        showCog: !prev.showCog,
                                      }))
                                    }
                                    className={`min-h-8 cursor-pointer rounded-lg border px-2 text-[11px] font-bold ${
                                      navProfile.showCog
                                        ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                                        : 'border-[#F59E0B]/30 text-[#F59E0B]/60'
                                    }`}
                                  >
                                    COG Vector
                                  </button>
                                </div>
                              </div>

                              <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2.5">
                                <div className="text-[11px] font-bold text-[#38BDF8]">
                                  SAFETY DEPTH &amp; BUFFER (M)
                                </div>
                                <div className="mt-1.5 grid grid-cols-2 gap-2.5 text-xs">
                                  <label className="block">
                                    <span className="font-semibold text-[#F59E0B]">
                                      Draft: {navProfile.draftM.toFixed(1)}m
                                    </span>
                                    <input
                                      type="range"
                                      min="1.0"
                                      max="3.2"
                                      step="0.1"
                                      value={navProfile.draftM}
                                      onChange={(e) =>
                                        setNavProfile((prev) => ({
                                          ...prev,
                                          draftM: Number(e.target.value),
                                        }))
                                      }
                                      className="mt-1 w-full accent-[#38BDF8]"
                                    />
                                  </label>
                                  <label className="block">
                                    <span className="font-semibold text-[#22C55E]">
                                      Buffer: +{navProfile.bufferM.toFixed(1)}m
                                    </span>
                                    <input
                                      type="range"
                                      min="0.5"
                                      max="1.5"
                                      step="0.1"
                                      value={navProfile.bufferM}
                                      onChange={(e) =>
                                        setNavProfile((prev) => ({
                                          ...prev,
                                          bufferM: Number(e.target.value),
                                        }))
                                      }
                                      className="mt-1 w-full accent-[#22C55E]"
                                    />
                                  </label>
                                </div>
                                <p className="mt-1.5 text-[10px] text-[#38BDF8]">
                                  4-colour depth shading uses draft + safety buffer to flag shoals.
                                </p>
                              </div>
                            </div>

                            <div className="mt-2.5 rounded-lg border border-[#38BDF8]/30 bg-[#0B1926]/60 p-2.5">
                              <div className="text-[11px] font-bold text-[#38BDF8]">
                                OPENCPN CHART ENGINE &amp; HOTKEY LAYERS (S / T / A)
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {[
                                  ['OpenGL', 'openGl'],
                                  ['Quilt [Q]', 'quiltingQ'],
                                  ['De-Clutter Text', 'declutteredText'],
                                  ['4-Col Depth', 'fourColourDepth'],
                                  ['[S] Soundings', 'soundingsS'],
                                  ['[T] Labels', 'textLabelsT'],
                                  ['[A] Anchor/Bed', 'anchoringA'],
                                ].map(([label, key]) => {
                                  const active = navProfile[key as keyof NavProfile] as boolean;
                                  return (
                                    <button
                                      key={label}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() =>
                                        setNavProfile((prev) => ({
                                          ...prev,
                                          [key]: !active,
                                        }))
                                      }
                                      className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[11px] font-bold ${
                                        active
                                          ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                                          : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                                      }`}
                                    >
                                      {label}: {active ? 'ON' : 'OFF'}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/30 pt-1.5 text-[11px] text-[#38BDF8]">
                            <span>
                              North-Up for passage; Head-Up for tight harbour pilotage · HDG vs COG shows set/drift.
                            </span>
                            <span className="font-bold text-[#22C55E]">
                              SAFE CONTOUR {safetyDepthNum.toFixed(1)}M
                            </span>
                          </div>
                        </div>
                      ) : !second && !docked ? (
                        <Chart
                          night={night}
                          telemetryStatus={telemetryStatus}
                          staleFeed={staleFeed}
                          navProfile={navProfile}
                          telemetry={telemetry}
                        />
                      ) : (
                        <div className="flex h-full flex-col justify-between overflow-auto bg-[#090A0D] p-2 text-[#F59E0B]">
                          {!second ? (
                            <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center">
                              <h3 className="text-xl font-bold text-[#F8FAFC]">
                                Navigation safely set aside
                              </h3>
                              <p className="max-w-xs text-sm font-medium text-[#F59E0B]">
                                Clean Docked Mode 3 preview. The independent watchkeeper remains on
                                duty.
                              </p>
                            </div>
                          ) : secondary === '2A · Instruments' ? (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-1">
                                <span className="text-[11px] font-bold text-[#F8FAFC]">
                                  2A · HELM &amp; PASSAGE GAUGES
                                </span>
                                <span
                                  className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                                    +keelClearanceM < 1.5
                                      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                                      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
                                  }`}
                                >
                                  KEEL CLR {keelClearanceM} m
                                </span>
                              </div>

                              <div className="my-1 grid flex-1 grid-cols-2 gap-1.5">
                                <DepthGaugeCard
                                  depthM={telemetry.depthM}
                                  safetyDepthM={safetyDepthNum}
                                />
                                <SpeedGaugeCard
                                  stwKn={telemetry.stwKn}
                                  sogKn={telemetry.sogKn}
                                />

                                <WindDialGauge angleDeg={telemetry.windAngleDeg} />
                                <HeadingCogDial
                                  hdgDeg={telemetry.hdgDeg}
                                  cogDeg={telemetry.cogDeg}
                                />

                                <div className="flex items-center justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/70 px-2.5 py-1.5">
                                  <div>
                                    <div className="text-[11px] font-bold text-[#38BDF8]">
                                      WIND · {windSideLabel}
                                    </div>
                                    <div className="text-lg font-bold text-[#F8FAFC]">
                                      {telemetry.windKn.toFixed(1)}{' '}
                                      <span className="text-[10px] text-[#38BDF8]">kn</span>
                                    </div>
                                  </div>
                                  <div className="text-right text-[10px] font-bold text-[#22C55E]">
                                    AWA {Math.abs(Math.round(telemetry.windAngleDeg))}°{' '}
                                    {telemetry.windAngleDeg < 0 ? 'P' : 'S'}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] px-2.5 py-1.5">
                                  <div>
                                    <div className="text-[11px] font-bold text-[#F59E0B]">
                                      HDG / COG
                                    </div>
                                    <div className="text-sm font-bold text-[#F8FAFC]">
                                      <span className="text-[#F59E0B]">
                                        H {Math.round(telemetry.hdgDeg)}°
                                      </span>{' '}
                                      <span className="text-[#22C55E]">
                                        / C {Math.round(telemetry.cogDeg)}°
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-right text-[10px] font-semibold text-[#38BDF8]">
                                    Amber HDG · Green COG
                                  </div>
                                </div>
                              </div>

                              <div
                                className={`border-t border-[#F59E0B]/30 pt-0.5 text-center text-[10px] font-bold ${
                                  staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
                                }`}
                              >
                                {telemetryStatus}
                              </div>
                            </>
                          ) : secondary === '2B · Weather / MSI' ? (
                            <WeatherForecastPanel
                              telemetry={telemetry}
                              onUpdateBaro={(nextHpa, nextHistory3h, nextTrend) =>
                                setTelemetry((prev) => ({
                                  ...prev,
                                  baroHpa: nextHpa,
                                  baroHistory3h: nextHistory3h,
                                  baroTrend: nextTrend,
                                }))
                              }
                              alert={alert}
                              staleFeed={staleFeed}
                              telemetryStatus={telemetryStatus}
                              onNotify={notify}
                            />
                          ) : secondary.includes('Now playing') ? (
                            <FlacNowPlayingPanel
                              alertWake={alertWake}
                              playing={playing}
                              onTogglePlay={() => setPlaying(!playing)}
                            />
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                              <p className="text-sm font-semibold text-[#38BDF8]">
                                {secondary.includes('Games')
                                  ? 'Piccolo-2go · FBNeo · BlastEm · Cannonball'
                                  : 'Light desktop · Notes · Files · Documents'}
                              </p>
                              <button
                                className={`${button} border border-[#F59E0B] bg-[#090A0D] px-5 text-sm font-bold text-[#F59E0B]`}
                                onClick={() =>
                                  notify(
                                    'Launcher preview only. Native applications require the Zero hardware runtime.'
                                  )
                                }
                              >
                                Open launcher preview
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div
                      className={`grid grid-cols-3 divide-x divide-[#F59E0B]/30 border-t border-[#F59E0B]/40 ${
                        !second ? 'py-0.5' : 'py-1'
                      }`}
                    >
                      {(second
                        ? [
                            ['TARGETS', String(targets.length), 'tracked', 'text-[#22C55E]'],
                            [
                              'NEAREST CPA',
                              nearestCpa.toFixed(1),
                              'nm · <1.0 alert',
                              nearestCpa < 1.0 ? 'text-[#EF4444]' : 'text-[#22C55E]',
                            ],
                            [
                              'FEED STATE',
                              staleFeed ? 'STALE' : 'UDP',
                              staleFeed ? 'no feed' : 'simulated',
                              staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]',
                            ],
                          ]
                        : [
                            [
                              'SOG',
                              staleFeed ? '—' : telemetry.sogKn.toFixed(1),
                              staleFeed ? 'stale feed' : 'kn · sim',
                              staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]',
                            ],
                            [
                              'COG',
                              staleFeed ? '—' : `${Math.round(telemetry.cogDeg)}°`,
                              staleFeed ? 'stale feed' : 'sim',
                              staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]',
                            ],
                            [
                              'NEXT WAYPOINT',
                              staleFeed ? '—' : telemetry.wpLabel,
                              staleFeed ? 'stale feed' : `${telemetry.wpNm.toFixed(1)} nm`,
                              'text-[#38BDF8]',
                            ],
                          ]
                      ).map(([k, v, u, uTone]) => (
                        <div key={k} className="px-2.5">
                          <div className="text-[8px] font-bold tracking-wide text-[#38BDF8]">{k}</div>
                          <div className="text-[11px] font-bold text-[#F8FAFC]">
                            {v} <span className={`text-[8px] font-bold ${uTone}`}>{u}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex h-5 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-[#F59E0B]/30 px-2.5 text-[8px] font-semibold">
                      <span
                        className={`flex items-center gap-1 truncate ${
                          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
                        }`}
                      >
                        <Icon name={second ? 'check' : 'anchor'} className="h-2.5 w-2.5" />
                        {second
                          ? `${telemetryStatus} · Swipe L/R views · ${
                              docked ? 'Docked 3A/3B/3C' : 'Games/desktop locked'
                            }`
                          : `${telemetryStatus} · oeSENC pending`}
                      </span>
                      <button
                        aria-label={`Focus monitor ${second ? '2' : '1'}`}
                        className="shrink-0 cursor-pointer rounded px-1 text-[#F59E0B]"
                        onClick={() => {
                          setNav('Displays');
                          notify(
                            `Monitor ${
                              second ? '02 · simulated AIS / views' : '01 · external OpenSeaMap'
                            } selected. ${telemetryStatus}.`
                          );
                        }}
                      >
                        <Icon name="expand" className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            </>
          )}

          {(nav === 'Overview' || nav === 'E-paper') && (
            <section className="mt-7 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
              <article className={`rounded-xl border p-5 ${cardSurface}`}>
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
                      <Icon name="paper" className="h-4 w-4 text-[#38BDF8]" />
                      Exterior e-paper
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[#F59E0B]">
                      CrowPanel 5.79″ · 792 × 272 · Junction-box mounted
                    </p>
                  </div>
                  <span className="rounded-full border border-[#22C55E] bg-[#09150E] px-2.5 py-1 text-xs font-bold text-[#22C55E]">
                    ● Online
                  </span>
                </div>

                <div className="rounded-xl bg-[#000000] p-2.5">
                  <div
                    style={{ filter: 'url(#epaper-1bit)' }}
                    className="rounded-md bg-[#F5F5F0] px-4 py-3 font-mono text-[#000000] antialiased [color-scheme:light] [&_*]:!border-[#000000] [&_*]:!divide-[#000000]"
                  >
                    <div className="flex flex-wrap justify-between gap-2 border-b-2 pb-2 text-xs font-bold">
                      <span>
                        SOLSTICE / {page}: {paperPages[page]}
                      </span>
                      <span>
                        {docked ? 'DOCKED' : 'TRANSIT'} · 14:32 UTC
                      </span>
                    </div>

                    <div
                      role="status"
                      className={`mt-2 border px-2 py-2 text-sm font-bold ${
                        alert === 'High-Urgency' ? 'bg-[#000000] text-[#F59E0B]' : ''
                      }`}
                    >
                      {alert === 'High-Urgency'
                        ? `## COLLISION CPA ${nearestCpa.toFixed(1)} NM · CHECK TRAFFIC ##`
                        : alert === 'Watch-Zone'
                        ? '[o ◎ WATCH-ZONE · TARGET NEARBY]'
                        : 'NORMAL · NO ACTIVE ALERT'}
                    </div>

                    {menuOpen ? (
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        {paperPages.map((p, i) => (
                          <button
                            key={p}
                            aria-pressed={dialPage === i}
                            className={`${button} px-3 text-left text-sm font-bold ${
                              dialPage === i ? 'bg-[#000000] text-[#F59E0B]' : ''
                            }`}
                            onClick={() => setDialPage(i)}
                          >
                            {i}: {p}
                            {dialPage === i ? ' ←' : ''}
                          </button>
                        ))}
                      </div>
                    ) : page === 0 ? (
                      <div className="grid grid-cols-1 divide-y py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                        {[
                          [
                            'TRAFFIC / CPA',
                            `${targets.length} TGT · ${nearestCpa.toFixed(1)}NM`,
                            alert === 'Normal'
                              ? 'NO ALERT'
                              : alert === 'Watch-Zone'
                              ? '[o ◎ WATCH]'
                              : '## URGENT ##',
                          ],
                          [
                            'POWER & WATER',
                            `${telemetry.batteryV.toFixed(1)}V ${telemetry.batteryPct}%`,
                            `RO ${telemetry.roPct}%`,
                          ],
                          [
                            'WATCH / STEER',
                            staleFeed ? 'FEED STALE' : 'CUBIE OK',
                            'WINDVANE 0W',
                          ],
                        ].map(([label, first, secondLine]) => (
                          <div key={label} className="min-w-0 px-2 py-2">
                            <div className="text-xs font-bold">{label}</div>
                            <div className="mt-3 text-sm font-bold">{first}</div>
                            <div className="mt-2 text-sm font-bold">{secondLine}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-3 py-4">
                        {(page === 1
                          ? [
                              ['BATTERY', String(telemetry.batteryPct), '%'],
                              ['BUS', telemetry.batteryV.toFixed(1), 'V'],
                              ['RO', String(telemetry.roPct), '%'],
                            ]
                          : page === 2
                          ? [
                              ['WIND', telemetry.windKn.toFixed(1), 'kn'],
                              ['BARO', String(telemetry.baroHpa), 'hPa'],
                              ['SEA', 'SLIGHT', ''],
                            ]
                          : page === 3
                          ? [
                              ['DEPTH', telemetry.depthM.toFixed(1), 'm'],
                              ['SOG', telemetry.sogKn.toFixed(1), 'kn'],
                              ['AIS', staleFeed ? 'STALE' : '12', staleFeed ? '' : 's'],
                            ]
                          : [
                              ['CRITICAL', alert === 'High-Urgency' ? '1' : '0', ''],
                              ['CAUTION', alert === 'Watch-Zone' ? '1' : '0', ''],
                              ['SHOCK', telemetry.shockG.toFixed(1), 'G'],
                            ]
                        ).map(([k, v, u]) => (
                          <div key={k}>
                            <div className="text-xs font-bold">{k}</div>
                            <div className="mt-1 text-xl font-bold">
                              {v}
                              <span className="ml-1 text-sm font-semibold">{u}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap justify-between gap-2 border-t pt-2 text-xs font-bold">
                      <span>{menuOpen ? 'DIAL: SELECT · PUSH: OPEN' : 'WATCHKEEPER INDEPENDENT'}</span>
                      <span>{page + 1}/5 · 792×272 1-BIT</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#F59E0B]">
                  <span>Last refresh {refresh} · 1-bit B/W repeater</span>
                  <div className="flex items-center gap-1">
                    <button
                      className={`${button} px-3 text-[#F59E0B]`}
                      aria-label="Previous e-paper page"
                      onClick={() => setPage((page + 4) % 5)}
                    >
                      ←
                    </button>
                    {Array.from({ length: 5 }, (_, i) => (
                      <button
                        key={i}
                        aria-label={`E-paper page ${i + 1}`}
                        aria-pressed={page === i}
                        onClick={() => setPage(i)}
                        className={`${button} flex w-5 items-center justify-center`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            page === i ? 'bg-[#22C55E]' : 'bg-[#F59E0B]/40'
                          }`}
                        />
                      </button>
                    ))}
                    <button
                      className={`${button} px-3 text-[#F59E0B]`}
                      aria-label="Next e-paper page"
                      onClick={() => setPage((page + 1) % 5)}
                    >
                      →
                    </button>
                  </div>
                </div>
              </article>

              {nav === 'E-paper' ? (
                <article className={`rounded-xl border p-5 ${cardSurface}`}>
                  <h2 className="text-base font-bold text-[#F8FAFC]">CrowPanel 5.79″ controls</h2>
                  <p className="mt-2 text-sm font-medium text-[#38BDF8]">
                    Physical input simulator · Menu / Dial / Exit
                  </p>
                  <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#090A0D] p-4 text-[#F59E0B]">
                    <button
                      className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                      onClick={() => {
                        setMenuOpen(true);
                        setDialPage(page);
                      }}
                    >
                      Menu
                    </button>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        aria-label="Dial Up"
                        className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                        onClick={() =>
                          menuOpen
                            ? setDialPage((dialPage + 4) % 5)
                            : setPage((page + 4) % 5)
                        }
                      >
                        ↑ Dial Up
                      </button>
                      <button
                        aria-label="Dial Push"
                        className={`${button} min-h-14 rounded-full border-2 border-[#EF4444] bg-[#240B0E] px-5 text-sm font-bold text-[#EF4444]`}
                        onClick={() => {
                          if (menuOpen) {
                            setPage(dialPage);
                            setMenuOpen(false);
                          } else {
                            setDialPage(page);
                            setMenuOpen(true);
                          }
                        }}
                      >
                        Dial Push
                      </button>
                      <button
                        aria-label="Dial Down"
                        className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                        onClick={() =>
                          menuOpen
                            ? setDialPage((dialPage + 1) % 5)
                            : setPage((page + 1) % 5)
                        }
                      >
                        ↓ Dial Down
                      </button>
                    </div>
                    <button
                      className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                      onClick={() => {
                        setMenuOpen(false);
                        setPage(0);
                      }}
                    >
                      Exit
                    </button>
                  </div>
                  <p className="text-sm font-medium text-[#F59E0B]">
                    Turn to browse. Push to open. Exit returns to 0: OVERVIEW. These controls never
                    acknowledge or clear an active alert.
                  </p>
                  <fieldset className="mt-5 border-t border-[#F59E0B]/30 pt-4">
                    <legend className="text-sm font-bold text-[#F8FAFC]">Alert State</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['Normal', 'Watch-Zone', 'High-Urgency'] as const).map((state) => (
                        <button
                          key={state}
                          aria-pressed={alert === state}
                          className={`${button} border px-3 text-sm font-bold ${
                            alert === state
                              ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]'
                              : 'border-[#F59E0B]/50 text-[#F59E0B]'
                          }`}
                          onClick={() => setAlert(state)}
                        >
                          {state}
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-sm font-medium text-[#38BDF8]">
                      Watch-Zone: [o ◎ ...] · High-Urgency: inverted ## ... ## banner. 1-bit B/W
                      e-paper remains independent of cabin state.
                    </p>
                  </fieldset>
                </article>
              ) : (
                <article className={`rounded-xl border p-5 ${cardSurface}`}>
                  <h2 className="text-base font-bold text-[#F8FAFC]">Built for the passage</h2>
                  <p className="mt-1 text-sm font-medium text-[#38BDF8]">
                    Small footprint. Clear boundaries. No subscriptions.
                  </p>
                  <div className="mt-5 space-y-5">
                    {[
                      [
                        'One-way, by design',
                        'Cubie → Zero · Atomic UDP · No return handshake',
                      ],
                      [
                        'Independent power rails',
                        'Watchkeeper, host and displays stay isolated',
                      ],
                      [
                        'Charts that stay yours',
                        'Mandatory oeSENC · £20–£35 / region · Never expire',
                      ],
                    ].map(([title, desc]) => (
                      <div key={title} className="flex gap-3">
                        <span className="mt-0.5 text-[#22C55E]">
                          <Icon name="check" className="h-4 w-4" />
                        </span>
                        <div className="text-sm font-bold text-[#F8FAFC]">
                          {title}
                          <p className="mt-1 text-sm font-medium leading-5 text-[#F59E0B]">
                            {desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#F59E0B]/30 pt-4">
                    <span className="text-sm font-semibold text-[#22C55E]">
                      Complete display stack
                    </span>
                    <span className="text-lg font-bold text-[#F8FAFC]">
                      £300–£420 <span className="text-xs font-semibold text-[#38BDF8]">est.</span>
                    </span>
                  </div>
                </article>
              )}
            </section>
          )}

          {nav === 'Power & system' && (
            <section className="grid gap-5 md:grid-cols-2">
              {rails.map((r) => (
                <article key={r.name} className={`rounded-xl border p-6 ${cardSurface}`}>
                  <Icon name="power" className="h-5 w-5 text-[#22C55E]" />
                  <h2 className="mt-4 text-lg font-bold text-[#F8FAFC]">{r.name}</h2>
                  <p className="mt-1 text-sm font-medium text-[#38BDF8]">{r.node}</p>
                  <div className="my-5 text-4xl font-bold text-[#F8FAFC]">
                    {r.watts} <span className="text-sm font-semibold text-[#22C55E]">W / 25 W</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full border border-[#F59E0B]/40 bg-[#090A0D]">
                    <div
                      className="h-full bg-[#22C55E]"
                      style={{ width: `${(r.watts / 25) * 100}%` }}
                    />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#F59E0B]">
                    12.8 V → 5.0 V · 5 A · Isolated feed
                  </p>
                </article>
              ))}

              <article className={`rounded-xl border p-6 ${cardSurface}`}>
                <h2 className="text-lg font-bold text-[#F8FAFC]">Starlink · On demand only</h2>
                <div className="my-5 text-4xl font-bold text-[#22C55E]">
                  0 <span className="text-sm font-semibold">W · OFF</span>
                </div>
                <p className="text-sm font-medium leading-6 text-[#F59E0B]">
                  Switched 12.8 V → 57 V rail. This preview does not energize hardware. Watchkeeper
                  operation is independent of connectivity.
                </p>
                <button
                  className={`${button} mt-5 border border-[#38BDF8] bg-[#0B1926] px-4 text-sm font-bold text-[#38BDF8]`}
                  onClick={() =>
                    notify(
                      'Connectivity request simulated. Starlink hardware remains unconnected and OFF.'
                    )
                  }
                >
                  Preview connectivity request
                </button>
              </article>
            </section>
          )}

          {nav === 'Settings' && (
            <section className={`max-w-2xl space-y-6 rounded-xl border p-6 ${cardSurface}`}>
              <h2 className="text-lg font-bold text-[#F8FAFC]">Display preferences</h2>
              <label className="block text-sm font-bold text-[#38BDF8]" htmlFor="brightness">
                Preview brightness · {brightness}%
              </label>
              <input
                id="brightness"
                aria-label="Preview brightness"
                className="min-h-11 w-full accent-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-4"
                type="range"
                min="20"
                max="100"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
              />
              <button
                aria-pressed={alertWake}
                className={`${button} flex w-full items-center justify-center gap-3 border-2 px-4 py-4 text-sm font-bold ${
                  alertWake
                    ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]'
                    : 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                }`}
                onClick={() => {
                  setPlaying(false);
                  setTheme('Alert Wake');
                  notify(
                    'Alert Wake simulated across both monitors. Priority framing enabled; media suspended.'
                  );
                }}
              >
                <Icon name="bell" />
                Simulate Alert Wake (~16–18 W)
              </button>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Display palette">
                {(['Day', 'Night Dim', 'Alert Wake'] as const).map((t) => (
                  <button
                    key={t}
                    aria-pressed={theme === t}
                    className={`${button} border px-4 text-sm font-bold ${
                      theme === t
                        ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                        : 'border-[#F59E0B]/50 text-[#F59E0B]'
                    }`}
                    onClick={() => {
                      setTheme(t);
                      if (t === 'Alert Wake') setPlaying(false);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                aria-pressed={staleFeed}
                className={`${button} border px-4 text-sm font-bold ${
                  staleFeed
                    ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]'
                    : 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                }`}
                onClick={() => {
                  const next = !staleFeed;
                  setStaleFeed(next);
                  notify(
                    next
                      ? 'Simulated UDP NMEA watchdog stale state enabled (no live feed).'
                      : 'Simulated UDP NMEA feed state restored to normal preview.'
                  );
                }}
              >
                {staleFeed ? 'Restore simulated UDP feed status' : 'Simulate stale UDP watchdog'}
              </button>
              <p className="text-sm font-medium leading-6 text-[#F59E0B]">
                Night Dim targets ~6–8 W; Alert Wake targets ~16–18 W. These are illustrative
                display-state budgets, not measured consumption.
              </p>
            </section>
          )}

          {nav === 'E-paper' && (
            <button
              className={`${button} mt-5 border border-[#22C55E] bg-[#09150E] px-5 text-sm font-bold text-[#22C55E]`}
              onClick={() => {
                setRefresh(new Date().toISOString().slice(11, 19));
                notify('E-paper preview refreshed locally. No device is connected.');
              }}
            >
              Refresh e-paper preview
            </button>
          )}

          <footer className="mt-7 flex flex-wrap justify-between gap-3 border-t border-[#F59E0B]/35 pt-5 text-xs font-semibold text-[#38BDF8]">
            <span>Local interface preview · Illustrative data · Not for navigation</span>
            <span>Designed to stay on watch. Not in your way.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
