import { useEffect, useState, type PointerEvent } from 'react';
import {
  DepthGaugeCard,
  HeadingCogDial,
  SpeedGaugeCard,
  WindDialGauge,
} from '@/components/HelmGauges';
import { Icon, type IconName } from '@/components/Icons';
import { Chart } from '@/components/Monitor1Chart';
import {
  CpaPlot,
  FlacNowPlayingPanel,
  SwipeChartDeck,
} from '@/components/Monitor2Views';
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
            <img
              src="./favicon.png"
              alt="Piccolo-AX emblem"
              className="h-6 w-6 rounded object-contain"
            />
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
                {nav === item && <span className="ml-auto h-2 w-2 rounded-full bg-[#22C55E]" />}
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
                notify(
                  'Simulated status only. AIS is a supplemental aid; maintain a proper lookout.'
                )
              }
            >
              <Icon name="bell" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#22C55E] bg-[#09150E] text-xs font-bold text-[#22C55E]">
              <img src="./favicon.png" alt="AX" className="h-6 w-6 object-contain" />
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
                    className={`flex h-full min-w-0 flex-col overflow-hidden rounded-xl border ${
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
                                <SpeedGaugeCard stwKn={telemetry.stwKn} sogKn={telemetry.sogKn} />

                                <WindDialGauge angleDeg={telemetry.windAngleDeg} />
                                <HeadingCogDial hdgDeg={telemetry.hdgDeg} cogDeg={telemetry.cogDeg} />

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
                          <div className="text-[8px] font-bold tracking-wide text-[#38BDF8]">
                            {k}
                          </div>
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
                          menuOpen ? setDialPage((dialPage + 4) % 5) : setPage((page + 4) % 5)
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
                          menuOpen ? setDialPage((dialPage + 1) % 5) : setPage((page + 1) % 5)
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
                      ['One-way, by design', 'Cubie → Zero · Atomic UDP · No return handshake'],
                      ['Independent power rails', 'Watchkeeper, host and displays stay isolated'],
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
