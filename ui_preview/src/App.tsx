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
import { Chart } from '@/components/Monitor1Chart';
import {
  CpaPlot,
  FlacNowPlayingPanel,
  SwipeChartDeck,
  WatchMainView,
} from '@/components/Monitor2Views';
import { OpenCpnProfileView } from '@/components/OpenCpnProfileView';
import { PumpsAndWaterView } from '@/components/PumpsAndWaterView';
import { VesselSubsystemsPanel } from '@/components/VesselSubsystemsPanel';
import { WeatherForecastPanel } from '@/components/WeatherForecastPanel';
import {
  button,
  rails,
  scenarioPresets,
  targets,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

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

  const safetyDepthNum = navProfile.draftM + navProfile.bufferM;
  const keelClearanceM = (telemetry.depthM - safetyDepthNum).toFixed(1);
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
  const setPad3 = String(Math.round(setDriftVector.setDeg)).padStart(3, '0');
  const tideVerified = telemetry.tideStatus === 'Verified';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090A0D] font-sans text-[13px] text-[#F59E0B] tabular-nums">
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <filter id="epaper-1bit" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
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
                  Overview
                </button>
              )}

              <button
                aria-label="Toggle focus"
                className={`${button} flex w-11 items-center justify-center border border-[#38BDF8]/50 text-[#38BDF8]`}
                onClick={() => setNav(focused ? 'Overview' : 'Displays')}
              >
                <Icon name="focus" className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/30 bg-[#0D0E12] px-4 py-1.5 text-[9.5px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-[#38BDF8]">SCENARIO:</span>
              {Object.keys(scenarioPresets).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  aria-pressed={activeScenario === sc}
                  onClick={() => applyScenario(sc)}
                  className={`cursor-pointer rounded border px-2 py-0.5 font-bold ${
                    activeScenario === sc
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {sc}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={liveTick}
                onClick={() => setLiveTick(!liveTick)}
                className={`cursor-pointer rounded border px-2 py-0.5 font-bold ${
                  liveTick
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                Tick: {liveTick ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 font-mono text-[8.5px] font-bold">
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.nav.gnssHealth.valid
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                }`}
              >
                GNSS {telemetry.nav.gnssHealth.valid ? 'OK' : 'STALE'} ({telemetry.nav.gnssHealth.ageMs}ms/&lt;=5s)
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.nav.navHealth.valid
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                }`}
              >
                NAV/WND {telemetry.nav.navHealth.valid ? 'OK' : 'STALE'} ({telemetry.nav.navHealth.ageMs}ms/&lt;=2s)
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.trafficPower.aisHealth.valid
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/50 bg-[#261B0A] text-[#F59E0B]'
                }`}
              >
                AIS {telemetry.trafficPower.aisHealth.valid ? 'OK' : 'STALE'} (&lt;=600s)
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.hydroWeather.msiHealth.valid
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/50 bg-[#261B0A] text-[#F59E0B]'
                }`}
              >
                MSI {telemetry.hydroWeather.msiHealth.valid ? 'OK' : 'STALE'} (&lt;=4h)
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.wgs84DatumOk
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                }`}
              >
                WGS84 {telemetry.wgs84DatumOk ? 'OK' : 'FAIL'}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${
                  telemetry.tideStatus === 'Verified'
                    ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/60 bg-[#261B0A] text-[#F59E0B]'
                }`}
              >
                TIDE: {telemetry.tideStatus}
              </span>
            </div>
          </div>

          <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-5 p-4 sm:p-6">
            {notice && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-[#38BDF8] bg-[#0B1926] px-4 py-2.5 text-[11px] font-semibold text-[#F8FAFC]"
              >
                <span>{notice}</span>
                <button
                  className="min-h-8 cursor-pointer rounded-lg border border-[#38BDF8]/50 px-2.5 text-[10px] font-bold text-[#38BDF8]"
                  onClick={() => setNotice('')}
                >
                  Dismiss
                </button>
              </div>
            )}

            {!focused && (
              <section className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-[#22C55E]">
                    <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                    YOUR ONBOARD WORKSPACE · DARK NAV BASELINE
                  </div>
                  <h1 className="mt-1 text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-2xl">
                    A clear view. A quieter passage.
                  </h1>
                  <p className="mt-1 text-[11px] font-medium text-[#38BDF8] sm:text-xs">
                    Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    aria-pressed={!docked}
                    className={`${button} flex items-center gap-1.5 border px-4 text-[11px] font-bold ${
                      !docked
                        ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                        : 'border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]'
                    }`}
                    onClick={() => docked && changeMode()}
                  >
                    <Icon name="compass" className="h-3.5 w-3.5" />
                    Transit
                  </button>
                  <button
                    aria-pressed={docked}
                    className={`${button} flex items-center gap-1.5 border px-4 text-[11px] font-bold ${
                      docked
                        ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                        : 'border-[#38BDF8]/50 bg-[#090A0D] text-[#38BDF8]'
                    }`}
                    onClick={() => !docked && changeMode()}
                  >
                    <Icon name="anchor" className="h-3.5 w-3.5" />
                    Docked · Mode 3
                  </button>
                </div>
              </section>
            )}

            {!focused && nav === 'Overview' && (
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-[#38BDF8]">
                    <span>DISPLAY NETWORK</span>
                    <Icon name="monitor" className="h-4 w-4" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-[#F8FAFC]">3 devices</div>
                  <div className="mt-1 text-[11px] font-medium text-[#F59E0B]">
                    2 × 15:10 cabin · 1 × 1-bit exterior
                  </div>
                </div>

                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-[#38BDF8]">
                    <span>OPERATING MODE</span>
                    <Icon name="anchor" className="h-4 w-4" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-[#F8FAFC]">
                    {docked ? 'Docked · Mode 3' : 'Transit'}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#F59E0B]">
                    {docked ? 'Calm cabin · games & desktop ready' : 'Navigation-first workspace'}
                  </div>
                </div>

                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-[#38BDF8]">
                    <span>STACK POWER</span>
                    <Icon name="power" className="h-4 w-4" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-[#F8FAFC]">
                    {total.toFixed(1)} W
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#22C55E]">
                    3 isolated buck rails · nominal
                  </div>
                </div>

                <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-[#38BDF8]">
                    <span>WATCHKEEPER</span>
                    <Icon name="waves" className="h-4 w-4" />
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xl font-bold text-[#22C55E]">
                    <span>On watch</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#F59E0B]">
                    Cubie A5E · independent
                  </div>
                </div>
              </section>
            )}

            {(focused || nav === 'Overview' || nav === 'Displays') && (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[13px] font-bold text-[#F8FAFC]">Cabin displays</h2>
                    <span className="rounded-full border border-[#38BDF8]/50 bg-[#0B1926] px-2.5 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
                      2 × 1920×1280 (15:10)
                    </span>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#38BDF8]">
                    <Icon name="monitor" className="h-3.5 w-3.5" />
                    1920 × 1280 · 15:10 · Dry cabin only
                  </span>
                </div>

                <ApplianceHealthStrip telemetry={telemetry} docked={docked} compact />

                <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                  {(
                    [
                      [false, 'Primary · Chartplotter (15:10)'],
                      [true, 'Secondary · Single-focus switcher (15:10)'],
                    ] as const
                  ).map(([second, label]) => (
                    <section
                      key={label}
                      aria-label={label}
                      onPointerDown={second ? handleMonitor2PointerDown : undefined}
                      onPointerUp={second ? handleMonitor2PointerUp : undefined}
                      className={`flex h-full flex-col justify-between overflow-hidden rounded-2xl border ${monitorPalette}`}
                    >
                      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[#F59E0B]/40 bg-[#0D0E12] px-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#38BDF8]/50 bg-[#0B1926]">
                            <img
                              src="./favicon.png"
                              alt={second ? 'Monitor 02 icon' : 'Monitor 01 icon'}
                              className="h-3.5 w-3.5 object-contain"
                            />
                          </span>
                          <div className="truncate text-[11px] font-bold text-[#F8FAFC]">
                            Monitor {second ? '02' : '01'}
                            <span className="ml-1.5 text-[9.5px] font-medium text-[#38BDF8]">
                              {second
                                ? 'Secondary · Single-focus switcher (15:10)'
                                : 'Primary · Chartplotter (15:10)'}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[9.5px] font-bold text-[#22C55E]">
                          ● Online
                        </span>
                      </div>

                      {second && (
                        <div className="flex h-7 shrink-0 items-center overflow-hidden border-b border-[#F59E0B]/30 bg-[#090A0D] px-2">
                          <div
                            role="tablist"
                            aria-label="Secondary display view"
                            className="flex h-6 w-full items-center justify-between gap-0.5 overflow-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                          >
                            {tabs.map((t) => (
                              <button
                                role="tab"
                                aria-selected={secondary === t}
                                className={`h-6 shrink-0 cursor-pointer whitespace-nowrap rounded-none border-b-2 px-1 text-[8.5px] leading-6 transition-colors ${
                                  secondary === t
                                    ? 'border-[#38BDF8] font-bold text-[#38BDF8]'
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

                      <div
                        className={`w-full flex-1 overflow-hidden ${
                          second ? 'h-[419px] sm:h-[459px]' : 'h-[450px] sm:h-[490px]'
                        }`}
                      >
                        {second && secondary === 'Main' && !docked ? (
                          <WatchMainView
                            telemetry={telemetry}
                            staleFeed={staleFeed}
                            navProfile={navProfile}
                            onNavigateTab={setSecondary}
                          />
                        ) : second && secondary === 'AIS/CPA' ? (
                          <CpaPlot staleFeed={staleFeed} telemetry={telemetry} />
                        ) : second && secondary === 'Charts' && !docked ? (
                          <SwipeChartDeck
                            chartIndex={chartIndex}
                            onChangeChart={setChartIndex}
                            staleFeed={staleFeed}
                            telemetryStatus={telemetryStatus}
                            navProfile={navProfile}
                            telemetry={telemetry}
                          />
                        ) : second && secondary === 'Water/Pumps' && !docked ? (
                          <PumpsAndWaterView
                            telemetry={telemetry}
                            staleFeed={staleFeed}
                            telemetryStatus={telemetryStatus}
                            onNotify={notify}
                          />
                        ) : second && secondary === 'OpenCPN' && !docked ? (
                          <OpenCpnProfileView
                            navProfile={navProfile}
                            setNavProfile={setNavProfile}
                            safetyDepthNum={safetyDepthNum}
                          />
                        ) : second && secondary === 'Vessels & Supplies' && !docked ? (
                          <VesselSubsystemsPanel
                            telemetry={telemetry}
                            staleFeed={staleFeed}
                            wgs84DatumOk={telemetry.wgs84DatumOk}
                            docked={docked}
                            onNotify={notify}
                          />
                        ) : !second && !docked ? (
                          <Chart
                            night={night}
                            telemetryStatus={telemetryStatus}
                            staleFeed={staleFeed}
                            navProfile={navProfile}
                            telemetry={telemetry}
                          />
                        ) : (
                          <div className="flex h-full flex-col justify-between overflow-hidden bg-[#090A0D] p-2 text-[#F59E0B]">
                            {!second ? (
                              <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center">
                                <h3 className="text-lg font-bold text-[#F8FAFC]">
                                  Navigation safely set aside
                                </h3>
                                <p className="max-w-xs text-xs font-medium text-[#F59E0B]">
                                  Clean Docked Mode 3 preview. The independent watchkeeper remains on
                                  duty.
                                </p>
                              </div>
                            ) : secondary === 'Helm' ? (
                              <>
                                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1">
                                  <span className="text-[10px] font-bold text-[#F8FAFC]">
                                    SAILSTEER &amp; PASSAGE GAUGES
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1 font-mono text-[9px] font-bold tabular-nums">
                                    <span
                                      className={`rounded border px-1.5 py-0.5 ${
                                        shoalCoupling.alertLevel === 'WARNING' || +keelClearanceM < 1.5
                                          ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                                          : shoalCoupling.alertLevel === 'CAUTION'
                                          ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                                          : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
                                      }`}
                                    >
                                      KEEL CLR {keelClearanceM} m
                                    </span>
                                    <span className="rounded border border-[#F59E0B]/50 bg-[#261B0A] px-1.5 py-0.5 text-[#F59E0B]">
                                      SET {setPad3}° · DRIFT {setDriftVector.driftKn.toFixed(1)}k
                                    </span>
                                    <span
                                      className={`rounded border px-1.5 py-0.5 ${
                                        tideVerified
                                          ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                                          : 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                                      }`}
                                    >
                                      {tideVerified ? 'TIDE VERIFIED' : `TIDE WARN: ${telemetry.tideStatus}`}
                                    </span>
                                  </div>
                                </div>

                                <div className="my-1 grid min-h-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-[1.35fr_1fr]">
                                  <SailSteerRoseCard
                                    telemetry={telemetry}
                                    lightCanvas={theme === 'Day'}
                                    shoalCoupling={shoalCoupling}
                                  />
                                  <div className="flex flex-col gap-1.5">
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
                                </div>

                                <div
                                  className={`truncate border-t border-[#F59E0B]/30 pt-0.5 text-center font-mono text-[9px] font-bold tabular-nums ${
                                    staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
                                  }`}
                                >
                                  {telemetryStatus}
                                </div>
                              </>
                            ) : secondary === 'Weather' ? (
                              <WeatherForecastPanel
                                telemetry={telemetry}
                                onUpdateBaro={handleUpdateBaro}
                                alert={alert}
                                staleFeed={staleFeed}
                                telemetryStatus={telemetryStatus}
                                onNotify={notify}
                              />
                            ) : secondary === 'Audio' ? (
                              <FlacNowPlayingPanel
                                alertWake={alertWake}
                                playing={playing}
                                onTogglePlay={() => {
                                  if (alertWake) {
                                    notify('Alert wake active · Audio playback is suspended.');
                                    return;
                                  }
                                  setPlaying((p) => !p);
                                }}
                              />
                            ) : (
                              <div className="flex h-full flex-col justify-between p-3">
                                <div className="flex items-center justify-between border-b border-[#F59E0B]/30 pb-2">
                                  <span className="text-[11px] font-bold text-[#F8FAFC]">
                                    {secondary}
                                  </span>
                                  <span className="rounded-full border border-[#38BDF8]/50 bg-[#0B1926] px-2.5 py-0.5 text-[9px] font-semibold text-[#38BDF8]">
                                    {docked ? 'Docked · Mode 3' : 'Transit'}
                                  </span>
                                </div>
                                <div className="my-auto py-4">
                                  <div className="text-base font-bold text-[#F8FAFC]">
                                    {secondary}
                                  </div>
                                  <p className="mt-1 text-[11px] font-medium text-[#38BDF8]">
                                    {docked
                                      ? 'Docked · Mode 3 preview ready. Navigation remains safely set aside.'
                                      : 'Transit preview · Games and desktop are locked.'}
                                  </p>
                                </div>
                                <div className="truncate border-t border-[#F59E0B]/30 pt-2 text-[9px] font-semibold text-[#F59E0B]">
                                  {telemetryStatus}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Matched Single-Line Telemetry Strip on Both Monitors */}
                      <div className="flex h-5 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-[#F59E0B]/40 bg-[#0D0E12] px-2.5 font-mono text-[8.5px] text-[#38BDF8] tabular-nums">
                        <span className="truncate">
                          {!second
                            ? `SOG ${telemetry.sogKn.toFixed(1)} kn · COG ${String(Math.round(telemetry.cogDeg)).padStart(3, '0')}° · WP ${telemetry.wpLabel} (${telemetry.wpNm.toFixed(1)}nm · ${telemetry.ttwMin}m · ETA ${telemetry.etaUtc}) · 1:${Math.round(telemetry.chartScaleK / 1000)},000 · Tide ${telemetry.tideStatus}`
                            : `VIEW ${secondary} · ${docked ? 'DOCKED M3' : 'TRANSIT'} · TIDE ${telemetry.tideStatus} · WGS84 ${telemetry.wgs84DatumOk ? 'OK' : 'FAIL'}`}
                        </span>
                      </div>

                      {/* Halved-Height Target / CPA / Feed Bar with Compact Expand Button */}
                      <div className="flex h-6 shrink-0 items-center justify-between gap-2 border-t border-[#F59E0B]/40 bg-[#0D0E12] px-3 text-[9.5px]">
                        <div className="flex min-w-0 items-center gap-2 truncate font-medium text-[#F59E0B]">
                          <span>
                            TARGETS <strong className="text-[#F8FAFC]">6</strong> tracked
                          </span>
                          <span>·</span>
                          <span>
                            NEAREST CPA{' '}
                            <strong className="text-[#F8FAFC]">{nearestCpa.toFixed(1)}</strong> nm
                            &lt;1.0 alert
                          </span>
                          <span>·</span>
                          <span>
                            FEED STATE <strong className="text-[#38BDF8]">UDP</strong> simulated
                          </span>
                        </div>
                        <button
                          aria-label={`Expand ${label}`}
                          className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border border-[#F59E0B]/40 text-[#F59E0B] hover:bg-[#090A0D]"
                          onClick={() => notify(`${label} · ${telemetryStatus}`)}
                        >
                          <Icon name="expand" className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      {/* Matched Bottom Watchdog Bar on Both Monitors */}
                      <div className="flex h-5 shrink-0 items-center gap-1.5 border-t border-[#F59E0B]/30 bg-[#090A0D] px-3 text-[8.5px] font-semibold text-[#22C55E]">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" />
                        <span className="truncate">
                          {telemetryStatus} · Backup Aid · Listen-Only · Games/desktop locked
                        </span>
                      </div>
                    </section>
                  ))}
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
                onRefresh={() => {
                  const now = new Date().toTimeString().slice(0, 8);
                  setRefresh(now);
                  notify(`Exterior e-paper refreshed at ${now} (simulated preview).`);
                }}
                onNotify={notify}
              />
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
                    <h2 className="text-[13px] font-bold text-[#F8FAFC]">Built for the passage</h2>
                    <p className="text-[11px] font-medium text-[#38BDF8]">
                      Small footprint. Clear boundaries. No subscriptions.
                    </p>
                    <ul className="mt-4 space-y-3 text-[11px]">
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-bold text-[#22C55E]">✓</span>
                        <div>
                          <div className="font-bold text-[#F8FAFC]">One-way, by design</div>
                          <div className="font-medium text-[#F59E0B]">
                            Cubie → Zero · Atomic UDP · No return handshake
                          </div>
                        </div>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-bold text-[#22C55E]">✓</span>
                        <div>
                          <div className="font-bold text-[#F8FAFC]">Independent power rails</div>
                          <div className="font-medium text-[#F59E0B]">
                            Watchkeeper, host and displays stay isolated
                          </div>
                        </div>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-bold text-[#22C55E]">✓</span>
                        <div>
                          <div className="font-bold text-[#F8FAFC]">Charts that stay yours</div>
                          <div className="font-medium text-[#F59E0B]">
                            Mandatory oeSENC · £20–£35 / region · Never expire
                          </div>
                        </div>
                      </li>
                    </ul>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/30 pt-3 text-[10px]">
                    <span className="font-medium text-[#38BDF8]">
                      Preview only · No live hardware control
                    </span>
                    <button
                      className="min-h-8 cursor-pointer font-bold text-[#F59E0B] underline"
                      onClick={() => setNav('Settings')}
                    >
                      Open settings →
                    </button>
                  </div>
                </div>
              </section>
            )}

            {!focused && nav === 'Settings' && (
              <section className={`space-y-4 rounded-2xl border p-4 ${cardSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/30 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#F8FAFC]">Settings</h2>
                    <p className="text-[11px] font-medium text-[#38BDF8]">
                      Preview controls for display brightness, watch state and feed simulation
                    </p>
                  </div>
                  <button
                    className={`${button} border border-[#38BDF8] bg-[#0B1926] px-3 text-[11px] font-bold text-[#38BDF8]`}
                    onClick={() => {
                      setTheme('Night Dim');
                      setBrightness(75);
                      setStaleFeed(false);
                      setAlert('Normal');
                      setDocked(false);
                      setSecondary('Main');
                      setNavProfile({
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
                      applyScenario('Normal Passage');
                      notify('Preview settings reset to defaults.');
                    }}
                  >
                    Reset defaults
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] p-3">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="text-[#F8FAFC]">Cabin display brightness</span>
                      <span className="text-[#38BDF8]">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-[#38BDF8]"
                    />
                    <p className="text-[10px] font-medium text-[#F59E0B]">
                      Lower brightness at night to protect dark adaptation.
                    </p>
                  </div>

                  <div className="space-y-2 rounded-xl border border-[#F59E0B]/30 bg-[#0D0E12] p-3">
                    <div className="text-[11px] font-bold text-[#F8FAFC]">Simulated feed watchdog</div>
                    <div className="flex gap-2">
                      <button
                        aria-pressed={!staleFeed}
                        className={`${button} flex-1 border text-[11px] font-bold ${
                          !staleFeed
                            ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                            : 'border-[#F59E0B]/40 text-[#F59E0B]'
                        }`}
                        onClick={() => setStaleFeed(false)}
                      >
                        Live feed
                      </button>
                      <button
                        aria-pressed={staleFeed}
                        className={`${button} flex-1 border text-[11px] font-bold ${
                          staleFeed
                            ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                            : 'border-[#F59E0B]/40 text-[#F59E0B]'
                        }`}
                        onClick={() => setStaleFeed(true)}
                      >
                        Simulate stale
                      </button>
                    </div>
                  </div>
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
