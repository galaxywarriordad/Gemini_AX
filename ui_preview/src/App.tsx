import React, { useMemo, useState } from 'react';
import AisRadarPanel, { type AisTarget } from './AisRadarPanel';
import RouteAndTideView from './RouteAndTideView';
import WeatherRouteTideSummary from './WeatherRouteTideSummary';
import type {
  RoutePlanState,
  SailingPerfState,
  TidalStreamState,
} from './types/marineNav';

type ScreenMode = 'overview' | 'monitor1' | 'monitor2';
type Monitor02Tab =
  | 'ais'
  | 'route-tide'
  | 'weather'
  | 'charts'
  | 'instruments'
  | 'profile'
  | 'media';
type WeatherSubTab = 'brief' | 'satellite';
type SatScanKey = 'rgb_0730' | 'ir_0745' | 'base_0730';

interface SatScanEntry {
  key: SatScanKey;
  label: string;
  src: string;
  caption: string;
  utcStamp: string;
}

const SAT_SCANS: Record<SatScanKey, SatScanEntry> = {
  rgb_0730: {
    key: 'rgb_0730',
    label: '07:30 RGB',
    src: '/sat/wmsMap_2026-12-03T0730_rgb.png',
    caption: 'EUMETView 07:30 UTC composite — UK, English Channel & approaches',
    utcStamp: '2026-12-03 07:30 UTC',
  },
  ir_0745: {
    key: 'ir_0745',
    label: '07:45 IR/Mono',
    src: '/sat/wmsMap_2026-12-03T0745_ir.png',
    caption: 'EUMETView 07:45 UTC cloud/IR scan — UK & Channel cloud structure',
    utcStamp: '2026-12-03 07:45 UTC',
  },
  base_0730: {
    key: 'base_0730',
    label: '07:30 Relief',
    src: '/sat/wmsMap_2026-12-03T0730_base.png',
    caption: 'EUMETView 07:30 UTC coastline & relief reference — UK & Channel',
    utcStamp: '2026-12-03 07:30 UTC',
  },
};

const INITIAL_AIS_TARGETS: AisTarget[] = [
  { id: '1', name: 'SOLENT SPIRIT', rangeNm: 1.2, bearingDeg: 115, cpaNm: 0.6, sogKn: 5.1, vesselType: 'Sailing' },
  { id: '2', name: 'WIGHT SKY', rangeNm: 2.4, bearingDeg: 130, cpaNm: 0.8, sogKn: 12.6, vesselType: 'Vessel' },
  { id: '3', name: 'SEAFARER', rangeNm: 3.1, bearingDeg: 195, cpaNm: 1.4, sogKn: 6.2, vesselType: 'Sailing' },
  { id: '4', name: 'NORDIC BREEZE', rangeNm: 4.8, bearingDeg: 285, cpaNm: 2.1, sogKn: 10.4, vesselType: 'Cargo' },
  { id: '5', name: 'NEEDLES STAR', rangeNm: 6.2, bearingDeg: 242, cpaNm: 1.7, sogKn: 8.8, vesselType: 'Pilot' },
  { id: '6', name: 'COWES TRADER', rangeNm: 8.5, bearingDeg: 84, cpaNm: 3.3, sogKn: 14.2, vesselType: 'Cargo' },
];

const INITIAL_TIDE: TidalStreamState = {
  origin: 'sim',
  stationOrGate: 'Central Solent / Hurst Narrows',
  rateKn: 2.3,
  setDeg: 255,
  phase: 'EBB',
  nextTurnLabel: 'Slack in 01h 18m',
  windOverTide: 'NEUTRAL',
  updatedAt: '08:56 UTC',
};

const INITIAL_SAILING: SailingPerfState = {
  origin: 'sim',
  vmgKn: 4.6,
  targetVmgKn: 5.2,
  twsKn: 15.0,
  twaDeg: -42,
  nextTackSide: 'PORT',
  distToLaylineNm: 0.85,
  windShiftTrend: 'VEERING',
  windShiftDeltaDeg: 18,
  updatedAt: '08:56 UTC',
};

const INITIAL_ROUTE: RoutePlanState = {
  origin: 'sim',
  routeName: 'Solent → Hurst Passage',
  activeLegIndex: 0,
  xteNm: 0.04,
  vmgToWpKn: 4.8,
  legs: [
    { id: 'leg-1', name: 'HURST N', lat: 50.708, lon: -1.552, bearingDeg: 250, distanceNm: 4.3, etaText: '09:45', status: 'ACTIVE' },
    { id: 'leg-2', name: 'NEEDLES FAIRWAY', lat: 50.642, lon: -1.615, bearingDeg: 212, distanceNm: 5.1, etaText: '10:45', status: 'NEXT' },
    { id: 'leg-3', name: 'SWANAGE BAY', lat: 50.608, lon: -1.948, bearingDeg: 262, distanceNm: 13.8, etaText: '13:15', status: 'PLANNED' },
  ],
};

export const App: React.FC = () => {
  const [screenMode, setScreenMode] = useState<ScreenMode>('overview');
  const [m02Tab, setM02Tab] = useState<Monitor02Tab>('ais');
  const [weatherSubTab, setWeatherSubTab] = useState<WeatherSubTab>('brief');
  const [satKey, setSatKey] = useState<SatScanKey>('rgb_0730');
  const [satLoadFailed, setSatLoadFailed] = useState<boolean>(false);
  const [selectedAisId, setSelectedAisId] = useState<string | null>('1');
  const [routeState, setRouteState] = useState<RoutePlanState>(INITIAL_ROUTE);
  const [tideState] = useState<TidalStreamState>(INITIAL_TIDE);
  const [sailingState] = useState<SailingPerfState>(INITIAL_SAILING);
  const [nightMode, setNightMode] = useState<boolean>(false);

  const activeLeg = useMemo(
    () => routeState.legs[routeState.activeLegIndex] ?? routeState.legs[0],
    [routeState]
  );

  const activeSat = SAT_SCANS[satKey];

  const handleSelectLeg = (idx: number) => {
    setRouteState((prev) => ({
      ...prev,
      activeLegIndex: idx,
      legs: prev.legs.map((leg, i) => ({
        ...leg,
        status: i < idx ? 'COMPLETED' : i === idx ? 'ACTIVE' : i === idx + 1 ? 'NEXT' : 'PLANNED',
      })),
    }));
  };

  const handleAdvanceLeg = () => {
    setRouteState((prev) => {
      if (prev.legs.length === 0) return prev;
      const nextIdx = (prev.activeLegIndex + 1) % prev.legs.length;
      return {
        ...prev,
        activeLegIndex: nextIdx,
        legs: prev.legs.map((leg, i) => ({
          ...leg,
          status: i < nextIdx ? 'COMPLETED' : i === nextIdx ? 'ACTIVE' : i === nextIdx + 1 ? 'NEXT' : 'PLANNED',
        })),
      };
    });
  };

  const renderMonitor1Surface = (fullScreen: boolean) => (
    <div
      className={`flex flex-col justify-between bg-[#070b12] ${
        fullScreen
          ? 'h-screen w-screen overflow-hidden p-2'
          : 'min-h-[420px] rounded-xl border border-slate-800/90 p-2.5'
      } ${nightMode ? 'brightness-80 contrast-110' : ''}`}
    >
      {/* Slim Monitor 01 Header */}
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 text-[11px]">
        <div className="flex min-w-0 items-center gap-2 truncate">
          <span className="font-semibold text-white">Monitor 01</span>
          <span className="truncate font-medium text-sky-400">
            OpenCPN / OpenSeaMap · Solent
          </span>
          <span className="hidden rounded bg-slate-900 px-1.5 py-0.5 text-[10px] tabular-nums text-emerald-300 sm:inline">
            NORTH-UP · SAFE 2.8M · Draft 2.0m+0.8m
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setNightMode((n) => !n)}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:border-sky-500/50"
          >
            {nightMode ? 'Day' : 'Night'}
          </button>
          {fullScreen ? (
            <>
              <button
                type="button"
                onClick={() => setScreenMode('monitor2')}
                className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                Monitor 2 →
              </button>
              <button
                type="button"
                onClick={() => setScreenMode('overview')}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:text-white"
              >
                Overview
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setScreenMode('monitor1')}
                className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                Full Screen ⤢
              </button>
              <button
                type="button"
                onClick={() => setScreenMode('monitor2')}
                className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                Monitor 2 →
              </button>
            </>
          )}
        </div>
      </div>

      {/* Primary Chart / Map Viewport */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-lg border border-slate-800/90 bg-[#0b1320] p-3">
        <div className="flex flex-1 flex-col items-center justify-center rounded border border-dashed border-slate-700/70 bg-slate-900/35 px-4 text-center">
          <div className="text-xs font-semibold tracking-wide text-sky-200">
            Solent Chart Viewport · Zoom:12 · N50°44.592&apos; W1°15.521&apos;
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-slate-400">
            Leg: <strong className="text-white">{activeLeg?.name ?? 'HURST N'}</strong> ·{' '}
            {activeLeg?.distanceNm?.toFixed(1) ?? '4.3'} nm @ {activeLeg?.bearingDeg ?? 250}°T · XTE{' '}
            {routeState.xteNm >= 0 ? `+${routeState.xteNm.toFixed(2)}` : routeState.xteNm.toFixed(2)} nm
          </div>
        </div>

        {/* Core Nav Readout Strip */}
        <div className="mt-2 grid shrink-0 grid-cols-3 gap-2 rounded bg-slate-950/90 px-2.5 py-1.5 text-xs tabular-nums">
          <div className="truncate">
            <span className="text-[10px] uppercase text-slate-400">SOG </span>
            <strong className="text-white">5.0 kn</strong>{' '}
            <span className="text-[10px] text-emerald-400">sim</span>
          </div>
          <div className="truncate">
            <span className="text-[10px] uppercase text-slate-400">COG </span>
            <strong className="text-white">248°</strong>{' '}
            <span className="text-[10px] text-emerald-400">sim</span>
          </div>
          <div className="truncate">
            <span className="text-[10px] uppercase text-slate-400">WP </span>
            <strong className="text-sky-300">{activeLeg?.name ?? 'HURST N'}</strong>{' '}
            <span className="text-[10px] text-sky-400">
              {activeLeg?.distanceNm?.toFixed(1) ?? '4.3'} nm
            </span>
          </div>
        </div>
      </div>

      {/* Single-line status strip */}
      <div className="mt-1 flex h-4 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap px-0.5 text-[10px] leading-none text-emerald-400/90">
        <span className="truncate">
          UDP NMEA · SIM TICK · NORMAL PASSAGE · oeSENC pending
        </span>
        <span className="shrink-0 text-slate-500">1920×1280 · 15:10</span>
      </div>
    </div>
  );

  const renderMonitor2Surface = (fullScreen: boolean) => (
    <div
      className={`flex flex-col bg-[#070b12] ${
        fullScreen
          ? 'min-h-screen w-screen p-2.5'
          : 'min-h-[420px] rounded-xl border border-slate-800/90 p-2.5'
      }`}
    >
      {/* Slim Monitor 02 Header */}
      <div className="mb-1.5 flex shrink-0 flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex min-w-0 items-center gap-2 truncate">
          <span className="font-semibold text-white">Monitor 02</span>
          <span className="truncate text-sky-400">Single-focus workspace (15:10)</span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            ● Online
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {fullScreen ? (
            <>
              <button
                type="button"
                onClick={() => setScreenMode('monitor1')}
                className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                ← Monitor 1
              </button>
              <button
                type="button"
                onClick={() => setScreenMode('overview')}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:text-white"
              >
                Overview
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setScreenMode('monitor2')}
              className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              Full Screen ⤢
            </button>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="mb-2 flex shrink-0 flex-wrap gap-1 border-b border-slate-800 pb-1.5 text-[11px]">
        {(
          [
            ['ais', 'AIS traffic'],
            ['route-tide', 'Route & Tide'],
            ['weather', '2B · Weather / MSI'],
            ['charts', 'Charts (Swipe)'],
            ['instruments', '2A · Instruments'],
            ['profile', 'OpenCPN Profile'],
            ['media', 'Media'],
          ] as const
        ).map(([id, label]) => {
          const active = m02Tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setM02Tab(id)}
              className={`rounded px-2.5 py-1 font-medium transition ${
                active
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/60'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Active Monitor 02 Body */}
      <div className="flex-1">
        {m02Tab === 'ais' && (
          <AisRadarPanel
            targets={INITIAL_AIS_TARGETS}
            cpaAlertNm={1.0}
            selectedId={selectedAisId}
            onSelectTarget={setSelectedAisId}
            bottomStatusText="UDP NMEA · SIM TICK · NORMAL PASSAGE · Swipe L/R views · Games/desktop locked"
            onExpandBottom={() => setM02Tab('route-tide')}
          />
        )}

        {m02Tab === 'route-tide' && (
          <RouteAndTideView
            tide={tideState}
            sailing={sailingState}
            route={routeState}
            onSelectLeg={handleSelectLeg}
            onAdvanceLeg={handleAdvanceLeg}
          />
        )}

        {m02Tab === 'weather' && (
          <div className="space-y-2">
            <WeatherRouteTideSummary
              tide={tideState}
              sailing={sailingState}
              route={routeState}
              onOpenRouteAndTide={() => setM02Tab('route-tide')}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setWeatherSubTab('brief')}
                  className={`rounded px-2.5 py-1 font-semibold ${
                    weatherSubTab === 'brief'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  1/2 · Forecast &amp; Brief
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatLoadFailed(false);
                    setWeatherSubTab('satellite');
                  }}
                  className={`rounded px-2.5 py-1 font-semibold ${
                    weatherSubTab === 'satellite'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  2/2 · Satellite Forecast (Swipe)
                </button>
              </div>
              <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] tabular-nums text-slate-300">
                1016 hPa · STEADY
              </span>
            </div>

            {weatherSubTab === 'brief' ? (
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs">
                <div className="font-semibold text-sky-300">
                  Met Office BPF EDR · Solent (50.74°N, -1.38°W)
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Wight: SW 4–5 (occ 6), becoming cyclonic 2–4. Rain then drizzle; vis good, occ poor.
                  Portland / Plymouth: Cyclonic becoming SE 3–5 (occ 6 Portland). Rain/drizzle; vis mod/good.
                </p>
                <div className="grid grid-cols-5 gap-1.5 pt-1 text-[10px] tabular-nums">
                  {[
                    ['+3h', '15 kn', 'SW 220°', '1016'],
                    ['+6h', '17.5 kn', 'WSW 240°', '1013'],
                    ['+12h', '19.5 kn', 'W 270°', '1010'],
                    ['+24h', '13 kn', 'NW 315°', '1016'],
                    ['+48h', '10 kn', 'NE 040°', '1022'],
                  ].map(([h, w, d, p]) => (
                    <div key={h} className="rounded border border-slate-800 bg-slate-950 p-1.5">
                      <div className="font-semibold text-sky-300">{h}</div>
                      <div className="font-bold text-white">{w}</div>
                      <div className="text-slate-400">{d}</div>
                      <div className="text-slate-500">{p} hPa</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(Object.keys(SAT_SCANS) as SatScanKey[]).map((k) => {
                      const entry = SAT_SCANS[k];
                      const active = satKey === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            setSatLoadFailed(false);
                            setSatKey(k);
                          }}
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            active
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-950 text-slate-300 hover:text-white'
                          }`}
                        >
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[10px] tabular-nums text-slate-400">
                    {activeSat.utcStamp}
                  </span>
                </div>

                <div className="overflow-hidden rounded border border-slate-800 bg-black">
                  {satLoadFailed ? (
                    <div className="flex h-56 w-full items-center justify-center px-4 text-center text-[11px] text-slate-400">
                      Image missing at <code className="mx-1 text-sky-300">{activeSat.src}</code>.
                      Upload it to <code className="ml-1 text-sky-300">ui_preview/public/sat/</code>.
                    </div>
                  ) : (
                    <img
                      src={activeSat.src}
                      alt={activeSat.caption}
                      className="h-56 w-full object-contain"
                      onError={() => setSatLoadFailed(true)}
                    />
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">{activeSat.caption}</span>
                  <span className="ml-2 shrink-0 tabular-nums">UK / English Channel</span>
                </div>
              </div>
            )}
          </div>
        )}

        {m02Tab !== 'ais' && m02Tab !== 'route-tide' && m02Tab !== 'weather' && (
          <div className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-300">
            <div className="font-semibold uppercase text-sky-300">{m02Tab}</div>
            <p className="mt-1 text-[11px] text-slate-400">
              Active workspace tab on Monitor 02. Switch to <strong>AIS traffic</strong>,{' '}
              <strong>Route &amp; Tide</strong>, or <strong>2B · Weather / MSI</strong> for marine telemetry.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  // Dedicated full-screen Monitor 1 mode (nothing else around it)
  if (screenMode === 'monitor1') {
    return renderMonitor1Surface(true);
  }

  // Dedicated full-screen Monitor 2 mode
  if (screenMode === 'monitor2') {
    return renderMonitor2Surface(true);
  }

  // Overview mode without top KPI strip
  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100">
      {/* Compact Header & Screen Switcher */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/95 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-xs font-bold tracking-wide text-sky-300">
            piccolo-ax · MARINE-LITE
          </span>
          <span className="text-xs text-slate-400">Overview</span>
          <div className="ml-1 flex items-center gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => setScreenMode('overview')}
              className="rounded bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-200 ring-1 ring-sky-400/60"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setScreenMode('monitor1')}
              className="rounded bg-slate-900 px-2 py-0.5 font-medium text-slate-300 hover:text-white"
            >
              Monitor 1 (Full)
            </button>
            <button
              type="button"
              onClick={() => setScreenMode('monitor2')}
              className="rounded bg-slate-900 px-2 py-0.5 font-medium text-slate-300 hover:text-white"
            >
              Monitor 2
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
            ● DEMO SYSTEM
          </span>
          <span className="tabular-nums text-slate-300">08:56 UTC</span>
          <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
            AX
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1680px] space-y-2.5 p-2.5">
        {/* Scenario & Watchkeeper Bar */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-[11px] text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sky-300">A clear view. A quieter passage.</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">Two 1920×1280 (15:10) cabin monitors · One 792×272 exterior repeater</span>
          </div>
          <div className="text-[10px] text-emerald-300">
            Watchkeeper independent · Cubie A5E · One-way data
          </div>
        </section>

        {/* Dual Cabin Monitors */}
        <section className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
          {renderMonitor1Surface(false)}
          {renderMonitor2Surface(false)}
        </section>
      </main>
    </div>
  );
};

export default App;
