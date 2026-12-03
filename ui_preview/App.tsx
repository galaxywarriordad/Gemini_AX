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
const button = 'min-h-11 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600';

const seaMapUrl = 'https://map.openseamap.org/?googsrc=ai-uk&zoom=12&lat=50.74&lon=-1.38&layers=BFTFFFTFFTF0FFFFFFFF';
function Chart({ night }: { night: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(false);
  return <div className="flex h-full flex-col">
    <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-1">
      <span className="text-sm font-semibold">OpenSeaMap · Solent</span>
      <div className="flex flex-wrap gap-2">
        <button className={`${button} border px-3 text-sm`} onClick={() => { setAttempt(attempt + 1); setHidden(false); }}>Reload map</button>
        <a className={`${button} inline-flex items-center border px-3 text-sm underline`} href={seaMapUrl} target="_blank" rel="noopener noreferrer">Open full map ↗</a>
      </div>
    </div>
    <div className="relative min-h-0 flex-1">
      {hidden ? <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center"><Icon name="screen" className="h-9 w-9"/><p className="text-sm">External daylight map hidden for night watch.</p><button className={`${button} border px-4 text-sm`} onClick={() => setHidden(false)}>Show original map</button></div> :
        <iframe key={attempt} src={seaMapUrl} title="OpenSeaMap interactive nautical map — Solent, UK" className="h-full w-full border-0 bg-white" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}
    </div>
    {night && <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-1"><p className="text-sm">External map retains its own daylight palette.</p><button aria-pressed={hidden} className={`${button} border px-3 text-sm`} onClick={() => setHidden(!hidden)}>{hidden ? 'Show map' : 'Hide bright map'}</button></div>}
    <p className="shrink-0 border-t px-3 py-2 text-sm leading-5">Online OpenSeaMap / OpenStreetMap contributors · Not for navigation. No vessel position, tide or depth feed is connected. If embedding is blocked, use “Open full map”. Production: OpenCPN + licensed oeSENC.</p>
  </div>;
}

function CpaPlot() {
  const sorted = [...targets].sort((a, b) => a.range - b.range);
  const radius = 110;
  const scale = Math.ceil(Math.max(...targets.map(t => t.range)));
  return <div className="grid h-full grid-cols-[1fr_1fr] items-center gap-2 overflow-auto bg-[#eef4f3] p-3 text-[#29474b]">
    <svg viewBox="0 0 290 290" className="w-full [&_text]:fill-[var(--ink)] [&_path[fill]]:fill-[var(--ink)] [&_path[stroke]]:stroke-[var(--line)] [&_circle]:stroke-[var(--line)]" role="img" aria-label={`Simulated relative target plot, range ${scale} nautical miles; nearest CPA 0.6 nautical miles. Bearings are illustrative.`}>
      {[1, 2, 3].map(n => <g key={n}><circle cx="145" cy="145" r={radius * n / 3} fill="none" stroke="#9ab6b5" strokeDasharray="3 4" /><text x="150" y={145 - radius * n / 3 + 14} fill="#365d60" fontSize="12">{(scale * n / 3).toFixed(1)} nm</text></g>)}
      <path d="M145 25v240 M25 145h240" stroke="#9ab6b5" />
      <text x="141" y="18" fontSize="12" fill="currentColor">N</text>
      {targets.map((t,i) => {
        const angle = (i * 95 + 35) * Math.PI / 180;
        const x = 145 + Math.sin(angle) * t.range / scale * radius;
        const y = 145 - Math.cos(angle) * t.range / scale * radius;
        return <g key={t.name}><path d={`M${x} ${y}L${145 + (x - 145) * t.cpa / t.range} ${145 + (y - 145) * t.cpa / t.range}`} stroke="#497d78" strokeDasharray="4 3" /><path d={`M${x} ${y-7}l6 12h-12Z`} fill="#17665c" /><text x={x + 8} y={y + 4} fontSize="12" fill="currentColor">{i+1}</text></g>;
      })}
      <path d="M145 136l6 17-6-4-6 4Z" fill="#103d42"/><text x="88" y="282" fontSize="12" fill="currentColor">Relative target plot</text>
    </svg>
    <div className="min-w-0"><h3 className="mb-2 text-sm font-semibold">Closest vessels</h3>{sorted.map(t => <div key={t.name} className="border-b border-[#c4d5d3] py-2"><div className="truncate text-xs font-semibold">{targets.indexOf(t)+1} · {t.name}</div><div className="mt-1 text-xs">{t.range.toFixed(1)} nm · CPA {t.cpa.toFixed(1)} nm</div></div>)}<p className="mt-2 text-xs">AIS-catcher -x · Simulated</p></div>
  </div>;
}

function App() {
  const [nav, setNav] = useState('Overview');
  const [secondary, setSecondary] = useState('AIS traffic');
  const [docked, setDocked] = useState(false);
  const [theme, setTheme] = useState<'Day' | 'Night Dim' | 'Alert Wake'>('Day');
  const night = theme === 'Night Dim';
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
      ? 'border-[#c7656c] bg-[#09090b] text-[#ffd18a] [--surface:#09090b] [--sea:#09090b] [--land:#21151b] [--ink:#ffd18a] [--line:#c7656c]'
      : 'border-slate-600 bg-[#fffef8] text-[#171b20] [--surface:#fffef8] [--sea:#f4f7f5] [--land:#e1e5d9] [--ink:#171b20] [--line:#536466]'}
    ${theme === 'Alert Wake' ? 'ring-4 ring-black' : ''}`;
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
  return <div className={`min-h-screen overflow-x-hidden font-sans ${night ? 'bg-[#09090b] text-[#ffd18a]' : 'bg-[#f5f6f8] text-[#20343c]'}`}>
    <svg width="0" height="0" aria-hidden="true" className="absolute"><defs><filter id="epaper-1bit" colorInterpolationFilters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="discrete" tableValues="0 1"/><feFuncG type="discrete" tableValues="0 1"/><feFuncB type="discrete" tableValues="0 1"/></feComponentTransfer></filter></defs></svg>
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[216px] flex-col bg-[#102a32] text-slate-300 lg:flex">
      <div className="flex h-24 items-center gap-3 px-6"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1c4248] text-[#89d8c9]"><Icon name="waves" /></div><div className="text-xl font-semibold tracking-tight text-white">piccolo<span className="text-[#82d0c0]">–ax</span><div className="mt-1 text-xs font-normal tracking-[.2em] text-slate-300">MARINE-LITE</div></div></div>
      <div className="px-6 pb-4 pt-7 text-xs tracking-[.16em]">WORKSPACE</div>
      <nav className="space-y-2 px-3">{(['Overview', 'Displays', 'E-paper', 'Power & system', 'Settings'] as const).map((item,i) => <button key={item} onClick={() => setNav(item)} aria-current={nav === item ? 'page' : undefined} className={`${button} flex w-full items-center gap-3 px-4 text-left text-sm ${nav === item ? 'bg-[#23444b] text-white' : 'hover:bg-[#1c3941]'}`}><Icon name={(['grid','screen','paper','power','settings'] as IconName[])[i]} />{item}{nav === item && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#7fd6be]" />}</button>)}</nav>
      <div className="mx-5 mt-auto mb-5 rounded-xl border border-[#355057] p-4"><div className="mb-3 flex items-center gap-2 text-sm text-white"><span className="h-2 w-2 rounded-full bg-[#8ad7bc]" />Watchkeeper independent</div><p className="text-xs leading-5">Cubie A5E stays on watch.<br/>One-way data. No handshakes.</p><div className="mt-4 border-t border-[#355057] pt-3 font-mono text-xs">PICCOLO-2GO / v1.2</div></div>
      <div className="flex items-center gap-3 border-t border-[#2d474e] px-6 py-5"><Icon name="anchor" /><div className="text-sm text-white">S/Y Solstice<div className="mt-1 text-xs text-slate-300">Bavaria 38 Cruiser</div></div></div>
    </aside>
    <div className="lg:ml-[216px]">
      <header className={`flex min-h-20 flex-wrap items-center justify-between gap-3 border-b px-5 py-4 md:px-8 ${night ? 'border-[#c7656c] bg-[#101014] [&_.text-slate-500]:text-[#ffd18a] [&_.text-teal-700]:text-[#ffd18a]' : 'border-[#e3e7e9] bg-white'}`}>
        <div className="flex items-center gap-3 text-sm"><span className="text-slate-500">Workspace</span><span className="text-slate-500">/</span><span className="font-medium">{nav}</span></div>
        <div className="flex flex-wrap items-center gap-3"><span className="hidden items-center gap-2 text-xs text-teal-700 md:flex"><span className="h-2 w-2 rounded-full bg-teal-600" />DEMO SYSTEM</span><span className="font-mono text-sm">14:32 UTC</span><button aria-label={`Display theme: ${theme}. Switch to ${theme === 'Day' ? 'Night Dim' : theme === 'Night Dim' ? 'Alert Wake' : 'Day'}`} className={`${button} flex items-center gap-2 border px-3 text-sm ${theme === 'Alert Wake' ? 'bg-red-800 text-white' : ''}`} onClick={cycleTheme}><Icon name="sun" />{theme}</button><button aria-label="View system advisories" className={`${button} relative px-3`} onClick={() => notify('Simulated status only. AIS is a supplemental aid; maintain a proper lookout.')}><Icon name="bell"/></button><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eaf0ed] text-xs font-semibold text-[#385b50]">AX</div></div>
      </header>
      <main className={`mx-auto max-w-[1600px] p-5 md:p-8 ${night ? '[&_.text-slate-500]:!text-[#ffd18a] [&_article]:!bg-[#101014] [&_article]:text-[#ffd18a] [&_article.text-slate-700]:text-[#ffd18a] [&_.text-teal-700]:!text-[#ffd18a] [&_.text-teal-600]:!text-[#ffd18a]' : '[&_.text-slate-500]:text-slate-700'}`}>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs font-medium tracking-[.16em] text-teal-700"><span className="h-1.5 w-1.5 rounded-full bg-teal-600" />YOUR ONBOARD WORKSPACE</div><h1 className="text-3xl font-semibold tracking-tight">{nav === 'Overview' ? 'A clear view. A quieter passage.' : nav === 'Displays' ? 'Two displays. One clear focus.' : nav === 'E-paper' ? 'The essentials, always in sight.' : nav === 'Settings' ? 'Your onboard preferences.' : 'Every watt accounted for.'}</h1><p className="mt-2 text-sm text-slate-500">Two cabin displays. One exterior repeater. Everything in its place.</p></div><div className={`flex rounded-xl border p-1 ${night ? 'border-slate-600' : 'border-[#dde4e5] bg-white'}`}>{['Transit', 'Docked · Mode 3'].map((v,i) => <button key={v} aria-pressed={docked === !!i} onClick={() => { if(docked !== !!i) changeMode(); }} className={`${button} px-4 text-sm font-medium ${docked === !!i ? 'bg-[#143b40] text-white shadow-sm' : 'text-slate-500'}`}>{i === 0 ? '↗ ' : '⚓ '}{v}</button>)}</div></div>
        <nav className="mb-5 flex gap-2 overflow-x-auto lg:hidden">{['Overview','Displays','E-paper','Power & system','Settings'].map(v => <button className={`${button} shrink-0 border px-3 text-sm ${nav === v ? 'bg-teal-800 text-white' : ''}`} onClick={() => setNav(v)} key={v}>{v}</button>)}</nav>
        {notice && <div role="status" className="mb-5 flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"><Icon name="check" /><span className="flex-1">{notice}</span><button className={`${button} px-3`} aria-label="Dismiss notification" onClick={() => setNotice('')}><Icon name="close" /></button></div>}
        {(nav === 'Overview' || focused) && <>
          <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[{ label: 'DISPLAY NETWORK', value: '3 devices', detail: '2 cabin · 1 exterior', icon: 'screen' }, { label: 'OPERATING MODE', value: docked ? 'Docked' : 'Transit', detail: docked ? 'Clean Piccolo-2go preview' : 'Navigation-first workspace', icon: 'anchor' }, { label: 'STACK POWER', value: `${total.toFixed(1)} W`, detail: '3 isolated buck rails', icon: 'power' }, { label: 'WATCHKEEPER', value: 'On watch', detail: 'Cubie A5E · independent', icon: 'waves' }].map((s,i) => <div key={s.label} className={`rounded-xl border p-5 ${night ? 'border-slate-600 bg-[#1c3036]' : 'border-[#e1e6e8] bg-white'}`}><div className="flex items-center justify-between text-xs font-medium tracking-wider text-slate-500">{s.label}<Icon name={s.icon as IconName} className="h-4 w-4" /></div><div className={`mt-3 text-2xl font-semibold tracking-tight ${i === 3 ? 'text-teal-600' : ''}`}>{s.value}{i === 3 && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-teal-600" />}</div><div className="mt-1 text-xs text-slate-500">{s.detail}</div></div>)}
          </section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Cabin displays <span className="ml-2 rounded border border-slate-200 px-2 py-1 text-xs font-normal text-slate-500">2 × ZSUS 10.5″</span></h2><span className="flex items-center gap-2 text-xs text-slate-500"><Icon name="screen" className="h-4 w-4" />1920 × 1280 · 15:10 · Dry cabin only</span></div>
          <section className="grid gap-5 xl:grid-cols-2">
            {[false,true].map(second => <article key={String(second)} className={`min-w-0 overflow-hidden rounded-xl border ${monitorPalette}`}>
              {theme === 'Alert Wake' && <p role="alert" className="border-y-4 border-white bg-black px-4 py-3 text-sm font-bold !text-white">## PRIORITY ALERT · SIMULATION ## · Alert Wake ~16–18 W · Media suspended</p>}
              {night && <p className="px-4 pt-3 text-xs font-semibold">NIGHT DIM · ~6–8 W target · Simulated display state</p>}
              <div className="flex items-center justify-between p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef3f3] text-slate-600"><Icon name="screen" className="h-4 w-4" /></span><div className="text-sm font-semibold">Monitor {second ? '02' : '01'}<div className="mt-0.5 text-xs font-normal text-slate-500">{second ? 'Secondary · Single-focus switcher' : 'Primary · Dedicated chartplotter'}</div></div></div><span className="rounded-full bg-[#e9f5ee] px-2.5 py-1 text-xs text-[#35765b]">● Online</span></div>
              <div className="flex h-12 items-center gap-2 overflow-x-auto border-y border-slate-200 px-4">{second ? <div role="tablist" aria-label="Secondary display view" className="flex h-full gap-4">{tabs.map(t => <button role="tab" aria-selected={secondary === t} className={`${button} shrink-0 rounded-none border-b-2 text-xs ${secondary === t ? 'border-teal-700 font-semibold text-teal-700' : 'border-transparent text-slate-500'}`} key={t} onClick={() => setSecondary(t)}>{t}</button>)}</div> : <><span className="h-2 w-2 rounded-full bg-teal-600"/><span className="text-xs font-medium">{docked ? 'Docked · clean boot required' : 'OpenSeaMap'}</span><span className="ml-auto rounded bg-[#edf2ef] px-2 py-1 text-xs text-[#4b6c59]">Online map · Temporary source</span></>}</div>
              <div className="relative h-[490px] sm:h-[460px]">
                {second && secondary === 'AIS traffic' ? <CpaPlot /> : !second && !docked ? <Chart night={night}/> :
                  <div className="flex h-full flex-col items-center justify-center gap-4 overflow-auto bg-[#eef4f3] p-5 text-[#29474b]"><h3 className="text-xl font-semibold">{!second ? 'Navigation safely set aside' : secondary}</h3>{!second ? <p className="max-w-xs text-center text-sm">Clean Docked Mode 3 preview. The independent watchkeeper remains on duty.</p> : secondary === '2A · Instruments' ? <><div className="grid w-full grid-cols-3 gap-4 text-center">{[['Depth','12.4 m'],['Wind','14.2 kn'],['Heading','264°'],['Battery','13.3 V'],['Charge','84%'],['RO tank','78%']].map(([k,v]) => <div key={k}><div className="text-sm">{k}</div><div className="mt-1 text-lg font-semibold">{v}</div></div>)}</div><p className="text-center text-sm">Steering · WINDVANE 0 W<br/>Pypilot standby · Solar 126 W · Compressor hold OFF</p></> : secondary === '2B · Weather / MSI' ? <p className="max-w-sm text-center text-sm leading-7">Solent · SW 3–4 · Sea slight<br/>Visibility good · NAVTEX 518 / 490 kHz<br/>HF Weatherfax / RTTY · HMCG MSI<br/>Starlink OFF · On demand only<br/>Simulated forecast · not for navigation.</p> : secondary.includes('Media') ? <><p className="text-sm">Single-app · flac_ax · DAC exclusive</p><button disabled={theme === 'Alert Wake'} className={`${button} bg-teal-800 px-6 text-sm text-white disabled:cursor-not-allowed`} onClick={() => setPlaying(!playing)}>{theme === 'Alert Wake' ? 'Priority alert · Playback suspended' : playing ? 'Pause playback preview' : 'Play audio preview'}</button></> : <><p className="text-center text-sm">{secondary.includes('Games') ? 'Piccolo-2go · FBNeo · BlastEm · Cannonball' : 'Light desktop · Notes · Files · Documents'}</p><button className={`${button} bg-teal-800 px-5 text-sm text-white`} onClick={() => notify('Launcher preview only. Native applications require the Zero hardware runtime.')}>Open launcher preview</button></>}</div>}
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 py-3">{(second ? [['TARGETS',String(targets.length),'demo'],['NEAREST CPA',Math.min(...targets.map(t => t.cpa)).toFixed(1),'nm · demo'],['SOURCE','UDP','simulated']] : [['SOG','—','no feed'],['COG','—','no feed'],['NEXT WAYPOINT','—','not set']]).map(([k,v,u]) => <div key={k} className="px-4"><div className="text-xs tracking-wide text-slate-500">{k}</div><div className="mt-1 text-xl font-semibold">{v} <span className="text-xs font-normal text-slate-500">{u}</span></div></div>)}</div>
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-xs text-slate-500"><span className="flex items-center gap-2"><Icon name={second ? 'check' : 'anchor'} className="h-3.5 w-3.5"/>{second ? 'Games & desktop ' + (docked ? 'available in docked preview' : 'locked in transit') : 'OpenSeaMap online · oeSENC integration pending'}</span><button aria-label={`Focus monitor ${second ? '2' : '1'}`} className={`${button} px-2`} onClick={() => { setNav('Displays'); notify(`Monitor ${second ? '02 · simulated AIS' : '01 · external OpenSeaMap'} selected. No live vessel telemetry connected.`); }}><Icon name="expand" className="h-4 w-4" /></button></div>
            </article>)}
          </section>
        </>}
        {(nav === 'Overview' || nav === 'E-paper') && <section className="mt-7 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
          <article className={`rounded-xl border p-5 ${night ? 'border-slate-600 bg-[#1c3036]' : 'border-[#dfe5e7] bg-white'}`}><div className="mb-5 flex items-start justify-between"><div><h2 className="flex items-center gap-2 text-base font-semibold"><Icon name="paper" className="h-4 w-4"/>Exterior e-paper</h2><p className="mt-1 text-xs text-slate-500">CrowPanel 5.79″ · 792 × 272 · Junction-box mounted</p></div><span className="rounded-full bg-[#e9f5ee] px-2 py-1 text-xs text-[#35765b]">● Online</span></div>
            <div className="rounded-xl bg-black p-2.5"><div style={{ filter: 'url(#epaper-1bit)' }} className="rounded-md bg-white px-4 py-3 font-mono text-black antialiased [color-scheme:light] [&_*]:!border-black [&_*]:!divide-black">
              <div className="flex flex-wrap justify-between gap-2 border-b-2 border-[#555e51] pb-2 text-xs font-bold"><span>SOLSTICE / {page}: {paperPages[page]}</span><span>{docked ? 'DOCKED' : 'TRANSIT'} · 14:32 UTC</span></div>
              <div role="status" className={`mt-2 border px-2 py-2 text-sm font-bold ${alert === 'High-Urgency' ? 'border-black bg-black text-white' : 'border-[#555e51]'}`}>{alert === 'High-Urgency' ? '## COLLISION CPA · CHECK TRAFFIC ##' : alert === 'Watch-Zone' ? '[o ◎ WATCH-ZONE · TARGET NEARBY]' : 'NORMAL · NO ACTIVE ALERT'}</div>
              {menuOpen ? <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">{paperPages.map((p,i) => <button key={p} aria-pressed={dialPage === i} className={`${button} px-3 text-left text-sm ${dialPage === i ? 'bg-black text-white' : ''}`} onClick={() => setDialPage(i)}>{i}: {p}{dialPage === i ? ' ←' : ''}</button>)}</div> : page === 0 ?
                <div className="grid grid-cols-1 divide-y divide-[#687260] py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0">{[
                  ['TRAFFIC / ALERT', `${targets.length} TARGETS`, alert === 'Normal' ? 'NO ALERT' : alert === 'Watch-Zone' ? '[o ◎ WATCH]' : '## URGENT ##'],
                  ['POWER & WATER', '13.3V 84%', 'RO 78%'],
                  ['SYSTEM / STEERING', 'CUBIE OK', 'WINDVANE 0W'],
                ].map(([label,first,second]) => <div key={label} className="min-w-0 px-2 py-2"><div className="text-xs">{label}</div><div className="mt-3 text-sm font-bold">{first}</div><div className="mt-2 text-sm font-bold">{second}</div></div>)}</div> :
                <div className="grid grid-cols-3 gap-3 py-4">{(page === 1 ? [['BATTERY','84','%'],['BUS','13.3','V'],['RO','78','%']] : page === 2 ? [['WIND','14.2','kn'],['DIR','SW',''],['SEA','SLIGHT','']] : page === 3 ? [['GNSS','1','s'],['NAV','1','s'],['AIS','12','s']] : [['CRITICAL',alert === 'High-Urgency' ? '1' : '0',''],['CAUTION',alert === 'Watch-Zone' ? '1' : '0',''],['ADVISORY','1','']]).map(([k,v,u]) => <div key={k}><div className="text-xs">{k}</div><div className="mt-1 text-xl font-bold">{v}<span className="ml-1 text-sm font-normal">{u}</span></div></div>)}</div>}
              <div className="flex flex-wrap justify-between gap-2 border-t border-[#687260] pt-2 text-xs"><span>{menuOpen ? 'DIAL: SELECT · PUSH: OPEN' : 'WATCHKEEPER OK'}</span><span>{page + 1}/5 · SIMULATED</span></div>
            </div></div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>Last refresh {refresh} · Low-power B/W</span><div className="flex items-center gap-1"><button className={`${button} px-3`} aria-label="Previous e-paper page" onClick={() => setPage((page + 4) % 5)}>←</button>{Array.from({length:5},(_,i) => <button key={i} aria-label={`E-paper page ${i + 1}`} aria-pressed={page === i} onClick={() => setPage(i)} className={`${button} flex w-5 items-center justify-center`}><span className={`h-1.5 w-1.5 rounded-full ${page === i ? 'bg-teal-700' : 'bg-slate-300'}`} /></button>)}<button className={`${button} px-3`} aria-label="Next e-paper page" onClick={() => setPage((page + 1) % 5)}>→</button></div></div>
          </article>
          {nav === 'E-paper' ? <article className={`rounded-xl border p-5 ${night ? 'border-slate-600 bg-[#1c3036]' : 'border-[#dfe5e7] bg-white'}`}>
            <h2 className="text-base font-semibold">CrowPanel 5.79″ controls</h2><p className="mt-2 text-sm text-slate-500">Physical input simulator · Menu / Dial / Exit</p>
            <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#203332] p-4 text-white">
              <button className={`${button} border border-slate-500 px-4 text-sm`} onClick={() => { setMenuOpen(true); setDialPage(page); }}>Menu</button>
              <div className="grid grid-cols-1 gap-2"><button aria-label="Dial Up" className={`${button} border border-slate-500 px-4 text-sm`} onClick={() => menuOpen ? setDialPage((dialPage + 4) % 5) : setPage((page + 4) % 5)}>↑ Dial Up</button><button aria-label="Dial Push" className={`${button} min-h-14 rounded-full border-2 border-slate-300 bg-[#36524d] px-5 text-sm font-semibold`} onClick={() => { if(menuOpen) { setPage(dialPage); setMenuOpen(false); } else { setDialPage(page); setMenuOpen(true); } }}>Dial Push</button><button aria-label="Dial Down" className={`${button} border border-slate-500 px-4 text-sm`} onClick={() => menuOpen ? setDialPage((dialPage + 1) % 5) : setPage((page + 1) % 5)}>↓ Dial Down</button></div>
              <button className={`${button} border border-slate-500 px-4 text-sm`} onClick={() => { setMenuOpen(false); setPage(0); }}>Exit</button>
            </div>
            <p className="text-sm text-slate-500">Turn to browse. Push to open. Exit returns to 0: OVERVIEW. These controls never acknowledge or clear an active alert.</p>
            <fieldset className="mt-5 border-t border-slate-200 pt-4"><legend className="text-sm font-semibold">Alert State</legend><div className="mt-2 flex flex-wrap gap-2">{['Normal','Watch-Zone','High-Urgency'].map(state => <button key={state} aria-pressed={alert === state} className={`${button} border px-3 text-sm ${alert === state ? 'border-[#152c30] bg-[#152c30] text-white' : 'border-slate-300'}`} onClick={() => setAlert(state)}>{state}</button>)}</div><p className="mt-3 text-sm text-slate-500">Watch-Zone: [o ◎ ...] · High-Urgency: inverted ## ... ## banner. B/W e-paper remains independent of cabin themes.</p></fieldset>
          </article> : <article className={`rounded-xl border p-5 ${night ? 'border-slate-600 bg-[#1c3036]' : 'border-[#dfe5e7] bg-white'}`}><h2 className="text-base font-semibold">Built for the passage</h2><p className="mt-1 text-sm text-slate-500">Small footprint. Clear boundaries. No subscriptions.</p><div className="mt-5 space-y-5">{[['One-way, by design','Cubie → Zero · Atomic UDP · No return handshake'],['Independent power rails','Watchkeeper, host and displays stay isolated'],['Charts that stay yours','Mandatory oeSENC · £20–£35 / region · Never expire']].map(([title,desc]) => <div key={title} className="flex gap-3"><span className="mt-0.5 text-teal-700"><Icon name="check" className="h-4 w-4"/></span><div className="text-sm font-medium">{title}<p className="mt-1 text-sm font-normal leading-5 text-slate-500">{desc}</p></div></div>)}</div><div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4"><span className="text-sm text-slate-500">Complete display stack</span><span className="text-lg font-semibold">£300–£420 <span className="text-xs font-normal text-slate-500">est.</span></span></div></article>}
        </section>}
        {nav === 'Power & system' && <section className="grid gap-5 md:grid-cols-2">{rails.map(r => <article key={r.name} className="rounded-xl border border-slate-200 bg-white p-6 text-slate-700"><Icon name="power"/><h2 className="mt-4 text-lg font-semibold">{r.name}</h2><p className="mt-1 text-sm text-slate-500">{r.node}</p><div className="my-5 text-4xl font-semibold">{r.watts} <span className="text-sm">W / 25 W capacity</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-teal-600" style={{width:`${r.watts / 25 * 100}%`}} /></div><p className="mt-4 text-sm">12.8 V → 5.0 V · 5 A · Isolated feed</p></article>)}<article className="rounded-xl border border-slate-200 bg-white p-6 text-slate-700"><h2 className="text-lg font-semibold">Starlink · On demand only</h2><div className="my-5 text-4xl font-semibold">0 <span className="text-sm">W · OFF</span></div><p className="text-sm leading-6">Switched 12.8 V → 57 V rail. This preview does not energize hardware. Watchkeeper operation is independent of connectivity.</p><button className={`${button} mt-5 bg-teal-800 px-4 text-sm text-white`} onClick={() => notify('Connectivity request simulated. Starlink hardware remains unconnected and OFF.')}>Preview connectivity request</button></article></section>}
        {nav === 'Settings' && <section className={`max-w-2xl space-y-6 rounded-xl border p-6 ${night ? 'border-[#c7656c] bg-[#101014] text-[#ffd18a]' : 'border-slate-400 bg-[#fffef8] text-slate-950'}`}>
          <h2 className="text-lg font-semibold">Display preferences</h2>
          <label className="block text-sm font-semibold tabular-nums" htmlFor="brightness">Preview brightness · {brightness}%</label>
          <input id="brightness" aria-label="Preview brightness" className={`min-h-11 w-full focus-visible:outline-2 focus-visible:outline-offset-4 ${night ? 'accent-[#ffd18a]' : 'accent-teal-800'}`} type="range" min="20" max="100" value={brightness} onChange={e => setBrightness(Number(e.target.value))}/>
          <button aria-pressed={theme === 'Alert Wake'} className={`${button} flex w-full items-center justify-center gap-3 border-2 px-4 py-4 text-sm font-bold ${night ? 'border-[#ffd18a] bg-[#09090b] text-[#ffd18a]' : 'border-black bg-black text-white'}`} onClick={() => { setPlaying(false); setTheme('Alert Wake'); notify('Alert Wake simulated across both monitors. Full-contrast priority framing enabled; media suspended.'); }}><Icon name="bell"/>Simulate Alert Wake (~16–18 W)</button>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Display palette">{(['Day','Night Dim','Alert Wake'] as const).map(t => <button key={t} aria-pressed={theme === t} className={`${button} border px-4 text-sm ${theme === t ? night ? 'border-[#ffd18a] bg-[#ffd18a] font-bold text-black' : 'border-black bg-black font-bold text-white' : night ? 'border-[#c7656c] text-[#ffd18a]' : 'border-slate-600 text-slate-950'}`} onClick={() => { setTheme(t); if(t === 'Alert Wake') setPlaying(false); }}>{t}</button>)}</div>
          <p className="text-sm leading-6">Night Dim targets ~6–8 W; Alert Wake targets ~16–18 W. These are illustrative display-state budgets, not measured consumption. Brightness is preview-only; no hardware commands are sent.</p>
          <p className="text-sm leading-6">E-paper stays independent: fixed black-and-white output with binary pixel thresholding. Hardware brightness, audio preemption and sensor feeds require native integration.</p>
        </section>}
        {nav === 'E-paper' && <button className={`${button} mt-5 bg-teal-800 px-5 text-sm text-white`} onClick={() => { setRefresh(new Date().toISOString().slice(11,19)); notify('E-paper preview refreshed locally. No device is connected.'); }}>Refresh e-paper preview</button>}
        <footer className="mt-7 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500"><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-teal-600"/>Local interface preview · Illustrative data · Not for navigation</span><span>Designed to stay on watch. Not in your way.</span></footer>
      </main>
    </div>
  </div>;
}
export default App;
