import { useCallback, useMemo, useState } from 'react';
import { Icon } from '@/components/Icons';
import type { TelemetryState } from '@/types/marineUi';

const DEFAULT_BATTERY_V = 13.3;
const DEFAULT_BATTERY_PCT = 84;
const DEFAULT_NET_CURRENT_A = 6.8;
const DEFAULT_CHARGE_SOURCE: TelemetryState['chargeSource'] = 'solar';
const DEFAULT_FREEZER_TEMP_C = -18.0;
const DEFAULT_TANK_PCT = 78;
const DEFAULT_BILGE_DRY = true;
const DEFAULT_HDG_DEG = 251;
const DEFAULT_COG_DEG = 243;
const DEFAULT_SOG_KN = 5.6;
const DEFAULT_WIND_KN = 16.7;
const DEFAULT_DEPTH_M = 12.9;

export type EpaperDisplayLayer = 'view2_basic' | 'view1_advance';
export type EpaperThemeMode = 'mono-1bit' | 'paper-white' | 'dark-bridge';
export type AdvanceScenarioKey =
  | 'nominal'
  | 'cpa'
  | 'stale-ais'
  | 'tide-shoal'
  | 'squall-ro'
  | 'missing-sensors';

export interface AisDialBlip {
  id: string;
  bearingDeg: number;
  rangeNm: number;
  closing: boolean;
}

export interface AdvanceEpaperPreset {
  key: AdvanceScenarioKey;
  buttonLabel: string;
  logCode: string;
  modeMotion: string;
  watchkeeper: string;
  priority: 'NORMAL' | 'WATCH-ZONE' | 'HIGH-URGENCY';
  utc: string;
  ageSec: number | null;
  watchdogLive: boolean;
  tideBadge: string;
  tideStatusText: 'Verified' | 'UnverifiedMissingData' | 'StaleData';
  sogKn: number | null;
  cogDeg: number | null;
  hdgDeg: number | null;
  stwKn: number | null;
  setDeg: number | null;
  driftKn: number | null;
  leewayDeg: number | null;
  depthM: number | null;
  draftM: number;
  bufferM: number;
  ukcM: number | null;
  shoalBadge: string;
  waypointCode: string | null;
  waypointNm: number | null;
  waypointTtw: string | null;
  etaUtc: string | null;
  gnssHealth: string;
  navHealth: string;
  aisHeader: string;
  aisFooter: string;
  cpaNm: number | null;
  tcpaMin: number | null;
  targetCountBadge: string;
  closingBadge: string;
  closingAlert: boolean;
  aisAgeText: string;
  aisWindowText: string;
  aisStale: boolean;
  blips: AisDialBlip[];
  modelBadge: string;
  windKt: number | null;
  gustKt: number | null;
  spreadKt: number | null;
  baroHpa: number | null;
  baroDelta3h: number | null;
  squallBadge: string;
  squallAlert: boolean;
  windDirDeg: number | null;
  modelSummary: string;
  msiTime: string;
  msiText: string;
  socPct: number | null;
  usableWh: number | null;
  bankCapWh: number;
  solarW: number | null;
  runwayLabel: string;
  netWhDayLabel: string;
  powerAlert: boolean;
  freezerBadge: string;
  roInhibitBadge: string;
  roInhibitActive: boolean;
  pumpBadge: string;
}

export interface EpaperPushLogRow {
  id: string;
  utc: string;
  code: string;
  digest: string;
}

const ADVANCE_PRESETS: AdvanceEpaperPreset[] = [
  {
    key: 'nominal',
    buttonLabel: '1. Nominal Transit',
    logCode: 'SCENARIO:NOMINAL',
    modeMotion: 'TRN·UNDERWAY',
    watchkeeper: 'A5E·AWAKE·STR:ARM',
    priority: 'NORMAL',
    utc: '02:14:05Z',
    ageSec: 16,
    watchdogLive: false,
    tideBadge: 'TIDE:OK',
    tideStatusText: 'Verified',
    sogKn: 6.4,
    cogDeg: 238,
    hdgDeg: 252,
    stwKn: 7.1,
    setDeg: 168,
    driftKn: 1.2,
    leewayDeg: -14,
    depthM: 4.3,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: 2.3,
    shoalBadge: 'SHL:CLEAR',
    waypointCode: 'WP04',
    waypointNm: 14.6,
    waypointTtw: '2h17m',
    etaUtc: '04:31Z',
    gnssHealth: 'OK (420ms)',
    navHealth: 'OK (180ms)',
    aisHeader: 'AIS:OK 42s',
    aisFooter: 'AIS FRESH·GUARD LIVE',
    cpaNm: 1.85,
    tcpaMin: 16.4,
    targetCountBadge: '0 TGT',
    closingBadge: 'CLS:NO',
    closingAlert: false,
    aisAgeText: '42s / 600s',
    aisWindowText: '≤600s',
    aisStale: false,
    blips: [],
    modelBadge: 'MOD:3/3',
    windKt: 16,
    gustKt: 21,
    spreadKt: 5,
    baroHpa: 1011.2,
    baroDelta3h: -1.8,
    squallBadge: 'SQ:DROP -1.8/3h',
    squallAlert: false,
    windDirDeg: 225,
    modelSummary: 'MO/OM/EU ±2k·±0.7',
    msiTime: 'WZ04·1.4h',
    msiText: 'GALE/SQ WZ04',
    socPct: 76,
    usableWh: 2179,
    bankCapWh: 2867,
    solarW: 265,
    runwayLabel: '145.3h (6.1d)',
    netWhDayLabel: '-168Wh/d',
    powerAlert: false,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:OFF FRZ:45W',
    roInhibitActive: false,
    pumpBadge: 'BLG:DRY·RO:STBY',
  },
  {
    key: 'cpa',
    buttonLabel: '2. Live CPA Alert',
    logCode: 'SCENARIO:CPA',
    modeMotion: 'TRN·UNDERWAY',
    watchkeeper: 'A5E·AWAKE·STR:ARM',
    priority: 'HIGH-URGENCY',
    utc: '02:18:40Z',
    ageSec: 16,
    watchdogLive: false,
    tideBadge: 'TIDE:OK',
    tideStatusText: 'Verified',
    sogKn: 6.8,
    cogDeg: 240,
    hdgDeg: 246,
    stwKn: 7.0,
    setDeg: 185,
    driftKn: 0.8,
    leewayDeg: -6,
    depthM: 13.7,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: 11.7,
    shoalBadge: 'SHL:CLEAR',
    waypointCode: 'WP04',
    waypointNm: 14.1,
    waypointTtw: '2h04m',
    etaUtc: '04:23Z',
    gnssHealth: 'OK (250ms)',
    navHealth: 'OK (120ms)',
    aisHeader: 'AIS:OK 14s',
    aisFooter: 'LIVE CPA ALERT <1.0NM',
    cpaNm: 0.42,
    tcpaMin: 5.2,
    targetCountBadge: '2 TGT',
    closingBadge: 'CLS:YES',
    closingAlert: true,
    aisAgeText: '14s / 600s',
    aisWindowText: '≤600s',
    aisStale: false,
    blips: [
      { id: 'cpa-1', bearingDeg: 35, rangeNm: 0.6, closing: true },
      { id: 'cpa-2', bearingDeg: 120, rangeNm: 2.7, closing: false },
    ],
    modelBadge: 'MOD:3/3',
    windKt: 14,
    gustKt: 18,
    spreadKt: 4,
    baroHpa: 1014.8,
    baroDelta3h: -0.4,
    squallBadge: 'SQ:OK +4k',
    squallAlert: false,
    windDirDeg: 210,
    modelSummary: 'MO/OM/EU ±1k·±0.4',
    msiTime: 'VTS-CH14·0.8h',
    msiText: 'TFC LANE XING',
    socPct: 82,
    usableWh: 2351,
    bankCapWh: 2867,
    solarW: 280,
    runwayLabel: '+312Wh/d SURP',
    netWhDayLabel: '+312Wh/d',
    powerAlert: false,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:OFF FRZ:45W',
    roInhibitActive: false,
    pumpBadge: 'BLG:DRY·RO:STBY',
  },
  {
    key: 'stale-ais',
    buttonLabel: '3. Stale AIS',
    logCode: 'SCENARIO:STALE_AIS',
    modeMotion: 'TRN·UNDERWAY',
    watchkeeper: 'A5E·AWAKE·STR:ARM',
    priority: 'WATCH-ZONE',
    utc: '02:25:12Z',
    ageSec: 2,
    watchdogLive: true,
    tideBadge: 'TIDE:OK',
    tideStatusText: 'Verified',
    sogKn: 6.1,
    cogDeg: 235,
    hdgDeg: 248,
    stwKn: 6.7,
    setDeg: 172,
    driftKn: 1.1,
    leewayDeg: -13,
    depthM: 8.0,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: 6.0,
    shoalBadge: 'SHL:CLEAR',
    waypointCode: 'WP04',
    waypointNm: 13.3,
    waypointTtw: '2h11m',
    etaUtc: '04:36Z',
    gnssHealth: 'OK (600ms)',
    navHealth: 'OK (240ms)',
    aisHeader: 'AIS@745s',
    aisFooter: 'STALE-UNVERIF @745s',
    cpaNm: 0.78,
    tcpaMin: 8.6,
    targetCountBadge: '1 TGT',
    closingBadge: 'CLS:YES',
    closingAlert: false,
    aisAgeText: '745s / 600s',
    aisWindowText: '>600s',
    aisStale: true,
    blips: [{ id: 'stl-1', bearingDeg: 290, rangeNm: 1.1, closing: false }],
    modelBadge: 'MOD:2/3',
    windKt: 18,
    gustKt: 23,
    spreadKt: 5,
    baroHpa: 1009.4,
    baroDelta3h: -2.2,
    squallBadge: 'SQ:DROP -2.2/3h',
    squallAlert: false,
    windDirDeg: 230,
    modelSummary: 'MO/OM/EU ±4k·±1.6',
    msiTime: 'NAVAREA·2.1h',
    msiText: 'AIS RLY DELAY',
    socPct: 71,
    usableWh: 2036,
    bankCapWh: 2867,
    solarW: 255,
    runwayLabel: '135.7h (5.7d)',
    netWhDayLabel: '-120Wh/d',
    powerAlert: false,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:OFF FRZ:45W',
    roInhibitActive: false,
    pumpBadge: 'BLG:DRY·RO:STBY',
  },
  {
    key: 'tide-shoal',
    buttonLabel: '4. Unverified Tide & Shoal',
    logCode: 'SCENARIO:TIDE_SHOAL',
    modeMotion: 'TRN·UNDERWAY',
    watchkeeper: 'A5E·AWAKE·STR:ARM',
    priority: 'HIGH-URGENCY',
    utc: '02:31:00Z',
    ageSec: 16,
    watchdogLive: false,
    tideBadge: 'TIDE:?',
    tideStatusText: 'UnverifiedMissingData',
    sogKn: 5.5,
    cogDeg: 192,
    hdgDeg: 205,
    stwKn: 6.2,
    setDeg: 145,
    driftKn: 1.6,
    leewayDeg: -13,
    depthM: 2.5,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: 0.5,
    shoalBadge: 'SHL:WARN',
    waypointCode: 'WP05',
    waypointNm: 6.2,
    waypointTtw: '1h08m',
    etaUtc: '03:39Z',
    gnssHealth: 'OK (510ms)',
    navHealth: 'OK (210ms)',
    aisHeader: 'AIS:OK 55s',
    aisFooter: 'AIS FRESH·GUARD LIVE',
    cpaNm: 2.4,
    tcpaMin: 22.0,
    targetCountBadge: '0 TGT',
    closingBadge: 'CLS:NO',
    closingAlert: false,
    aisAgeText: '55s / 600s',
    aisWindowText: '≤600s',
    aisStale: false,
    blips: [],
    modelBadge: 'MOD:3/3',
    windKt: 15,
    gustKt: 19,
    spreadKt: 4,
    baroHpa: 1013.0,
    baroDelta3h: -0.9,
    squallBadge: 'SQ:OK +4k',
    squallAlert: false,
    windDirDeg: 175,
    modelSummary: 'MO/OM/EU ±2k·±0.6',
    msiTime: 'WZ02·1.1h',
    msiText: 'SHOAL EBB SET',
    socPct: 69,
    usableWh: 1978,
    bankCapWh: 2867,
    solarW: 270,
    runwayLabel: '131.9h (5.5d)',
    netWhDayLabel: '-48Wh/d',
    powerAlert: false,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:OFF FRZ:45W',
    roInhibitActive: false,
    pumpBadge: 'BLG:DRY·RO:STBY',
  },
  {
    key: 'squall-ro',
    buttonLabel: '5. Squall & RO Load',
    logCode: 'SCENARIO:SQUALL_RO',
    modeMotion: 'TRN·UNDERWAY',
    watchkeeper: 'A5E·AWAKE·STR:ARM',
    priority: 'HIGH-URGENCY',
    utc: '02:40:18Z',
    ageSec: 1,
    watchdogLive: true,
    tideBadge: 'TIDE:OK',
    tideStatusText: 'Verified',
    sogKn: 5.8,
    cogDeg: 226,
    hdgDeg: 242,
    stwKn: 6.9,
    setDeg: 162,
    driftKn: 1.8,
    leewayDeg: -16,
    depthM: 8.9,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: 6.9,
    shoalBadge: 'SHL:CLEAR',
    waypointCode: 'WP05',
    waypointNm: 5.1,
    waypointTtw: '0h53m',
    etaUtc: '03:33Z',
    gnssHealth: 'OK (390ms)',
    navHealth: 'OK (160ms)',
    aisHeader: 'AIS:OK 68s',
    aisFooter: 'AIS FRESH·GUARD LIVE',
    cpaNm: 1.12,
    tcpaMin: 11.5,
    targetCountBadge: '0 TGT',
    closingBadge: 'CLS:NO',
    closingAlert: false,
    aisAgeText: '68s / 600s',
    aisWindowText: '≤600s',
    aisStale: false,
    blips: [{ id: 'sq-1', bearingDeg: 12, rangeNm: 3.3, closing: true }],
    modelBadge: 'MOD:1/3',
    windKt: 25,
    gustKt: 36,
    spreadKt: 11,
    baroHpa: 1002.6,
    baroDelta3h: -4.2,
    squallBadge: 'SQ:ALERT +11k',
    squallAlert: true,
    windDirDeg: 255,
    modelSummary: 'MO/OM/EU ±7k·±3.1',
    msiTime: 'PAN-PAN·0.3h',
    msiText: 'SQUALL 36KT SQ',
    socPct: 48,
    usableWh: 1376,
    bankCapWh: 2867,
    solarW: 290,
    runwayLabel: '6.2h (0.3d)',
    netWhDayLabel: '-5352Wh/d',
    powerAlert: true,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:ON FRZ:INH',
    roInhibitActive: true,
    pumpBadge: 'BLG:ON!·RO:RUN',
  },
  {
    key: 'missing-sensors',
    buttonLabel: '6. Missing/Degraded Sensors',
    logCode: 'SCENARIO:MISSING_SENSORS',
    modeMotion: 'DCK·SLEEP_S3',
    watchkeeper: 'A5E·WOL·STR:STBY',
    priority: 'WATCH-ZONE',
    utc: '02:49:50Z',
    ageSec: 19,
    watchdogLive: false,
    tideBadge: 'TIDE:STL?',
    tideStatusText: 'StaleData',
    sogKn: null,
    cogDeg: 240,
    hdgDeg: null,
    stwKn: null,
    setDeg: null,
    driftKn: null,
    leewayDeg: null,
    depthM: null,
    draftM: 1.5,
    bufferM: 0.5,
    ukcM: null,
    shoalBadge: 'SHL:---',
    waypointCode: 'WP05',
    waypointNm: null,
    waypointTtw: null,
    etaUtc: null,
    gnssHealth: 'DEGRADED (8200ms)',
    navHealth: 'DEGRADED (4100ms)',
    aisHeader: 'AIS:---',
    aisFooter: 'AIS MISSING·UNVERIF',
    cpaNm: null,
    tcpaMin: null,
    targetCountBadge: '--- TGT',
    closingBadge: 'CLS:NO',
    closingAlert: false,
    aisAgeText: '--- / 600s',
    aisWindowText: '>600s',
    aisStale: true,
    blips: [],
    modelBadge: 'MOD:?/3',
    windKt: null,
    gustKt: null,
    spreadKt: null,
    baroHpa: null,
    baroDelta3h: null,
    squallBadge: 'SQ:NO DATA',
    squallAlert: false,
    windDirDeg: null,
    modelSummary: 'WX FEED OFFLINE',
    msiTime: 'FCST·5.2h?',
    msiText: 'MSI >4H STALE',
    socPct: null,
    usableWh: null,
    bankCapWh: 2867,
    solarW: null,
    runwayLabel: '---h (---d)',
    netWhDayLabel: '---Wh/d',
    powerAlert: false,
    freezerBadge: '65L 45W+0W CBX',
    roInhibitBadge: 'RO:OFF FRZ:45W',
    roInhibitActive: false,
    pumpBadge: 'BLG:DRY·RO:STBY',
  },
];

const fmtDeg3 = (deg: number | null): string => {
  if (deg === null || Number.isNaN(deg)) return '---°T';
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  return `${String(norm).padStart(3, '0')}°T`;
};

const fmtSigned = (val: number | null, decimals = 1, suffix = ''): string => {
  if (val === null || Number.isNaN(val)) return `---${suffix}`;
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(decimals)}${suffix}`;
};

function computeDigest(label: string): string {
  let acc = 0x7e51c8;
  for (let i = 0; i < label.length; i += 1) {
    acc = ((acc << 5) - acc + label.charCodeAt(i)) & 0xffffff;
  }
  return `#${acc.toString(16).padStart(6, '0')}`;
}

export function ApplianceHealthStrip({
  telemetry,
  docked,
  starlinkActive = false,
  compact = false,
}: {
  telemetry: TelemetryState;
  docked: boolean;
  starlinkActive?: boolean;
  compact?: boolean;
}) {
  const wifiBlocked = !docked;
  const starlinkLabel = starlinkActive
    ? 'Starlink · Active'
    : 'Starlink 0 W · On-Demand';
  const commitLabel = docked ? 'NVMe/USB WAL Sync' : 'tmpfs · RO Charts';

  return (
    <div
      aria-label="BoatOS and BBN appliance health strip"
      data-telemetry-source={telemetry ? 'TelemetryState' : 'fallback'}
      className={`flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 font-mono text-[9px] font-bold tabular-nums ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
          ro CHARTS
        </span>
        <span className="rounded border border-[#38BDF8]/40 bg-[#070B10] px-1.5 py-0.5 text-[#38BDF8]">
          {commitLabel}
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 ${
            wifiBlocked
              ? 'border-[#F59E0B]/50 bg-[#261B0A] text-[#F59E0B]'
              : 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
          }`}
        >
          {wifiBlocked ? 'Wi-Fi rfkill OFF' : 'Wi-Fi Dock Ready'}
        </span>
      </div>

      <span
        className={`rounded border px-1.5 py-0.5 ${
          starlinkActive
            ? 'border-[#38BDF8] bg-[#0B1926] text-[#F8FAFC]'
            : 'border-white/15 bg-[#070B10] text-[#94A3B8]'
        }`}
      >
        {starlinkLabel}
      </span>
    </div>
  );
}

export function ExteriorEpaperSection({
  cardSurface,
  buttonClass,
  refresh,
  telemetry,
  docked,
  onRefresh,
  onNotify,
}: {
  cardSurface: string;
  buttonClass: string;
  refresh: string;
  telemetry: TelemetryState;
  docked: boolean;
  onRefresh: () => void;
  onNotify: (message: string) => void;
}) {
  // View 2 (Basic Cockpit Repeater) is default; View 1 (Advance 4-Column) is switchable
  const [activeLayer, setActiveLayer] = useState<EpaperDisplayLayer>('view2_basic');
  const [epaperMode, setEpaperMode] = useState<'passage' | 'anchor'>('passage');
  const [epaperOneBit, setEpaperOneBit] = useState(true);
  const [starlinkOnDemand, setStarlinkOnDemand] = useState(false);

  // View 1 (Advance) controls
  const [advanceTheme, setAdvanceTheme] = useState<EpaperThemeMode>('mono-1bit');
  const [advanceScale, setAdvanceScale] = useState<number>(1);
  const [selectedPresetKey, setSelectedPresetKey] =
    useState<AdvanceScenarioKey>('nominal');
  const [pushedFrames, setPushedFrames] = useState<number>(3);
  const [pushHistory, setPushHistory] = useState<EpaperPushLogRow[]>([
    { id: 'h-1', utc: '17:00:02Z', code: 'WATCH_1M_HEARTBEAT', digest: '#7e51c8' },
    { id: 'h-2', utc: '16:59:02Z', code: 'WATCH_1M_HEARTBEAT', digest: '#7e51c8' },
    { id: 'h-3', utc: '16:58:02Z', code: 'WATCH_1M_HEARTBEAT', digest: '#7e51c8' },
    { id: 'h-4', utc: '16:57:02Z', code: 'BOOT_1BIT_1X1', digest: '#7e51c8' },
  ]);

  const recordFramePush = useCallback((code: string, stamp?: string) => {
    const now = new Date();
    const utc =
      stamp ??
      `${String(now.getUTCHours()).padStart(2, '0')}:${String(
        now.getUTCMinutes()
      ).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')}Z`;
    setPushedFrames((n) => n + 1);
    setPushHistory((prev) => [
      {
        id: `${utc}-${code}-${prev.length + 1}`,
        utc,
        code,
        digest: computeDigest(`${utc}:${code}:${prev.length + 1}`),
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const activePreset = useMemo(
    () =>
      ADVANCE_PRESETS.find((p) => p.key === selectedPresetKey) ?? ADVANCE_PRESETS[0],
    [selectedPresetKey]
  );

  const nav = telemetry?.nav;
  const hydro = telemetry?.hydroWeather;
  const tp = telemetry?.trafficPower;

  const batteryV = Number(tp?.batteryV ?? telemetry?.batteryV ?? DEFAULT_BATTERY_V);
  const batteryPct = Number(tp?.batteryPct ?? telemetry?.batteryPct ?? DEFAULT_BATTERY_PCT);
  const netCurrentA = Number(
    tp?.netCurrentA ?? telemetry?.netCurrentA ?? DEFAULT_NET_CURRENT_A
  );
  const chargeSource = tp?.chargeSource ?? telemetry?.chargeSource ?? DEFAULT_CHARGE_SOURCE;
  const freezerTempC = Number(
    tp?.freezerTempC ?? telemetry?.freezerTempC ?? DEFAULT_FREEZER_TEMP_C
  );
  const tankPct = Number(tp?.tankPct ?? telemetry?.tankPct ?? DEFAULT_TANK_PCT);
  const bilgeDry = tp?.bilgeDry ?? telemetry?.bilgeDry ?? DEFAULT_BILGE_DRY;

  const hdg3 = String(
    Math.round(Number(nav?.hdgDeg ?? telemetry?.hdgDeg ?? DEFAULT_HDG_DEG))
  ).padStart(3, '0');
  const cog3 = String(
    Math.round(Number(nav?.cogDeg ?? telemetry?.cogDeg ?? DEFAULT_COG_DEG))
  ).padStart(3, '0');
  const sogStr = Number(nav?.sogKn ?? telemetry?.sogKn ?? DEFAULT_SOG_KN).toFixed(1);
  const windStr = Number(
    hydro?.windKn ?? telemetry?.windKn ?? DEFAULT_WIND_KN
  ).toFixed(1);
  const depthStr = Number(
    nav?.depthM ?? telemetry?.depthM ?? DEFAULT_DEPTH_M
  ).toFixed(1);
  const netStr = `${netCurrentA >= 0 ? '+' : ''}${netCurrentA.toFixed(1)}A`;

  // Dark Bridge inverts black and white on BOTH View 2 (Basic) and View 1 (Advance)
  const isDarkBridge = advanceTheme === 'dark-bridge';
  const isAdvancePaperWhite = advanceTheme === 'paper-white';

  const paperBg = isDarkBridge ? '#000000' : isAdvancePaperWhite ? '#F8FAFC' : '#FFFFFF';
  const paperInk = isDarkBridge ? '#FFFFFF' : '#000000';
  const paperRule = isDarkBridge ? 'rgba(255,255,255,0.35)' : 'rgba(9,13,13,0.3)';
  const paperSubtext = isDarkBridge ? '#CBD5E1' : '#334155';

  // Helper for inverted badges/highlights inside the e-paper canvas
  const badgeStyle = (highlighted: boolean) => {
    const inverted = isDarkBridge ? !highlighted : highlighted;
    return {
      backgroundColor: inverted ? paperInk : 'transparent',
      color: inverted ? paperBg : paperInk,
    };
  };

  const handleCycleScale = () => {
    setAdvanceScale((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1));
  };

  const handleSelectPreset = (key: AdvanceScenarioKey) => {
    setSelectedPresetKey(key);
    const preset = ADVANCE_PRESETS.find((p) => p.key === key);
    if (preset) {
      recordFramePush(preset.logCode, '17:00:23Z');
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-[#F8FAFC]">Exterior e-paper repeater</h2>
          <span className="rounded-full border border-[#F59E0B]/50 bg-[#0D0E12] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
            792 × 272 · 1-bit high contrast
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={activeLayer === 'view2_basic'}
            className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
              activeLayer === 'view2_basic'
                ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
            onClick={() => setActiveLayer('view2_basic')}
          >
            View 2 · Basic
          </button>
          <button
            type="button"
            aria-pressed={activeLayer === 'view1_advance'}
            className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
              activeLayer === 'view1_advance'
                ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
            onClick={() => setActiveLayer('view1_advance')}
          >
            View 1 · Advance
          </button>

          {activeLayer === 'view2_basic' && (
            <>
              <button
                type="button"
                aria-pressed={advanceTheme === 'dark-bridge'}
                className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
                  advanceTheme === 'dark-bridge'
                    ? 'border-[#38BDF8] bg-[#2563EB] text-white'
                    : 'border-white/15 bg-[#090A0D] text-[#CBD5E1]'
                }`}
                onClick={() =>
                  setAdvanceTheme(advanceTheme === 'dark-bridge' ? 'mono-1bit' : 'dark-bridge')
                }
              >
                Dark Bridge
              </button>
              <button
                type="button"
                aria-pressed={epaperOneBit}
                className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
                  epaperOneBit
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
                onClick={() => setEpaperOneBit(!epaperOneBit)}
              >
                1-Bit {epaperOneBit ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-pressed={epaperMode === 'anchor'}
                className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
                  epaperMode === 'anchor'
                    ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
                onClick={() => setEpaperMode(epaperMode === 'passage' ? 'anchor' : 'passage')}
              >
                {epaperMode === 'passage' ? 'Passage layout' : 'Anchor layout'}
              </button>
              <button
                type="button"
                aria-pressed={starlinkOnDemand}
                className={`${buttonClass} border px-2.5 text-[11px] font-bold ${
                  starlinkOnDemand
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-white/20 bg-[#090A0D] text-[#94A3B8]'
                }`}
                onClick={() => {
                  const next = !starlinkOnDemand;
                  setStarlinkOnDemand(next);
                  onNotify(
                    next
                      ? 'Starlink On-Demand energized (57V step-up rail).'
                      : 'Starlink powered down (0 W stand-by).'
                  );
                }}
              >
                {starlinkOnDemand ? 'Starlink ON' : 'Starlink 0W'}
              </button>
            </>
          )}

          <button
            type="button"
            className={`${buttonClass} flex items-center gap-1.5 border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
            onClick={() => {
              if (activeLayer === 'view1_advance') {
                recordFramePush(`REFRESH:${activePreset.key.toUpperCase()}`);
              }
              onRefresh();
            }}
          >
            <Icon name="refresh" className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* VIEW 2: BASIC COCKPIT REPEATER (DEFAULT) */}
      {activeLayer === 'view2_basic' && (
        <div className={`space-y-2.5 rounded-2xl border p-4 ${cardSurface}`}>
          <ApplianceHealthStrip
            telemetry={telemetry}
            docked={docked}
            starlinkActive={starlinkOnDemand}
            compact
          />

          <div
            style={{
              ...(epaperOneBit ? { filter: 'url(#epaper-1bit)' } : undefined),
              backgroundColor: paperBg,
              color: paperInk,
              borderColor: paperInk,
            }}
            className="overflow-hidden rounded-xl border-2 p-3 sm:p-4"
          >
            <div
              style={{ borderColor: paperInk }}
              className="flex flex-wrap items-center justify-between gap-2 border-b-2 pb-2 text-xs font-extrabold tracking-wider"
            >
              <span>
                {epaperMode === 'passage'
                  ? 'COCKPIT REPEATER · PASSAGE'
                  : 'COCKPIT REPEATER · ANCHOR WATCH'}
              </span>
              <span>
                {chargeSource.toUpperCase()} {netStr} · {batteryV.toFixed(1)}V (
                {Math.round(batteryPct)}%)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-4">
              <div
                style={{ borderColor: paperRule }}
                className="border-r-0 pr-2 sm:border-r"
              >
                <div className="text-[10px] font-extrabold tracking-widest">
                  {epaperMode === 'passage' ? 'COG' : 'ANCHOR BRG'}
                </div>
                <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                  {cog3}°
                </div>
              </div>
              <div
                style={{ borderColor: paperRule }}
                className="border-r-0 pr-2 sm:border-r"
              >
                <div className="text-[10px] font-extrabold tracking-widest">
                  {epaperMode === 'passage' ? 'SOG' : 'DRAG / HDG'}
                </div>
                <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                  {epaperMode === 'passage' ? `${sogStr}kn` : `${hdg3}°`}
                </div>
              </div>
              <div
                style={{ borderColor: paperRule }}
                className="border-r-0 pr-2 sm:border-r"
              >
                <div className="text-[10px] font-extrabold tracking-widest">DEPTH / COLD</div>
                <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                  {depthStr}m
                </div>
                <div style={{ color: paperSubtext }} className="text-[10px] font-bold">
                  65L {freezerTempC.toFixed(0)}°C
                </div>
              </div>
              <div>
                <div className="text-[10px] font-extrabold tracking-widest">WIND / H2O</div>
                <div className="mt-0.5 text-3xl font-black tracking-tight sm:text-4xl">
                  {windStr}k
                </div>
                <div style={{ color: paperSubtext }} className="text-[10px] font-bold">
                  TANK {Math.round(tankPct)}% · BILGE {bilgeDry ? 'DRY' : 'WET'}
                </div>
              </div>
            </div>

            <div
              style={{ borderColor: paperInk }}
              className="flex flex-wrap items-center justify-between gap-2 border-t-2 pt-2 text-[11px] font-extrabold"
            >
              <span>
                {epaperMode === 'passage'
                  ? `HDG ${hdg3}° · CPA 0.6nm · BILGE ${
                      bilgeDry ? 'DRY' : 'ALERT'
                    } · NO_AUTOPILOT_WRITE`
                  : `SECTOR CLEAR · TANK ${Math.round(tankPct)}% · BILGE ${
                      bilgeDry ? 'DRY' : 'ALERT'
                    }`}
              </span>
              <span>UPD {refresh}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#38BDF8]">
            <span>
              {epaperOneBit
                ? 'True 1-bit discrete threshold active · sunlight-readable e-paper'
                : 'High-contrast preview mode active'}
            </span>
            <span className="text-[#F59E0B]">
              Updates on event or every 60s · Backup Aid · Listen-Only
            </span>
          </div>
        </div>
      )}

      {/* VIEW 1: ADVANCE 792x272 4-COLUMN WATCHKEEPING REPEATER */}
      {activeLayer === 'view1_advance' && (
        <div
          className={`space-y-3 rounded-2xl border p-4 font-mono tabular-nums ${cardSurface}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-[10px]">
            <div className="font-extrabold tracking-wider text-[#F8FAFC]">
              792×272 MARINE WATCHKEEPING E-PAPER REPEATER
            </div>
            <div className="text-[#94A3B8]">
              4-column repeater · Single-byte ASCII tags + safe marine/weather glyphs · 1-Bit
              Mono (#000000/#FFFFFF) &amp; 1:1 default
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            {(
              [
                ['mono-1bit', '1-Bit Mono'],
                ['paper-white', 'Paper White'],
                ['dark-bridge', 'Dark Bridge'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAdvanceTheme(mode)}
                className={`rounded border px-2.5 py-1 ${
                  advanceTheme === mode
                    ? 'border-[#38BDF8] bg-[#2563EB] text-white'
                    : 'border-white/15 bg-[#090A0D] text-[#CBD5E1]'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={handleCycleScale}
              className="rounded border border-white/15 bg-[#090A0D] px-2.5 py-1 text-[#CBD5E1]"
            >
              Scale: {advanceScale}:1 (792x272)
            </button>

            <button
              type="button"
              onClick={() => {
                recordFramePush(`PUSH:${activePreset.key.toUpperCase()}`);
                onNotify(`Pushed 792x272 e-paper frame (${activePreset.buttonLabel}).`);
              }}
              className="rounded border border-white/15 bg-[#090A0D] px-2.5 py-1 text-[#CBD5E1]"
            >
              Push Frame Now
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            {ADVANCE_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => handleSelectPreset(preset.key)}
                className={`rounded border px-2.5 py-1 ${
                  selectedPresetKey === preset.key
                    ? 'border-[#38BDF8] bg-[#2563EB] text-white'
                    : 'border-white/15 bg-[#090A0D] text-[#CBD5E1]'
                }`}
              >
                {preset.buttonLabel}
              </button>
            ))}
          </div>

          <div className="text-[9px] font-bold tracking-wider text-[#94A3B8]">
            CADENCE: EVENT + 15s WATCH &nbsp; FRAMES: {pushedFrames}
          </div>

          {/* 792x272 E-Paper Canvas */}
          <div className="overflow-x-auto">
            <div
              style={{
                width: `${Math.round(792 * advanceScale)}px`,
                height: `${Math.round(272 * advanceScale)}px`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '792px',
                  height: '272px',
                  transform: advanceScale === 1 ? 'none' : `scale(${advanceScale})`,
                  transformOrigin: 'top left',
                  backgroundColor: paperBg,
                  color: paperInk,
                  border: `2px solid ${paperInk}`,
                  padding: '3px',
                  boxSizing: 'border-box',
                  display: 'grid',
                  gridTemplateRows: '22px 240px',
                  gap: '3px',
                  overflow: 'hidden',
                }}
              >
                {/* Header Row */}
                <div
                  style={{
                    height: '22px',
                    border: `1.5px solid ${paperInk}`,
                    padding: '0 6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '9px',
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>◎ {activePreset.modeMotion}</span>
                    <span>|</span>
                    <span>⛨ {activePreset.watchkeeper}</span>
                    <span>|</span>
                    <span
                      style={{
                        border: `1px solid ${paperInk}`,
                        padding: '0 4px',
                        ...badgeStyle(activePreset.priority === 'HIGH-URGENCY'),
                      }}
                    >
                      {activePreset.priority === 'HIGH-URGENCY' ? '▲ ' : ''}
                      PRI:{activePreset.priority}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>
                      {activePreset.utc}·AGE:
                      {activePreset.ageSec !== null ? `${activePreset.ageSec}s` : '---'}
                    </span>
                    <span
                      style={{
                        border: `1px solid ${paperInk}`,
                        padding: '0 4px',
                        ...badgeStyle(!activePreset.watchdogLive),
                      }}
                    >
                      {activePreset.watchdogLive ? 'WDG:LIVE' : '▲ WDG:STALE'}
                    </span>
                  </div>
                </div>

                {/* 4-Column Body */}
                <div
                  style={{
                    width: '782px',
                    height: '240px',
                    display: 'grid',
                    gridTemplateColumns: '156px 314px 156px 156px',
                    gap: '2px',
                    overflow: 'hidden',
                  }}
                >
                  {/* Column 1: NAV · SHOAL */}
                  <div
                    style={{
                      border: `1.5px solid ${paperInk}`,
                      padding: '3px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      fontSize: '8.5px',
                      fontWeight: 800,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderBottom: `1px solid ${paperInk}`,
                        paddingBottom: '2px',
                      }}
                    >
                      <span>◎ NAV·SHOAL</span>
                      <span
                        style={{
                          border: `1px solid ${paperInk}`,
                          padding: '0 3px',
                          ...badgeStyle(activePreset.tideStatusText !== 'Verified'),
                        }}
                      >
                        {activePreset.tideBadge}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>SOG/COG</span>
                      <span>
                        {activePreset.sogKn !== null
                          ? `${activePreset.sogKn.toFixed(1)}kn`
                          : '---kn'}
                        /{fmtDeg3(activePreset.cogDeg)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>HDG/STW</span>
                      <span>
                        {fmtDeg3(activePreset.hdgDeg)}·
                        {activePreset.stwKn !== null
                          ? `${activePreset.stwKn.toFixed(1)}kn`
                          : '---kn'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>SET/DRF</span>
                      <span>
                        {fmtDeg3(activePreset.setDeg)}·
                        {activePreset.driftKn !== null
                          ? `${activePreset.driftKn.toFixed(1)}kn`
                          : '---kn'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>LWY/UKC</span>
                      <span>
                        {activePreset.leewayDeg !== null
                          ? `${activePreset.leewayDeg}°`
                          : '---°'}
                        ·
                        {activePreset.ukcM !== null
                          ? fmtSigned(activePreset.ukcM, 1, 'm')
                          : '---m'}
                      </span>
                    </div>

                    <div
                      style={{
                        border: `1.5px solid ${paperInk}`,
                        padding: '1px 3px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        ...badgeStyle(activePreset.shoalBadge === 'SHL:WARN'),
                      }}
                    >
                      <span>{activePreset.shoalBadge}</span>
                      <span>
                        {activePreset.tideStatusText === 'Verified' ? 'VERIF' : 'STALE?'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>WP</span>
                      <span>
                        {activePreset.waypointCode ?? '---'}·
                        {activePreset.waypointNm !== null
                          ? `${activePreset.waypointNm.toFixed(1)}nm`
                          : '---nm'}
                        ·{activePreset.waypointTtw ?? '---'}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${paperInk}`,
                        paddingTop: '2px',
                        fontSize: '8px',
                      }}
                    >
                      <span>ETA/FIX</span>
                      <span>
                        ETA {activePreset.etaUtc ?? '---'} ·{' '}
                        {activePreset.gnssHealth.startsWith('OK') ? 'WGS84:OK' : 'WGS84:?'}
                      </span>
                    </div>
                  </div>

                  {/* Column 2: CPA · TRAFFIC */}
                  <div
                    style={{
                      border: `1.5px solid ${paperInk}`,
                      padding: '3px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      fontSize: '8.5px',
                      fontWeight: 800,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderBottom: `1px solid ${paperInk}`,
                        paddingBottom: '2px',
                      }}
                    >
                      <span>◎ CPA·TRAFFIC</span>
                      <span
                        style={{
                          border: `1px solid ${paperInk}`,
                          padding: '0 3px',
                          ...badgeStyle(activePreset.aisStale),
                        }}
                      >
                        {activePreset.aisHeader}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 124px',
                        gap: '6px',
                        alignItems: 'center',
                        height: '172px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          height: '100%',
                        }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          CPA{' '}
                          {activePreset.cpaNm !== null
                            ? `${activePreset.cpaNm.toFixed(2)}nm`
                            : '---nm'}
                          {activePreset.aisStale && activePreset.cpaNm !== null ? '?' : ''}
                        </div>
                        <div style={{ fontSize: '10px' }}>
                          TCPA{' '}
                          {activePreset.tcpaMin !== null
                            ? `${activePreset.tcpaMin.toFixed(1)}m`
                            : '---m'}
                          {activePreset.aisStale && activePreset.tcpaMin !== null ? '?' : ''}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>&lt;1NM</span>
                          <span>{activePreset.targetCountBadge}</span>
                        </div>
                        <div
                          style={{
                            border: `1px solid ${paperInk}`,
                            padding: '1px 4px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            ...badgeStyle(activePreset.closingAlert),
                          }}
                        >
                          <span>
                            {activePreset.closingAlert ? '▲ ' : ''}
                            {activePreset.closingBadge}
                          </span>
                          <span>{activePreset.aisWindowText}</span>
                        </div>
                      </div>

                      <svg
                        viewBox="0 0 124 124"
                        width="124"
                        height="124"
                        aria-label="5.0 nm AIS polar scope"
                        style={{ display: 'block', margin: '0 auto' }}
                      >
                        <circle
                          cx="62"
                          cy="62"
                          r="56"
                          fill={paperBg}
                          stroke={paperInk}
                          strokeWidth="1.8"
                        />
                        <circle
                          cx="62"
                          cy="62"
                          r="34"
                          fill="none"
                          stroke={paperInk}
                          strokeWidth="1"
                        />
                        <circle
                          cx="62"
                          cy="62"
                          r="12"
                          fill="none"
                          stroke={paperInk}
                          strokeWidth="1"
                        />
                        <line
                          x1="62"
                          y1="6"
                          x2="62"
                          y2="118"
                          stroke={paperInk}
                          strokeWidth="0.9"
                        />
                        <line
                          x1="6"
                          y1="62"
                          x2="118"
                          y2="62"
                          stroke={paperInk}
                          strokeWidth="0.9"
                        />
                        <polygon points="62,7 57,16 67,16" fill={paperInk} />
                        {activePreset.blips.map((b) => {
                          const rad = ((b.bearingDeg - 90) * Math.PI) / 180;
                          const norm = Math.min(1, Math.max(0.12, b.rangeNm / 5));
                          const x = 62 + Math.cos(rad) * norm * 52;
                          const y = 62 + Math.sin(rad) * norm * 52;
                          return b.closing ? (
                            <polygon
                              key={b.id}
                              points={`${x},${y - 5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}
                              fill={paperInk}
                            />
                          ) : (
                            <rect
                              key={b.id}
                              x={x - 3.5}
                              y={y - 3.5}
                              width="7"
                              height="7"
                              fill={paperInk}
                            />
                          );
                        })}
                      </svg>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${paperInk}`,
                        paddingTop: '2px',
                        fontSize: '8px',
                      }}
                    >
                      <span>AIS AGE &nbsp; {activePreset.aisAgeText}</span>
                      <span
                        style={{
                          padding: '0 3px',
                          ...badgeStyle(activePreset.aisStale || activePreset.closingAlert),
                        }}
                      >
                        {activePreset.aisFooter}
                      </span>
                    </div>
                  </div>

                  {/* Column 3: WX · SQUALL */}
                  <div
                    style={{
                      border: `1.5px solid ${paperInk}`,
                      padding: '3px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      fontSize: '8.5px',
                      fontWeight: 800,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderBottom: `1px solid ${paperInk}`,
                        paddingBottom: '2px',
                      }}
                    >
                      <span>≈ WX·SQUALL</span>
                      <span style={{ border: `1px solid ${paperInk}`, padding: '0 3px' }}>
                        {activePreset.modelBadge}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>WND/GST</span>
                      <span>
                        {activePreset.windKt !== null && activePreset.gustKt !== null
                          ? `${activePreset.windKt}G${activePreset.gustKt}kt (${fmtSigned(
                              activePreset.spreadKt,
                              0,
                              'k'
                            )})`
                          : '---G---kt'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>dP/3H</span>
                      <span>
                        {activePreset.baroHpa !== null
                          ? `${activePreset.baroHpa.toFixed(1)}hPa ${fmtSigned(
                              activePreset.baroDelta3h,
                              1,
                              '/3h'
                            )}`
                          : '----.-hPa ---/3h'}
                      </span>
                    </div>

                    <div
                      style={{
                        border: `1.5px solid ${paperInk}`,
                        padding: '1px 3px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        ...badgeStyle(activePreset.squallAlert),
                      }}
                    >
                      <span>
                        {activePreset.squallAlert ? '▲ ' : ''}
                        {activePreset.squallBadge}
                      </span>
                      <span>{fmtDeg3(activePreset.windDirDeg)}</span>
                    </div>

                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}
                    >
                      <span>MOD</span>
                      <span>{activePreset.modelSummary}</span>
                    </div>

                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}
                    >
                      <span>MSI</span>
                      <span>{activePreset.msiTime}</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${paperInk}`,
                        paddingTop: '2px',
                        fontSize: '8px',
                      }}
                    >
                      <span>MSG</span>
                      <span>{activePreset.msiText}</span>
                    </div>
                  </div>

                  {/* Column 4: PWR · COLD · PUMP */}
                  <div
                    style={{
                      border: `1.5px solid ${paperInk}`,
                      padding: '3px 4px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      fontSize: '8.5px',
                      fontWeight: 800,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderBottom: `1px solid ${paperInk}`,
                        paddingBottom: '2px',
                      }}
                    >
                      <span>⚡ PWR·COLD·PUMP</span>
                      <span
                        style={{
                          border: `1px solid ${paperInk}`,
                          padding: '0 3px',
                          ...badgeStyle(true),
                        }}
                      >
                        SOC {activePreset.socPct !== null ? `${activePreset.socPct}%` : '---%'}
                      </span>
                    </div>

                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}
                    >
                      <span>WH/SOL</span>
                      <span>
                        {activePreset.usableWh !== null
                          ? `${activePreset.usableWh}/${activePreset.bankCapWh}Wh`
                          : `---/${activePreset.bankCapWh}Wh`}{' '}
                        · {activePreset.solarW !== null ? `${activePreset.solarW}W` : '---W'}
                      </span>
                    </div>

                    <div
                      style={{
                        border: `1.5px solid ${paperInk}`,
                        padding: '1px 3px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        ...badgeStyle(activePreset.powerAlert),
                      }}
                    >
                      <span>
                        {activePreset.powerAlert ? '▲ ' : ''}
                        {activePreset.runwayLabel}
                      </span>
                      <span>{activePreset.netWhDayLabel}</span>
                    </div>

                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}
                    >
                      <span>FRZ</span>
                      <span>{activePreset.freezerBadge}</span>
                    </div>

                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}
                    >
                      <span>RO_INH</span>
                      <span>{activePreset.roInhibitBadge}</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${paperInk}`,
                        paddingTop: '2px',
                        fontSize: '8px',
                      }}
                    >
                      <span>BLG/RO</span>
                      <span>{activePreset.pumpBadge}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Calculated Telemetry & Push Log */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div
              className={`rounded-lg border p-3 ${
                isDarkBridge
                  ? 'border-white/10 bg-[#09101B]'
                  : 'border-white/10 bg-[#090A0D]/70'
              }`}
            >
              <div className="mb-2 text-[9px] font-extrabold tracking-wider text-[#94A3B8]">
                CALCULATED WATCHKEEPING TELEMETRY
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[9.5px]">
                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">
                    UKC = depthM - (draftM + bufferM)
                  </div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    {activePreset.ukcM !== null
                      ? `${activePreset.ukcM.toFixed(1)} m (${activePreset.tideStatusText})`
                      : `--- m (${activePreset.tideStatusText})`}
                  </div>
                </div>

                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">SET / DRIFT / LEEWAY</div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    {fmtDeg3(activePreset.setDeg)} /{' '}
                    {activePreset.driftKn !== null
                      ? `${activePreset.driftKn.toFixed(1)}kn`
                      : '--.-kn'}{' '}
                    /{' '}
                    {activePreset.leewayDeg !== null
                      ? `${activePreset.leewayDeg}°`
                      : '--°'}
                  </div>
                </div>

                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">GNSS+WGS84 / NAV HEALTH</div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    {activePreset.gnssHealth} · {activePreset.navHealth}
                  </div>
                </div>

                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">WIND SPREAD &amp; 3H BARO ΔP</div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    {activePreset.spreadKt !== null
                      ? fmtSigned(activePreset.spreadKt, 0, ' kt')
                      : '--- kt'}{' '}
                    ·{' '}
                    {activePreset.baroDelta3h !== null
                      ? fmtSigned(activePreset.baroDelta3h, 1, '/3h')
                      : '---/3h'}
                  </div>
                </div>

                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">
                    FOGSTAR 12V 280Ah (2,867Wh @80% DoD)
                  </div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    {activePreset.usableWh !== null
                      ? `${activePreset.usableWh} Wh`
                      : '--- Wh'}{' '}
                    · {activePreset.runwayLabel}
                  </div>
                </div>

                <div>
                  <div className="text-[8.5px] text-[#94A3B8]">
                    FREEZER_INHIBIT_DURING_RO &amp; PUMPS
                  </div>
                  <div className="mt-0.5 font-extrabold text-[#F8FAFC]">
                    INHIBIT:{activePreset.roInhibitActive ? 'TRUE' : 'FALSE'} ·{' '}
                    {activePreset.pumpBadge}
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                isDarkBridge
                  ? 'border-white/10 bg-[#09101B]'
                  : 'border-white/10 bg-[#090A0D]/70'
              }`}
            >
              <div className="mb-2 text-[9px] font-extrabold tracking-wider text-[#94A3B8]">
                E-PAPER FRAME PUSH LOG (EVENT + 15S WATCH CADENCE)
              </div>
              <div className="max-h-36 space-y-1.5 overflow-y-auto text-[9.5px]">
                {pushHistory.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-[#94A3B8]">{row.utc}</span>
                    <span className="font-bold text-[#38BDF8]">{row.code}</span>
                    <span className="text-[#64748B]">{row.digest}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
