import { useState } from 'react';

type IconName = 'grid' | 'screen' | 'paper' | 'power' | 'settings' | 'anchor' | 'arrow' | 'sun' | 'bell' | 'check' | 'expand' | 'waves' | 'close';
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
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`${className} shrink-0`} aria-hidden="true"><path d={paths[name]} /></svg>;
}
const targets = [
  { name: 'WIGHT SKY', type: 'Passenger', range: 2.4, cpa: 0.8, speed: 12.6 },
  { name: 'SOLENT SPIRIT', type: 'Sailing', range: 1.2, cpa: 0.6, speed: 5.1 },
  { name: 'NORDIC BREEZE', type: 'Cargo', range: 4.8, cpa: 2.1, speed: 10.4 },
  { name: 'SEAFARER', type: 'Sailing', range: 3.1, cpa: 1.4, speed: 6.2 },
];
const rails = [{ name: 'Watchkeeper', node: 'Cubie A5E · Rail 1', watts: 10.2 }, { name: 'Display host', node: 'Zero · Rail 2', watts: 6.4 }, { name: 'Displays & audio', node: 'ZSUS × 2 · Rail 3', watts: 14.8 }];
const button = 'min-h-11 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]';

const seaMapUrl = 'https://map.openseamap.org/?googsrc=ai-uk&zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';
function Chart({ night, telemetryStatus }: { night: boolean; telemetryStatus: string }) {
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(false);
  return <div className={`flex h-full flex-col tabular-nums ${night ? 'bg-[#090A0D] text-[#F59E0B]' : 'bg-[#F8FAFC] text-[#0F172A]'}`}>
    <div className={`flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-1 ${night ? 'border-[#EF4444]' : 'border-[#0F172A]/25'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">OpenSeaMap · Solent</span>
        <span className={`rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide ${night ? 'border-[#F59E0B]/60 bg-[#160B0E] text-[#F59E0B]' : 'border-[#0F172A]/35 bg-[#F8FAFC] text-[#0F172A]'}`}>{night ? 'NIGHT WATCH · FILTERED' : 'DAYLIGHT COHESION · #F8FAFC'}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={`${button} border px-3 text-sm font-medium ${night ? 'border-[#F59E0B]/60 bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A]/35 bg-[#F8FAFC] text-[#0F172A]'}`} onClick={() => { setAttempt(attempt + 1); setHidden(false); }}>Reload map</button>
        <a className={`${button} inline-flex items-center border px-3 text-sm font-medium underline ${night ? 'border-[#F59E0B]/60 bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A]/35 bg-[#F8FAFC] text-[#0F172A]'}`} href={seaMapUrl} target="_blank" rel="noopener noreferrer">Open full map ↗</a>
      </div>
    </div>
    <div className={`relative min-h-0 flex-1 ${night ? 'bg-[#090A0D]' : 'bg-[#F8FAFC]'}`}>
      {hidden ? <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center"><Icon name="screen" className="h-9 w-9"/><p className="text-sm font-medium">External daylight map hidden for night watch.</p><button className={`${button} border px-4 text-sm font-bold ${night ? 'border-[#F59E0B] bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A]'}`} onClick={() => setHidden(false)}>Show original map</button></div> :
        <iframe key={attempt} src={seaMapUrl} title="OpenSeaMap interactive nautical map — Solent, UK" className={`h-full w-full border-0 transition-[filter,opacity] duration-200 ${night ? 'bg-[#090A0D] opacity-85 brightness-50 contrast-125 sepia hue-rotate-[-18deg] saturate-150' : 'bg-[#F8FAFC]'}`} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}
    </div>
    {night && <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#EF4444] bg-[#090A0D] px-3 py-1"><p className="text-sm font-medium text-[#F59E0B]">External map night-filtered; toggle to hide or view raw tiles.</p><button aria-pressed={hidden} className={`${button} border border-[#F59E0B] bg-[#090A0D] px-3 text-sm font-bold text-[#F59E0B]`} onClick={() => setHidden(!hidden)}>{hidden ? 'Show map' : 'Hide bright map'}</button></div>}
    <p className={`shrink-0 border-t px-3 py-2 text-sm font-medium leading-5 ${night ? 'border-[#EF4444] bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A]/25 bg-[#F8FAFC] text-[#0F172A]'}`}>Online OpenSeaMap / OpenStreetMap contributors · Not for navigation · {telemetryStatus}. Production: OpenCPN + licensed oeSENC.</p>
  </div>;
}

function CpaPlot({ night }: { night: boolean }) {
  const sorted = [...targets].sort((a, b) => a.cpa - b.cpa);
  const radius = 110;
  const scale = Math.ceil(Math.max(...targets.map(t => t.range)));
  return <div className={`grid h-full grid-cols-[1fr_1.1fr] items-center gap-2 overflow-auto p-3 tabular-nums ${night ? 'bg-[#090A0D] text-[#F59E0B]' : 'bg-[#F8FAFC] text-[#0F172A]'}`}>
    <svg viewBox="0 0 290 290" className="w-full" role="img" aria-label={`Simulated relative target plot, range ${scale} nautical miles; nearest CPA 0.6 nautical miles. Targets with CPA under 1.0 nm are highlighted.`}>
      {[1, 2, 3].map(n => <g key={n}><circle cx="145" cy="145" r={radius * n / 3} fill="none" stroke={night ? '#F59E0B' : '#0F172A'} strokeOpacity={night ? '0.45' : '0.35'} strokeDasharray="3 4" /><text x="150" y={145 - radius * n / 3 + 14} fill={night ? '#F59E0B' : '#0F172A'} fontSize="12" fontWeight="600">{(scale * n / 3).toFixed(1)} nm</text></g>)}
      <path d="M145 25v240 M25 145h240" stroke={night ? '#F59E0B' : '#0F172A'} strokeOpacity={night ? '0.45' : '0.35'} />
      <text x="141" y="18" fontSize="12" fontWeight="700" fill={night ? '#F59E0B' : '#0F172A'}>N</text>
      {targets.map((t,i) => {
        const angle = (i * 95 + 35) * Math.PI / 180;
        const x = 145 + Math.sin(angle) * t.range / scale * radius;
        const y = 145 - Math.cos(angle) * t.range / scale * radius;
        const cpaX = 145 + (x - 145) * t.cpa / t.range;
        const cpaY = 145 + (y - 145) * t.cpa / t.range;
        const tightCpa = t.cpa < 1.0;
        const accent = tightCpa ? '#EF4444' : (night ? '#F59E0B' : '#0F172A');
        return <g key={t.name}>
          <path d={`M${x} ${y}L${cpaX} ${cpaY}`} stroke={accent} strokeWidth={tightCpa ? '2.5' : '1.4'} strokeDasharray={tightCpa ? undefined : '4 3'} />
          {tightCpa && <circle cx={cpaX} cy={cpaY} r="4" fill="none" stroke="#EF4444" strokeWidth="1.8" />}
          <path d={`M${x} ${y - (tightCpa ? 8 : 6)}l${tightCpa ? 7 : 6} ${tightCpa ? 14 : 11}h-${tightCpa ? 14 : 12}Z`} fill={accent} />
          <text x={x + 8} y={y + 4} fontSize="12" fontWeight={tightCpa ? '800' : '600'} fill={accent}>{i+1}{tightCpa ? '!' : ''}</text>
        </g>;
      })}
      <path d="M145 136l6 17-6-4-6 4Z" fill={night ? '#F59E0B' : '#0F172A'}/><text x="74" y="282" fontSize="12" fontWeight="700" fill={night ? '#F59E0B' : '#0F172A'}>Relative target plot (! = CPA &lt; 1 nm)</text>
    </svg>
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-1">
        <h3 className="text-sm font-bold">Closest vessels</h3>
        <span className="rounded border border-[#EF4444] px-1.5 py-0.5 text-[10px] font-bold text-[#EF4444]">CPA &lt; 1.0 NM FLAGGED</span>
      </div>
      {sorted.map(t => {
        const tightCpa = t.cpa < 1.0;
        const idx = targets.indexOf(t) + 1;
        return <div key={t.name} className={`border-b py-2 ${tightCpa ? 'border-[#EF4444]' : night ? 'border-[#F59E0B]/40' : 'border-[#0F172A]/25'}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`truncate text-xs ${tightCpa ? 'font-extrabold' : 'font-semibold'}`}>{idx} · {t.name}</span>
            {tightCpa && <span className="shrink-0 rounded bg-[#EF4444] px-1.5 py-0.5 text-[10px] font-bold text-[#090A0D]">CPA &lt; 1.0</span>}
          </div>
          <div className={`mt-1 text-xs ${tightCpa ? 'font-bold text-[#EF4444]' : 'font-medium'}`}>{t.range.toFixed(1)} nm · CPA {t.cpa.toFixed(1)} nm · {t.speed.toFixed(1)} kn</div>
        </div>;
      })}
      <p className="mt-2 text-xs font-medium">AIS-catcher -x · Simulated UDP feed</p>
    </div>
  </div>;
}

function App() {
  const [nav, setNav] = useState('Overview');
  const [secondary, setSecondary] = useState('AIS traffic');
  const [docked, setDocked] = useState(false);
  const [theme, setTheme] = useState<'Day' | 'Night Dim' | 'Alert Wake'>('Day');
  const [staleFeed, setStaleFeed] = useState(false);
  const night = theme === 'Night Dim';
  const alertWake = theme === 'Alert Wake';
  const telemetryStatus = staleFeed ? 'STALE WATCHDOG · NO LIVE FEED' : 'UDP NMEA · SIMULATED / NO LIVE FEED';
  const cycleTheme = () => {
    if (theme === 'Night Dim') setPlaying(false);
    setTheme(theme === 'Day' ? 'Night Dim' : theme === 'Night Dim' ? 'Alert Wake' : 'Day');
  };
  const [alert, setAlert] = useState('Normal');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialPage, setDialPage] = useState(0);
  const paperPages = ['OVERVIEW', 'POWER', 'WEATHER', 'WATCHKEEPER', 'ALERTS'];
  const monitorPalette = `tabular-nums [&_.text-xl]:font-bold [&_.text-lg]:font-bold
    [&_div]:!bg-[var(--surface)] [&_div]:!text-[var(--ink)]
    [&_span]:!bg-transparent [&_span]:!text-[var(--ink)]
    [&_button]:!bg-[var(--surface)] [&_button]:!text-[var(--ink)]
    [&_p:not([role=alert])]:!text-[var(--ink)]
    [&_*]:!border-[var(--line)] [&_button[aria-selected=true]]:!border-b-[3px]
    ${night
      ? 'border-[#EF4444] bg-[#090A0D] text-[#F59E0B] [--surface:#090A0D] [--sea:#090A0D] [--land:#160B0E] [--ink:#F59E0B] [--line:#EF4444]'
      : 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A] [--surface:#F8FAFC] [--sea:#F8FAFC] [--land:#E2E8F0] [--ink:#0F172A] [--line:#0F172A]'}
    ${alertWake ? 'ring-4 ring-[#EF4444]' : ''}`;
  const [page, setPage] = useState(0);
  const [brightness, setBrightness] = useState(75);
  const [notice, setNotice] = useState('');
  const [playing, setPlaying] = useState(false);
  const [refresh, setRefresh] = useState('14:32:08');
  const total = rails.reduce((n, r) => n + r.watts, 0);
  const tabs = docked ? ['3A · Games', '3B · Media', '3C · Desktop'] : ['AIS traffic', '2A · Instruments', '2B · Weather / MSI', 'Media'];
  const notify = (message: string) => setNotice(message);
  const changeMode = () => {
    setDocked(!docked); setSecondary(!docked ? '3A · Games' : 'AIS traffic');
    notify(!docked ? 'Docked preview selected. Real hardware requires a clean Piccolo-2go reboot; no boot commands were sent.' : 'Transit preview selected. Games and desktop are locked. No hardware commands were sent.');
  };
  const focused = nav === 'Displays';
  const cardSurface = night ? 'border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A]/25 bg-[#F8FAFC] text-[#0F172A]';
  return <div className={`min-h-screen overflow-x-hidden font-sans tabular-nums ${night ? 'bg-[#090A0D] text-[#F59E0B]' : 'bg-[#F8FAFC] text-[#0F172A]'}`}>
    <svg width="0" height="0" aria-hidden="true" className="absolute"><defs><filter id="epaper-1bit" colorInterpolationFilters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="discrete" tableValues="0 1"/><feFuncG type="discrete" tableValues="0 1"/><feFuncB type="discrete" tableValues="0 1"/></feComponentTransfer></filter></defs></svg>
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[216px] flex-col bg-[#090A0D] text-[#F59E0B] border-r border-[#F59E0B]/30 lg:flex">
      <div className="flex h-24 items-center gap-3 px-6"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#18140C] text-[#F59E0B]"><Icon name="waves" /></div><div className="text-xl font-semibold tracking-tight text-[#F8FAFC]">piccolo<span className="text-[#F59E0B]">–ax</span><div className="mt-1 text-xs font-normal tracking-[.2em] text-[#F59E0B]">MARINE-LITE</div></div></div>
      <div className="px-6 pb-4 pt-7 text-xs font-semibold tracking-[.16em] text-[#F59E0B]">WORKSPACE</div>
      <nav className="space-y-2 px-3">{(['Overview', 'Displays', 'E-paper', 'Power & system', 'Settings'] as const).map((item,i) => <button key={item} onClick={() => setNav(item)} aria-current={nav === item ? 'page' : undefined} className={`${button} flex w-full items-center gap-3 px-4 text-left text-sm font-medium ${nav === item ? 'bg-[#261B0A] text-[#F8FAFC]' : 'text-[#F59E0B] hover:bg-[#16120B]'}`}><Icon name={(['grid','screen','paper','power','settings'] as IconName[])[i]} />{item}{nav === item && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />}</button>)}</nav>
      <div className="mx-5 mt-auto mb-5 rounded-xl border border-[#F59E0B]/40 p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]"><span className="h-2 w-2 rounded-full bg-[#F59E0B]" />Watchkeeper independent</div><p className="text-xs leading-5 text-[#F59E0B]">Cubie A5E stays on watch.<br/>One-way data. No handshakes.</p><div className="mt-4 border-t border-[#F59E0B]/30 pt-3 font-mono text-xs text-[#F8FAFC]">PICCOLO-2GO / v1.2</div></div>
      <div className="flex items-center gap-3 border-t border-[#F59E0B]/30 px-6 py-5"><Icon name="anchor" /><div className="text-sm font-semibold text-[#F8FAFC]">S/Y Solstice<div className="mt-1 text-xs font-normal text-[#F59E0B]">Bavaria 38 Cruiser</div></div></div>
    </aside>
    <div className="lg:ml-[216px]">
      <header className={`flex min-h-20 flex-wrap items-center justify-between gap-3 border-b px-5 py-4 md:px-8 ${night ? 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A]/20 bg-[#F8FAFC] text-[#0F172A]'}`}>
        <div className="flex items-center gap-3 text-sm font-medium"><span>Workspace</span><span>/</span><span className="font-bold">{nav}</span></div>
        <div className="flex flex-wrap items-center gap-3"><span className="hidden items-center gap-2 text-xs font-semibold md:flex"><span className="h-2 w-2 rounded-full bg-[#EF4444]" />DEMO SYSTEM</span><span className="font-mono text-sm font-semibold">14:32 UTC</span><button aria-label={`Display theme: ${theme}. Switch to ${theme === 'Day' ? 'Night Dim' : theme === 'Night Dim' ? 'Alert Wake' : 'Day'}`} className={`${button} flex items-center gap-2 border px-3 text-sm font-semibold ${alertWake ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]' : night ? 'border-[#F59E0B] bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A]'}`} onClick={cycleTheme}><Icon name="sun" />{theme}</button><button aria-label="View system advisories" className={`${button} relative px-3`} onClick={() => notify('Simulated status only. AIS is a supplemental aid; maintain a proper lookout.')}><Icon name="bell"/></button><div className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold ${night ? 'border-[#F59E0B] bg-[#18140C] text-[#F59E0B]' : 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A]'}`}>AX</div></div>
      </header>
      <main className="mx-auto max-w-[1600px] p-5 md:p-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[.16em]"><span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />YOUR ONBOARD WORKSPACE</div><h1 className="text-3xl font-bold tracking-tight">{nav === 'Overview' ? 'A clear view. A quieter passage.' : nav === 'Displays' ? 'Two displays. One clear focus.' : nav === 'E-paper' ? 'The essentials, always in sight.' : nav === 'Settings' ? 'Your onboard preferences.' : 'Every watt accounted for.'}</h1><p className="mt-2 text-sm font-medium">Two cabin displays. One exterior repeater. Everything in its place.</p></div><div className={`flex rounded-xl border p-1 ${night ? 'border-[#F59E0B]/50 bg-[#090A0D]' : 'border-[#0F172A]/25 bg-[#F8FAFC]'}`}>{['Transit', 'Docked · Mode 3'].map((v,i) => <button key={v} aria-pressed={docked === !!i} onClick={() => { if(docked !== !!i) changeMode(); }} className={`${button} px-4 text-sm font-semibold ${docked === !!i ? (night ? 'bg-[#F59E0B] text-[#090A0D]' : 'bg-[#0F172A] text-[#F8FAFC]') : ''}`}>{i === 0 ? '↗ ' : '⚓ '}{v}</button>)}</div></div>
        <nav className="mb-5 flex gap-2 overflow-x-auto lg:hidden">{['Overview','Displays','E-paper','Power & system','Settings'].map(v => <button className={`${button} shrink-0 border px-3 text-sm font-semibold ${nav === v ? (night ? 'bg-[#F59E0B] text-[#090A0D]' : 'bg-[#0F172A] text-[#F8FAFC]') : ''}`} onClick={() => setNav(v)} key={v}>{v}</button>)}</nav>
        {notice && <div role="status" className={`mb-5 flex items-center gap-3 rounded-xl border p-4 text-sm font-medium ${night ? 'border-[#F59E0B] bg-[#18140C] text-[#F59E0B]' : 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A]'}`}><Icon name="check" /><span className="flex-1">{notice}</span><button className={`${button} px-3`} aria-label="Dismiss notification" onClick={() => setNotice('')}><Icon name="close" /></button></div>}
        {(nav === 'Overview' || focused) && <>
          <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[{ label: 'DISPLAY NETWORK', value: '3 devices', detail: '2 cabin · 1 exterior', icon: 'screen' }, { label: 'OPERATING MODE', value: docked ? 'Docked' : 'Transit', detail: docked ? 'Clean Piccolo-2go preview' : 'Navigation-first workspace', icon: 'anchor' }, { label: 'STACK POWER', value: `${total.toFixed(1)} W`, detail: '3 isolated buck rails', icon: 'power' }, { label: 'WATCHKEEPER', value: 'On watch', detail: 'Cubie A5E · independent', icon: 'waves' }].map((s,i) => <div key={s.label} className={`rounded-xl border p-5 ${cardSurface}`}><div className="flex items-center justify-between text-xs font-bold tracking-wider">{s.label}<Icon name={s.icon as IconName} className="h-4 w-4" /></div><div className="mt-3 text-2xl font-bold tracking-tight">{s.value}{i === 3 && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-[#EF4444]" />}</div><div className="mt-1 text-xs font-medium">{s.detail}</div></div>)}
          </section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Cabin displays <span className={`ml-2 rounded border px-2 py-1 text-xs font-semibold ${night ? 'border-[#F59E0B]/50' : 'border-[#0F172A]/30'}`}>2 × ZSUS 10.5″</span></h2><span className="flex items-center gap-2 text-xs font-semibold"><Icon name="screen" className="h-4 w-4" />1920 × 1280 · 15:10 · Dry cabin only</span></div>
          <section className="grid gap-5 xl:grid-cols-2">
            {[false,true].map(second => <article key={String(second)} className={`min-w-0 overflow-hidden rounded-xl border ${monitorPalette}`}>
              {alertWake && <p role="alert" className="border-y-4 border-[#F59E0B] bg-[#090A0D] px-4 py-3 text-sm font-bold tracking-wide text-[#EF4444]">## PRIORITY ALERT · SIMULATION · ALERT WAKE ~16–18 W · MEDIA SUSPENDED ##</p>}
              {night && <p className="px-4 pt-3 text-xs font-bold tracking-wide text-[#EF4444]">NIGHT DIM · ~6–8 W TARGET · SIMULATED DISPLAY STATE</p>}
              <div className="flex items-center justify-between p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg border"><Icon name="screen" className="h-4 w-4" /></span><div className="text-sm font-bold">Monitor {second ? '02' : '01'}<div className="mt-0.5 text-xs font-medium">{second ? 'Secondary · Single-focus switcher' : 'Primary · Dedicated chartplotter'}</div></div></div><span className="rounded-full border px-2.5 py-1 text-xs font-bold">● Online</span></div>
              <div className="flex h-12 items-center gap-2 overflow-x-auto border-y px-4">{second ? <div role="tablist" aria-label="Secondary display view" className="flex h-full gap-4">{tabs.map(t => <button role="tab" aria-selected={secondary === t} className={`${button} shrink-0 rounded-none border-b-2 text-xs ${secondary === t ? 'border-b-[3px] font-bold' : 'border-transparent font-medium'}`} key={t} onClick={() => setSecondary(t)}>{t}</button>)}</div> : <><span className="h-2 w-2 rounded-full bg-[#EF4444]"/><span className="text-xs font-bold">{docked ? 'Docked · clean boot required' : 'OpenSeaMap'}</span><span className="ml-auto rounded border px-2 py-1 text-xs font-semibold">Online map · Temporary source</span></>}</div>
              <div className="relative h-[490px] sm:h-[460px]">
                {second && secondary === 'AIS traffic' ? <CpaPlot night={night} /> : !second && !docked ? <Chart night={night} telemetryStatus={telemetryStatus} /> :
                  <div className={`flex h-full flex-col items-center justify-center gap-4 overflow-auto p-5 ${night ? 'bg-[#090A0D] text-[#F59E0B]' : 'bg-[#F8FAFC] text-[#0F172A]'}`}><h3 className="text-xl font-bold">{!second ? 'Navigation safely set aside' : secondary}</h3>{!second ? <p className="max-w-xs text-center text-sm font-medium">Clean Docked Mode 3 preview. The independent watchkeeper remains on duty.</p> : secondary === '2A · Instruments' ? <><div className="grid w-full grid-cols-3 gap-4 text-center">{[['Depth','12.4 m'],['Wind','14.2 kn'],['Heading','264°'],['Battery','13.3 V'],['Charge','84%'],['RO tank','78%']].map(([k,v]) => <div key={k}><div className="text-sm font-semibold">{k}</div><div className="mt-1 text-lg font-bold">{v}</div></div>)}</div><p className="text-center text-sm font-semibold">Steering · WINDVANE 0 W<br/>Pypilot standby · Solar 126 W · Compressor hold OFF<br/><span className="text-xs font-bold">{telemetryStatus}</span></p></> : secondary === '2B · Weather / MSI' ? <p className="max-w-sm text-center text-sm font-semibold leading-7">Solent · SW 3–4 · Sea slight<br/>Visibility good · NAVTEX 518 / 490 kHz<br/>HF Weatherfax / RTTY · HMCG MSI<br/>Starlink OFF · On demand only<br/>Simulated forecast · {telemetryStatus}.</p> : secondary.includes('Media') ? <><p className="text-sm font-semibold">Single-app · flac_ax · DAC exclusive</p><button disabled={alertWake} className={`${button} border px-6 text-sm font-bold disabled:cursor-not-allowed`} onClick={() => setPlaying(!playing)}>{alertWake ? 'Priority alert · Playback suspended' : playing ? 'Pause playback preview' : 'Play audio preview'}</button></> : <><p className="text-center text-sm font-semibold">{secondary.includes('Games') ? 'Piccolo-2go · FBNeo · BlastEm · Cannonball' : 'Light desktop · Notes · Files · Documents'}</p><button className={`${button} border px-5 text-sm font-bold`} onClick={() => notify('Launcher preview only. Native applications require the Zero hardware runtime.')}>Open launcher preview</button></>}</div>}
              </div>
              <div className="grid grid-cols-3 divide-x border-t py-3">{(second ? [['TARGETS',String(targets.length),'demo'],['NEAREST CPA',Math.min(...targets.map(t => t.cpa)).toFixed(1),'nm · <1.0 alert'],['SOURCE','UDP',staleFeed ? 'stale' : 'simulated']] : [['SOG','—',staleFeed ? 'stale feed' : 'no feed'],['COG','—',staleFeed ? 'stale feed' : 'no feed'],['NEXT WAYPOINT','—','not set']]).map(([k,v,u]) => <div key={k} className="px-4"><div className="text-xs font-bold tracking-wide">{k}</div><div className="mt-1 text-xl font-bold">{v} <span className={`text-xs font-semibold ${v === '—' || staleFeed ? 'text-[#EF4444]' : ''}`}>{u}</span></div></div>)}</div>
              <div className="flex items-center justify-between gap-2 border-t px-4 py-2 text-xs font-semibold"><span className="flex items-center gap-2"><Icon name={second ? 'check' : 'anchor'} className="h-3.5 w-3.5"/>{second ? `${telemetryStatus} · ${docked ? 'Docked 3A/3B/3C' : 'Games/desktop locked'}` : `${telemetryStatus} · oeSENC pending`}</span><button aria-label={`Focus monitor ${second ? '2' : '1'}`} className={`${button} px-2`} onClick={() => { setNav('Displays'); notify(`Monitor ${second ? '02 · simulated AIS' : '01 · external OpenSeaMap'} selected. ${telemetryStatus}.`); }}><Icon name="expand" className="h-4 w-4" /></button></div>
            </article>)}
          </section>
        </>}
        {(nav === 'Overview' || nav === 'E-paper') && <section className="mt-7 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
          <article className={`rounded-xl border p-5 ${cardSurface}`}><div className="mb-5 flex items-start justify-between"><div><h2 className="flex items-center gap-2 text-base font-bold"><Icon name="paper" className="h-4 w-4"/>Exterior e-paper</h2><p className="mt-1 text-xs font-medium">CrowPanel 5.79″ · 792 × 272 · Junction-box mounted</p></div><span className="rounded-full border px-2 py-1 text-xs font-bold">● Online</span></div>
            <div className="rounded-xl bg-[#000000] p-2.5"><div style={{ filter: 'url(#epaper-1bit)' }} className="rounded-md bg-[#F5F5F0] px-4 py-3 font-mono text-[#000000] antialiased [color-scheme:light] [&_*]:!border-[#000000] [&_*]:!divide-[#000000]">
              <div className="flex flex-wrap justify-between gap-2 border-b-2 pb-2 text-xs font-bold"><span>SOLSTICE / {page}: {paperPages[page]}</span><span>{docked ? 'DOCKED' : 'TRANSIT'} · 14:32 UTC</span></div>
              <div role="status" className={`mt-2 border px-2 py-2 text-sm font-bold ${alert === 'High-Urgency' ? 'bg-[#000000] text-[#F5F5F0]' : ''}`}>{alert === 'High-Urgency' ? '## COLLISION CPA · CHECK TRAFFIC ##' : alert === 'Watch-Zone' ? '[o ◎ WATCH-ZONE · TARGET NEARBY]' : 'NORMAL · NO ACTIVE ALERT'}</div>
              {menuOpen ? <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">{paperPages.map((p,i) => <button key={p} aria-pressed={dialPage === i} className={`${button} px-3 text-left text-sm font-bold ${dialPage === i ? 'bg-[#000000] text-[#F59E0B]' : ''}`} onClick={() => setDialPage(i)}>{i}: {p}{dialPage === i ? ' ←' : ''}</button>)}</div> : page === 0 ?
                <div className="grid grid-cols-1 divide-y py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0">{[
                  ['TRAFFIC / ALERT', `${targets.length} TARGETS`, alert === 'Normal' ? 'NO ALERT' : alert === 'Watch-Zone' ? '[o ◎ WATCH]' : '## URGENT ##'],
                  ['POWER & WATER', '13.3V 84%', 'RO 78%'],
                  ['SYSTEM / STEERING', 'CUBIE OK', 'WINDVANE 0W'],
                ].map(([label,first,second]) => <div key={label} className="min-w-0 px-2 py-2"><div className="text-xs font-bold">{label}</div><div className="mt-3 text-sm font-bold">{first}</div><div className="mt-2 text-sm font-bold">{second}</div></div>)}</div> :
                <div className="grid grid-cols-3 gap-3 py-4">{(page === 1 ? [['BATTERY','84','%'],['BUS','13.3','V'],['RO','78','%']] : page === 2 ? [['WIND','14.2','kn'],['DIR','SW',''],['SEA','SLIGHT','']] : page === 3 ? [['GNSS','1','s'],['NAV','1','s'],['AIS','12','s']] : [['CRITICAL',alert === 'High-Urgency' ? '1' : '0',''],['CAUTION',alert === 'Watch-Zone' ? '1' : '0',''],['ADVISORY','1','']]).map(([k,v,u]) => <div key={k}><div className="text-xs font-bold">{k}</div><div className="mt-1 text-xl font-bold">{v}<span className="ml-1 text-sm font-semibold">{u}</span></div></div>)}</div>}
              <div className="flex flex-wrap justify-between gap-2 border-t pt-2 text-xs font-bold"><span>{menuOpen ? 'DIAL: SELECT · PUSH: OPEN' : 'WATCHKEEPER OK'}</span><span>{page + 1}/5 · SIMULATED</span></div>
            </div></div>
            <div className="mt-3 flex items-center justify-between text-xs font-semibold"><span>Last refresh {refresh} · Low-power B/W</span><div className="flex items-center gap-1"><button className={`${button} px-3`} aria-label="Previous e-paper page" onClick={() => setPage((page + 4) % 5)}>←</button>{Array.from({length:5},(_,i) => <button key={i} aria-label={`E-paper page ${i + 1}`} aria-pressed={page === i} onClick={() => setPage(i)} className={`${button} flex w-5 items-center justify-center`}><span className={`h-1.5 w-1.5 rounded-full ${page === i ? (night ? 'bg-[#F59E0B]' : 'bg-[#0F172A]') : 'bg-[#EF4444]/40'}`} /></button>)}<button className={`${button} px-3`} aria-label="Next e-paper page" onClick={() => setPage((page + 1) % 5)}>→</button></div></div>
          </article>
          {nav === 'E-paper' ? <article className={`rounded-xl border p-5 ${cardSurface}`}>
            <h2 className="text-base font-bold">CrowPanel 5.79″ controls</h2><p className="mt-2 text-sm font-medium">Physical input simulator · Menu / Dial / Exit</p>
            <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#090A0D] p-4 text-[#F59E0B]">
              <button className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`} onClick={() => { setMenuOpen(true); setDialPage(page); }}>Menu</button>
              <div className="grid grid-cols-1 gap-2"><button aria-label="Dial Up" className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`} onClick={() => menuOpen ? setDialPage((dialPage + 4) % 5) : setPage((page + 4) % 5)}>↑ Dial Up</button><button aria-label="Dial Push" className={`${button} min-h-14 rounded-full border-2 border-[#EF4444] bg-[#160B0E] px-5 text-sm font-bold text-[#F59E0B]`} onClick={() => { if(menuOpen) { setPage(dialPage); setMenuOpen(false); } else { setDialPage(page); setMenuOpen(true); } }}>Dial Push</button><button aria-label="Dial Down" className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`} onClick={() => menuOpen ? setDialPage((dialPage + 1) % 5) : setPage((page + 1) % 5)}>↓ Dial Down</button></div>
              <button className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`} onClick={() => { setMenuOpen(false); setPage(0); }}>Exit</button>
            </div>
            <p className="text-sm font-medium">Turn to browse. Push to open. Exit returns to 0: OVERVIEW. These controls never acknowledge or clear an active alert.</p>
            <fieldset className="mt-5 border-t pt-4"><legend className="text-sm font-bold">Alert State</legend><div className="mt-2 flex flex-wrap gap-2">{['Normal','Watch-Zone','High-Urgency'].map(state => <button key={state} aria-pressed={alert === state} className={`${button} border px-3 text-sm font-bold ${alert === state ? (night ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]' : 'border-[#0F172A] bg-[#0F172A] text-[#F8FAFC]') : ''}`} onClick={() => setAlert(state)}>{state}</button>)}</div><p className="mt-3 text-sm font-medium">Watch-Zone: [o ◎ ...] · High-Urgency: inverted ## ... ## banner. B/W e-paper remains independent of cabin themes.</p></fieldset>
          </article> : <article className={`rounded-xl border p-5 ${cardSurface}`}><h2 className="text-base font-bold">Built for the passage</h2><p className="mt-1 text-sm font-medium">Small footprint. Clear boundaries. No subscriptions.</p><div className="mt-5 space-y-5">{[['One-way, by design','Cubie → Zero · Atomic UDP · No return handshake'],['Independent power rails','Watchkeeper, host and displays stay isolated'],['Charts that stay yours','Mandatory oeSENC · £20–£35 / region · Never expire']].map(([title,desc]) => <div key={title} className="flex gap-3"><span className="mt-0.5"><Icon name="check" className="h-4 w-4"/></span><div className="text-sm font-bold">{title}<p className="mt-1 text-sm font-medium leading-5">{desc}</p></div></div>)}</div><div className="mt-5 flex items-center justify-between border-t pt-4"><span className="text-sm font-semibold">Complete display stack</span><span className="text-lg font-bold">£300–£420 <span className="text-xs font-semibold">est.</span></span></div></article>}
        </section>}
        {nav === 'Power & system' && <section className="grid gap-5 md:grid-cols-2">{rails.map(r => <article key={r.name} className={`rounded-xl border p-6 ${cardSurface}`}><Icon name="power"/><h2 className="mt-4 text-lg font-bold">{r.name}</h2><p className="mt-1 text-sm font-medium">{r.node}</p><div className="my-5 text-4xl font-bold">{r.watts} <span className="text-sm font-semibold">W / 25 W capacity</span></div><div className={`h-2 overflow-hidden rounded-full border ${night ? 'border-[#F59E0B]/40 bg-[#090A0D]' : 'border-[#0F172A]/25 bg-[#F8FAFC]'}`}><div className={`h-full ${night ? 'bg-[#F59E0B]' : 'bg-[#0F172A]'}`} style={{width:`${r.watts / 25 * 100}%`}} /></div><p className="mt-4 text-sm font-semibold">12.8 V → 5.0 V · 5 A · Isolated feed</p></article>)}<article className={`rounded-xl border p-6 ${cardSurface}`}><h2 className="text-lg font-bold">Starlink · On demand only</h2><div className="my-5 text-4xl font-bold">0 <span className="text-sm font-semibold">W · OFF</span></div><p className="text-sm font-medium leading-6">Switched 12.8 V → 57 V rail. This preview does not energize hardware. Watchkeeper operation is independent of connectivity.</p><button className={`${button} mt-5 border px-4 text-sm font-bold ${night ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]' : 'border-[#0F172A] bg-[#0F172A] text-[#F8FAFC]'}`} onClick={() => notify('Connectivity request simulated. Starlink hardware remains unconnected and OFF.')}>Preview connectivity request</button></article></section>}
        {nav === 'Settings' && <section className={`max-w-2xl space-y-6 rounded-xl border p-6 ${cardSurface}`}>
          <h2 className="text-lg font-bold">Display preferences</h2>
          <label className="block text-sm font-bold" htmlFor="brightness">Preview brightness · {brightness}%</label>
          <input id="brightness" aria-label="Preview brightness" className={`min-h-11 w-full focus-visible:outline-2 focus-visible:outline-offset-4 ${night ? 'accent-[#F59E0B]' : 'accent-[#0F172A]'}`} type="range" min="20" max="100" value={brightness} onChange={e => setBrightness(Number(e.target.value))}/>
          <button aria-pressed={alertWake} className={`${button} flex w-full items-center justify-center gap-3 border-2 px-4 py-4 text-sm font-bold ${alertWake ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]' : night ? 'border-[#F59E0B] bg-[#090A0D] text-[#F59E0B]' : 'border-[#0F172A] bg-[#0F172A] text-[#F8FAFC]'}`} onClick={() => { setPlaying(false); setTheme('Alert Wake'); notify('Alert Wake simulated across both monitors. Full-contrast priority framing enabled; media suspended.'); }}><Icon name="bell"/>Simulate Alert Wake (~16–18 W)</button>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Display palette">{(['Day','Night Dim','Alert Wake'] as const).map(t => <button key={t} aria-pressed={theme === t} className={`${button} border px-4 text-sm font-bold ${theme === t ? (night ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]' : 'border-[#0F172A] bg-[#0F172A] text-[#F8FAFC]') : ''}`} onClick={() => { setTheme(t); if(t === 'Alert Wake') setPlaying(false); }}>{t}</button>)}</div>
          <button aria-pressed={staleFeed} className={`${button} border px-4 text-sm font-bold ${staleFeed ? 'border-[#EF4444] bg-[#EF4444] text-[#090A0D]' : ''}`} onClick={() => { const next = !staleFeed; setStaleFeed(next); notify(next ? 'Simulated UDP NMEA watchdog stale state enabled (no live feed).' : 'Simulated UDP NMEA feed state restored to normal preview.'); }}>{staleFeed ? 'Restore simulated UDP feed status' : 'Simulate stale UDP watchdog'}</button>
          <p className="text-sm font-medium leading-6">Night Dim targets ~6–8 W; Alert Wake targets ~16–18 W. These are illustrative display-state budgets, not measured consumption. Brightness is preview-only; no hardware commands are sent.</p>
          <p className="text-sm font-medium leading-6">E-paper stays independent: fixed black-and-white output with binary pixel thresholding. Hardware brightness, audio preemption and sensor feeds require native integration.</p>
        </section>}
        {nav === 'E-paper' && <button className={`${button} mt-5 border px-5 text-sm font-bold ${night ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]' : 'border-[#0F172A] bg-[#0F172A] text-[#F8FAFC]'}`} onClick={() => { setRefresh(new Date().toISOString().slice(11,19)); notify('E-paper preview refreshed locally. No device is connected.'); }}>Refresh e-paper preview</button>}
        <footer className="mt-7 flex flex-wrap justify-between gap-3 border-t pt-5 text-xs font-semibold"><span>Local interface preview · Illustrative data · Not for navigation</span><span>Designed to stay on watch. Not in your way.</span></footer>
      </main>
    </div>
  </div>;
}
export default App;
