import { useEffect, useState, type PointerEvent } from 'react';
import {
  ApplianceHealthStrip,
  ExteriorEpaperSection,
} from '@/components/App_epaper';
import {
  AttitudeGnssSummaryCard,
  computeSetDriftLeeway,
  DepthGaugeCard,
  evaluateShoalCoupling,
  SailSteerRoseCard,
  SpeedGaugeCard,
} from '@/components/HelmGauges';
import { Icon, type IconName } from '@/components/Icons';
import { KindleWorkspaceView } from '@/components/KindleWorkspaceView';
import { Chart } from '@/components/Monitor1Chart';
import {
  CpaPlot,
  FlacNowPlayingPanel,
  SwipeChartDeck,
  WatchMainView,
} from '@/components/Monitor2Views';
import { OpenCpnProfileView } from '@/components/OpenCpnProfileView';
import { PumpsAndWaterView } from '@/components/PumpsAndWaterView';
import { UkmoMarineSubscreen } from '@/components/UkmoMarineSubscreen';
import { VesselSubsystemsPanel } from '@/components/VesselSubsystemsPanel';
import { WeatherForecastPanel } from '@/components/WeatherForecastPanel';
import {
  formatKindleUkmoText,
  loadUkmoManifest,
  type UkmoManifest,
} from '@/lib/metOfficeMarine';
import {
  button,
  rails,
  scenarioPresets,
  targets,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

function formatTideStatusLabel(status?: string): string {
  if (!status || status === 'UnverifiedMissingData') {
    return 'UNVERIFIED';
  }
  return status.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase();
}

function App() {
  const [nav, setNav] = useState('Overview');
  const [secondary, setSecondary] = useState('Main');
  const [chartIndex, setChartIndex] = useState(0);
  const [monitor2DragStartX, setMonitor2DragStartX] = useState<number | null>(null);
  const [docked, setDocked] = useState(false);
  const [theme, setTheme] = useState<'Day' | 'Night Dim' | 'Alert Wake'>('Night Dim');
  const [staleFeed, setStaleFeed] = useState(false);
  const [liveTick, setLiveTick] = useState(true);
  const [activeScenario, setActiveScenario] = useState<string>('Normal Passage');
  const [telemetry, setTelemetry] = useState<TelemetryState>(scenarioPresets['Normal Passage']);
  const [alert, setAlert] = useState('Normal');
  const [brightness, setBrightness] = useState(75);
  const [notice, setNotice] = useState('');
  const [playing, setPlaying] = useState(true);
  const [refresh, setRefresh] = useState('14:32:08');
  const [ukmoManifest, setUkmoManifest] = useState<UkmoManifest | null>(null);
  const [offshoreMode, setOffshoreMode] = useState(false);

  useEffect(() => {
    let active = true;
    loadUkmoManifest().then((m) => {
      if (active) setUkmoManifest(m);
    });
    return () => {
      active = false;
    };
  }, []);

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
        const prevNav = prev.nav;
        const prevHydro = prev.hydroWeather;
        const nextWindAngle = Math.max(
          -140,
          Math.min(140, prev.windAngleDeg + (Math.random() - 0.5) * 6)
        );
        const nextWindKn = Math.max(2, +(prev.windKn + (Math.random() - 0.5) * 0.6).toFixed(1));
        const nextStw = Math.max(0.5, +(prev.stwKn + (Math.random() - 0.5) * 0.25).toFixed(1));
        const nextSog = Math.max(0.5, +(prev.sogKn + (Math.random() - 0.5) * 0.3).toFixed(1));
        const nextHdg = (((prev.hdgDeg + (Math.random() - 0.5) * 4) % 360) + 360) % 360;
        const nextCog = (((prev.cogDeg + (Math.random() - 0.5) * 5) % 360) + 360) % 360;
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
          nav: prevNav
            ? {
                ...prevNav,
                depthM: nextDepth,
                stwKn: nextStw,
                sogKn: nextSog,
                hdgDeg: nextHdg,
                cogDeg: nextCog,
              }
            : prevNav,
          hydroWeather: prevHydro
            ? {
                ...prevHydro,
                windKn: nextWindKn,
                windAngleDeg: nextWindAngle,
              }
            : prevHydro,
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

  const handleUpdateBaro = (
    nextHpa: number,
    nextHistory3h: number[],
    nextTrend: TelemetryState['baroTrend']
  ) => {
    setTelemetry((prev) => ({
      ...prev,
      baroHpa: nextHpa,
      baroHistory3h: nextHistory3h,
      baroTrend: nextTrend,
      hydroWeather: prev.hydroWeather
        ? {
            ...prev.hydroWeather,
            baroHpa: nextHpa,
            baroHistory3h: nextHistory3h,
            baroTrend: nextTrend,
          }
        : prev.hydroWeather,
    }));
  };

  const night = theme === 'Night Dim';
  const alertWake = theme === 'Alert Wake';
  const telemetryStatus = staleFeed
    ? 'STALE WATCHDOG · NO LIVE FEED'
    : liveTick
      ? `UDP NMEA · SIM TICK · ${activeScenario.toUpperCase()}`
      : `UDP NMEA · PAUSED · ${activeScenario.toUpperCase()}`;

  const total = rails.reduce((n, r) => n + r.watts, 0);
  const nearestCpa = Math.min(...targets.map((t) => t.cpa));
  const tabs = docked
    ? ['Games', 'Audio', 'Desktop']
    : [
        'Main',
        'AIS/CPA',
        'Charts',
        'Helm',
        'Weather',
        'UKMO',
        'Water/Pumps',
        'OpenCPN',
        'Vessels & Supplies',
        'Audio',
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
    setSecondary(nextDocked ? 'Games' : 'Main');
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

  const safetyDepthNum = +(navProfile.draftM + navProfile.bufferM).toFixed(1);
  const setDriftVector = computeSetDriftLeeway({
    stw: telemetry.stwKn,
    hdg: telemetry.hdgDeg,
    sog: telemetry.sogKn,
    cog: telemetry.cogDeg,
  });
  const shoalCoupling = evaluateShoalCoupling({
    depthM: telemetry.depthM,
    draftM: navProfile.draftM,
    bufferM: navProfile.bufferM,
    safetyDepthM: safetyDepthNum,
    setDeg: setDriftVector.setDeg,
    driftKn: setDriftVector.driftKn,
    leewayDeg: setDriftVector.leewayDeg,
    cog: telemetry.cogDeg,
    tideStatus: telemetry.tideStatus,
  });
  const tideVerified = telemetry.tideStatus === 'Verified';
  const tideLabel = formatTideStatusLabel(telemetry.tideStatus);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090A0D] font-sans text-[13px] text-[#F59E0B] tabular-nums">
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <filter id="epaper-1bit" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"
            />
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues="0 1" />
              <feFuncG type="discrete" tableValues="0 1" />
              <feFuncB type="discrete" tableValues="0 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      <div className="flex min-w-0">
        {!focused && (
          <aside className="flex w-52 shrink-0 flex-col justify-between border-r border-[#F59E0B]/40 bg-[#090A0D] p-3">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 border-b border-[#F59E0B]/30 pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#38BDF8] bg-[#0B1926]">
                  <img
                    src="./favicon.png"
                    alt="Piccolo-AX icon"
                    className="h-5 w-5 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-[#F8FAFC]">piccolo-ax</div>
                  <div className="text-[9.5px] font-semibold tracking-widest text-[#38BDF8]">
                    MARINE-LITE
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="px-2 text-[9.5px] font-bold tracking-wider text-[#38BDF8]">
                  WORKSPACE
                </div>
                {(
                  [
                    ['Overview', 'grid'],
                    ['Displays', 'monitor'],
                    ['E-paper', 'sun'],
                    ['Kindle PW3', 'book'],
                    ['Power & system', 'power'],
                    ['Settings', 'sliders'],
                  ] as const satisfies ReadonlyArray<readonly [string, IconName]>
                ).map(([label, ic]) => {
                  const active = nav === label;
                  return (
                    <button
                      key={label}
                      className={`${button} flex w-full items-center justify-between px-2.5 text-[11px] ${
                        active
                          ? 'border border-[#22C55E] bg-[#09150E] font-bold text-[#22C55E]'
                          : 'font-medium text-[#F59E0B] hover:bg-[#0D0E12]'
                      }`}
                      onClick={() => setNav(label)}
                    >
                      <span className="flex items-center gap-2">
                        <Icon name={ic} className="h-4 w-4" />
                        {label}
                      </span>
                      {active && (
                        <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#F59E0B]/30 pt-3">
              <div className="rounded-xl border border-[#22C55E]/60 bg-[#09150E] p-2.5 text-[10px]">
                <div className="flex items-center gap-1.5 font-bold text-[#22C55E]">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                  Watchkeeper independent
                </div>
                <p className="mt-1 leading-4 text-[#F59E0B]">
                  Cubie A5E stays on watch. One-way data. No handshakes.
                </p>
              </div>
              <div className="flex items-center justify-between px-1 text-[9.5px] font-medium text-[#38BDF8]">
                <span>PICCOLO-2GO</span>
                <span>v1.2</span>
              </div>
            </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#F59E0B]/40 bg-[#090A0D] px-4">
            <div className="flex min-w-0 items-center gap-2 text-[11px]">
              <span className="font-semibold text-[#38BDF8]">Workspace</span>
              <span className="text-[#F59E0B]">/</span>
              <span className="truncate font-bold text-[#F8FAFC]">{nav}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#0D0E12] px-2.5 py-1 text-[9.5px] font-bold sm:flex">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                <span className="text-[#F8FAFC]">DEMO SYSTEM</span>
                <span className="text-[#38BDF8]">14:32 UTC</span>
              </div>

              <button
                className={`${button} flex items-center gap-1.5 border border-[#F59E0B] bg-[#090A0D] px-3 text-[11px] font-bold text-[#F59E0B]`}
                onClick={cycleTheme}
              >
                <Icon name="sun" className="h-3.5 w-3.5" />
                {theme}
              </button>

              <button
                aria-label="Alerts"
                className={`${button} flex w-11 items-center justify-center border border-[#F59E0B]/50 text-[#F59E0B]`}
                onClick={() => notify(`Alert state: ${alert} (${nearestCpa} nm nearest CPA)`)}
              >
                <Icon name="bell" className="h-4 w-4" />
              </button>

              {focused && (
                <button
                  className={`${button} border border-[#38BDF8] bg-[#0B1926] px-3 text-[11px] font-bold text-[#38BDF8]`}
                  onClick={() => setNav('Overview')}
                >
                  Exit Focus
                </button>
              )}
            </div>
          </header>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/30 bg-[#0D0E12] px-4 py-1.5 text-[10px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold tracking-wider text-[#38BDF8]">SCENARIO:</span>
              {Object.keys(scenarioPresets).map((name) => (
                <button
                  key={name}
                  onClick={() => applyScenario(name)}
                  className={`rounded border px-2 py-0.5 font-semibold transition-colors ${
                    activeScenario === name
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B] hover:border-[#38BDF8]'
                  }`}
                >
                  {name}
                </button>
              ))}
              <button
                onClick={() => setLiveTick((v) => !v)}
                className={`rounded border px-2 py-0.5 font-semibold ${
                  liveTick
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                Tick: {liveTick ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[9.5px]">
              <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
                GNSS OK (850ms/&lt;=5s)
              </span>
              <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
                NAV/WND OK (420ms/&lt;=2s)
              </span>
              <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
                AIS OK (&lt;=600s)
              </span>
              <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
                MSI OK (&lt;=4h)
              </span>
              <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[#22C55E]">
                WGS84 OK
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  tideVerified
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/60 bg-[#261B0A] text-[#F59E0B]'
                }`}
              >
                TIDE: {tideLabel}
              </span>
            </div>
          </div>

          <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 p-4">
            {notice && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#38BDF8] bg-[#0B1926] px-3.5 py-2.5 text-xs text-[#F8FAFC]">
                <span>{notice}</span>
                <button
                  onClick={() => setNotice('')}
                  className="shrink-0 font-bold text-[#38BDF8] underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {!focused && (
              <section className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-[#22C55E]">
                    <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                    YOUR ONBOARD WORKSPACE · DARK NAV BASELINE
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-[#F8FAFC]">
                    A clear view. A quieter passage.
                  </h1>
                  <p className="text-xs font-medium text-[#38BDF8]">
                    Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater. One optional Kindle display.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className={`${button} px-3.5 text-xs font-bold ${
                      !docked
                        ? 'bg-[#F59E0B] text-[#090A0D]'
                        : 'border border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]'
                    }`}
                    onClick={() => docked && changeMode()}
                  >
                    Transit
                  </button>
                  <button
                    className={`${button} px-3.5 text-xs font-bold ${
                      docked
                        ? 'border border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                        : 'border border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
                    }`}
                    onClick={() => !docked && changeMode()}
                  >
                    ⚓ Docked · Mode 3
                  </button>
                </div>
              </section>
            )}

            {!focused && nav === 'Overview' && (
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className={`rounded-2xl border p-3.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#38BDF8]">
                    <span>DISPLAY NETWORK</span>
                    <Icon name="monitor" className="h-4 w-4 text-[#38BDF8]" />
                  </div>
                  <div className="mt-1.5 text-lg font-bold text-[#F8FAFC]">4 devices</div>
                  <div className="mt-0.5 text-[10.5px] text-[#F59E0B]">
                    2 × 15:10 cabin · 1 × 1-bit exterior · 1 × Kindle PW3
                  </div>
                </div>

                <div className={`rounded-2xl border p-3.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#38BDF8]">
                    <span>OPERATING MODE</span>
                    <span className="text-[#38BDF8]">⚓</span>
                  </div>
                  <div className="mt-1.5 text-lg font-bold text-[#F8FAFC]">
                    {docked ? 'Docked · Mode 3' : 'Transit'}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#F59E0B]">
                    {docked ? 'Desktop & audio unlocked' : 'Navigation-first workspace'}
                  </div>
                </div>

                <div className={`rounded-2xl border p-3.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#38BDF8]">
                    <span>STACK POWER</span>
                    <Icon name="power" className="h-4 w-4 text-[#38BDF8]" />
                  </div>
                  <div className="mt-1.5 text-lg font-bold text-[#F8FAFC]">
                    {total.toFixed(1)} W
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#22C55E]">
                    3 isolated buck rails · nominal
                  </div>
                </div>

                <div className={`rounded-2xl border p-3.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#38BDF8]">
                    <span>WATCHKEEPER</span>
                    <span className="text-[#38BDF8]">≈</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-lg font-bold text-[#22C55E]">
                    On watch
                    <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#F59E0B]">
                    Cubie A5E · independent
                  </div>
                </div>
              </section>
            )}

            {(nav === 'Overview' || nav === 'Displays') && (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#F8FAFC]">Cabin displays</h2>
                    <span className="rounded-full border border-[#38BDF8]/50 bg-[#0B1926] px-2.5 py-0.5 text-[11px] font-semibold text-[#38BDF8]">
                      2 × 1920×1280 (15:10)
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-[#38BDF8]">
                    1920 × 1280 · 15:10 · Dry cabin only
                  </div>
                </div>

                <ApplianceHealthStrip
                  telemetry={telemetry}
                  docked={docked}
                  starlinkActive={false}
                />

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <section
                    aria-label="Monitor 01 Primary Chartplotter"
                    className={`flex aspect-[15/10] w-full flex-col overflow-hidden rounded-2xl border-2 ${monitorPalette}`}
                    style={{ opacity: night ? brightness / 100 : 1 }}
                  >
                    <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#F59E0B]/40 bg-[#090A0D] px-3 text-[11px]">
                      <div className="flex items-center gap-2">
                        <Icon name="monitor" className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span className="font-bold text-[#F8FAFC]">Monitor 01</span>
                        <span className="font-semibold text-[#38BDF8]">
                          Primary · Chartplotter (15:10)
                        </span>
                      </div>
                      <span className="rounded-full border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[9.5px] font-bold text-[#22C55E]">
                        ● Online
                      </span>
                    </div>

                    <div className="min-h-0 flex-1 overflow-hidden p-1.5">
                      <Chart
                        telemetry={telemetry}
                        navProfile={navProfile}
                        onUpdateNavProfile={(patch) =>
                          setNavProfile((prev) => ({ ...prev, ...patch }))
                        }
                        onOpenOpenCpn={() => {
                          if (!docked) setSecondary('OpenCPN');
                        }}
                        night={night}
                        telemetryStatus={telemetryStatus}
                        staleFeed={staleFeed}
                      />
                    </div>

                    <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-t border-[#F59E0B]/30 bg-[#090A0D] px-3 text-[8.5px] font-semibold text-[#22C55E]">
                      <span className="truncate">
                        {telemetryStatus} · Backup Aid · Listen-Only · Games/desktop locked
                      </span>
                    </div>
                  </section>

                  <section
                    aria-label="Monitor 02 Secondary Single-focus switcher"
                    onPointerDown={handleMonitor2PointerDown}
                    onPointerUp={handleMonitor2PointerUp}
                    className={`flex aspect-[15/10] w-full flex-col overflow-hidden rounded-2xl border-2 ${monitorPalette}`}
                    style={{ opacity: night ? brightness / 100 : 1 }}
                  >
                    <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#F59E0B]/40 bg-[#090A0D] px-3 text-[11px]">
                      <div className="flex items-center gap-2">
                        <Icon name="monitor" className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span className="font-bold text-[#F8FAFC]">Monitor 02</span>
                        <span className="font-semibold text-[#38BDF8]">
                          Secondary · Single-focus switcher (15:10)
                        </span>
                      </div>
                      <span className="rounded-full border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[9.5px] font-bold text-[#22C55E]">
                        ● Online
                      </span>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-[#F59E0B]/30 bg-[#0D0E12] px-2.5 py-1.5 text-[10px]">
                      {tabs.map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setSecondary(tab)}
                          className={`rounded px-2 py-0.5 font-semibold transition-colors ${
                            secondary === tab
                              ? 'bg-[#F59E0B] text-[#090A0D]'
                              : 'text-[#F59E0B] hover:bg-[#161922]'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                      {secondary === 'Main' && (
                        <WatchMainView
                          telemetry={telemetry}
                          staleFeed={staleFeed}
                          navProfile={navProfile}
                          onNavigateTab={setSecondary}
                        />
                      )}
                      {secondary === 'AIS/CPA' && (
                        <CpaPlot staleFeed={staleFeed} telemetry={telemetry} />
                      )}
                      {secondary === 'Charts' && (
                        <SwipeChartDeck
                          chartIndex={chartIndex}
                          onChangeChart={setChartIndex}
                          staleFeed={staleFeed}
                          telemetryStatus={telemetryStatus}
                          navProfile={navProfile}
                          telemetry={telemetry}
                        />
                      )}
                      {secondary === 'Helm' && (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <SailSteerRoseCard
                            telemetry={telemetry}
                            shoalCoupling={shoalCoupling}
                          />
                          <DepthGaugeCard
                            depthM={telemetry.depthM}
                            safetyDepthM={safetyDepthNum}
                          />
                          <SpeedGaugeCard
                            stwKn={telemetry.stwKn}
                            sogKn={telemetry.sogKn}
                          />
                          <AttitudeGnssSummaryCard
                            telemetry={telemetry}
                            shoalCoupling={shoalCoupling}
                          />
                        </div>
                      )}
                      {secondary === 'Weather' && (
                        <WeatherForecastPanel
                          telemetry={telemetry}
                          onUpdateBaro={handleUpdateBaro}
                          alert={alert}
                          staleFeed={staleFeed}
                          telemetryStatus={telemetryStatus}
                          onNotify={notify}
                        />
                      )}
                      {secondary === 'UKMO' && (
                        <UkmoMarineSubscreen
                          telemetry={telemetry}
                          staleFeed={staleFeed}
                          telemetryStatus={telemetryStatus}
                          offshoreMode={offshoreMode}
                          onToggleOffshoreMode={() => {
                            const next = !offshoreMode;
                            setOffshoreMode(next);
                            notify(
                              next
                                ? 'Starlink Offshore ($6/GB) guard ON: upstream links suppressed, local cache only.'
                                : 'Starlink Coastal/Cache mode active.'
                            );
                          }}
                          onNotify={notify}
                        />
                      )}
                      {secondary === 'Water/Pumps' && (
                        <PumpsAndWaterView
                          telemetry={telemetry}
                          staleFeed={staleFeed}
                          telemetryStatus={telemetryStatus}
                          onNotify={notify}
                        />
                      )}
                      {secondary === 'OpenCPN' && (
                        <OpenCpnProfileView
                          navProfile={navProfile}
                          setNavProfile={setNavProfile}
                          safetyDepthNum={safetyDepthNum}
                        />
                      )}
                      {secondary === 'Vessels & Supplies' && (
                        <VesselSubsystemsPanel
                          telemetry={telemetry}
                          staleFeed={staleFeed}
                          wgs84DatumOk={telemetry.wgs84DatumOk ?? true}
                          docked={docked}
                          onNotify={notify}
                        />
                      )}
                      {secondary === 'Audio' && (
                        <FlacNowPlayingPanel
                          alertWake={alertWake}
                          playing={playing}
                          onTogglePlay={() => setPlaying((p) => !p)}
                        />
                      )}
                      {(secondary === 'Games' || secondary === 'Desktop') && (
                        <div className="flex h-full flex-col items-center justify-center rounded-xl border border-[#38BDF8]/40 bg-[#0B1926] p-4 text-center">
                          <div className="text-sm font-bold text-[#38BDF8]">
                            {secondary} · Docked Mode 3 Active
                          </div>
                          <p className="mt-1 max-w-md text-xs text-[#F8FAFC]">
                            Unlocked only while Docked (Mode 3) with external shore/bank power verified. Switching back to Transit locks entertainment &amp; desktop workloads.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-t border-[#F59E0B]/30 bg-[#090A0D] px-3 text-[8.5px] font-semibold text-[#22C55E]">
                      <span className="truncate">
                        {telemetryStatus} · Backup Aid · Listen-Only · Games/desktop locked
                      </span>
                    </div>
                  </section>
                </div>
              </section>
            )}

            {!focused && (nav === 'Overview' || nav === 'E-paper') && (
              <ExteriorEpaperSection
                cardSurface={cardSurface}
                buttonClass={button}
                refresh={refresh}
                telemetry={telemetry}
                docked={docked}
                offshoreMode={offshoreMode}
                ukmoSummary={
                  ukmoManifest
                    ? formatKindleUkmoText({
                        manifest: ukmoManifest,
                        telemetry,
                        offshoreMode,
                      })
                    : undefined
                }
                onRefresh={() => {
                  const now = new Date().toTimeString().slice(0, 8);
                  setRefresh(now);
                  notify(`Exterior e-paper refreshed at ${now} (simulated preview).`);
                }}
                onNotify={notify}
              />
            )}

            {!focused && nav === 'Kindle PW3' && (
              <KindleWorkspaceView initialView="docs" onNotify={notify} />
            )}

            {!focused && (nav === 'Overview' || nav === 'Power & system') && (
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-[13px] font-bold text-[#F8FAFC]">Power rails</h2>
                      <p className="text-[11px] font-medium text-[#38BDF8]">
                        Three isolated buck rails · no shared ground loops
                      </p>
                    </div>
                    <span className="rounded-full border border-[#22C55E] bg-[#09150E] px-2.5 py-0.5 text-[11px] font-bold text-[#22C55E]">
                      {total.toFixed(1)} W total
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {rails.map((r) => (
                      <div
                        key={r.name}
                        className="flex items-center justify-between rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] px-3 py-2.5"
                      >
                        <div>
                          <div className="text-[11px] font-bold text-[#F8FAFC]">{r.name}</div>
                          <div className="text-[10px] font-medium text-[#38BDF8]">{r.node}</div>
                        </div>
                        <div className="text-xs font-bold text-[#22C55E]">
                          {r.watts.toFixed(1)} W
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`flex flex-col justify-between rounded-2xl border p-4 ${cardSurface}`}>
                  <div>
                    <h2 className="text-[13px] font-bold text-[#F8FAFC]">
                      Fogstar 12V 280Ah &amp; 250–300W Solar
                    </h2>
                    <p className="text-[11px] font-medium text-[#38BDF8]">
                      ~2,867 Wh usable @ 80% DoD · &gt;0°C LiFePO4 charge guard active
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] p-3">
                        <div className="text-[10px] font-bold text-[#38BDF8]">BATTERY BANK</div>
                        <div className="mt-1 text-base font-bold text-[#F8FAFC]">
                          {telemetry.batteryPct}% · {telemetry.batteryV.toFixed(1)}V
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] p-3">
                        <div className="text-[10px] font-bold text-[#38BDF8]">SOLAR / MPPT 100/30</div>
                        <div className="mt-1 text-base font-bold text-[#22C55E]">
                          +{telemetry.netCurrentA.toFixed(1)}A · 250–300W
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 border-t border-[#F59E0B]/30 pt-2.5 text-[10.5px] font-semibold text-[#F59E0B]">
                    Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE · StandbyAtBoot
                  </div>
                </div>
              </section>
            )}

            {!focused && nav === 'Settings' && (
              <section className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Display &amp; Simulation Settings</h2>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-2">
                    <span>Night Dim Brightness ({brightness}%):</span>
                    <input
                      type="range"
                      min={35}
                      max={100}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                    />
                  </label>
                  <button
                    className={`${button} border border-[#F59E0B]/50 px-3 text-xs font-bold`}
                    onClick={() => setStaleFeed((s) => !s)}
                  >
                    Simulate Stale Feed: {staleFeed ? 'ON' : 'OFF'}
                  </button>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
