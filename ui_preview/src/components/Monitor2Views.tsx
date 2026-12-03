import { useState, type PointerEvent } from 'react';
import {
  button,
  chartDeck,
  flacTracks,
  targets,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

const DEFAULT_HDG_DEG = 252;
const DEFAULT_DRAFT_M = 2.0;
const DEFAULT_BUFFER_M = 0.8;
const DEFAULT_FOUR_COLOUR_DEPTH = true;
const DEFAULT_SOUNDINGS_S = true;

export function CpaPlot({ staleFeed }: { staleFeed: boolean }) {
  const [rangeNm, setRangeNm] = useState<5 | 10 | 15>(5);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const scale = rangeNm === 5 ? 1 : rangeNm === 10 ? 0.55 : 0.38;
  const alerts = targets.filter((t) => t.cpa < 1.0).length;
  const activeTarget = targets[selectedIdx] ?? targets[0];

  const coords = [
    { x: 112, y: 78 },
    { x: 155, y: 112 },
    { x: 146, y: 148 },
    { x: 116, y: 174 },
    { x: 64, y: 138 },
    { x: 84, y: 66 },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col justify-between overflow-hidden bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {([5, 10, 15] as const).map((nm) => {
            const active = rangeNm === nm;
            return (
              <button
                key={nm}
                type="button"
                className={`h-6 w-14 cursor-pointer rounded-md border text-[10px] font-bold leading-none transition-colors ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
                onClick={() => setRangeNm(nm)}
              >
                {nm}nm
              </button>
            );
          })}
        </div>
        <span className="shrink-0 rounded border border-[#EF4444] bg-[#240B0E] px-2 py-0.5 text-[10px] font-bold text-[#EF4444]">
          {alerts} CPA &lt; 1.0 NM · {rangeNm}NM
        </span>
      </div>

      <div className="my-0.5 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 230 190"
          className="h-full max-h-[290px] w-full max-w-[420px]"
          role="img"
          aria-label={`AIS CPA radar plot at ${rangeNm} nautical miles`}
        >
          {[32, 58, 84].map((r, idx) => (
            <g key={r}>
              <circle
                cx="115"
                cy="102"
                r={r}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.35"
                strokeDasharray="3 3"
              />
              <text
                x="118"
                y={102 - r + 9}
                fontSize="8.5"
                fontWeight="700"
                fill="#38BDF8"
              >
                {((rangeNm * (idx + 1)) / 3).toFixed(1)}nm
              </text>
            </g>
          ))}
          <text x="112" y="12" fontSize="9.5" fontWeight="700" fill="#38BDF8">
            N
          </text>
          <polygon points="115,93 121,109 115,105 109,109" fill="#F59E0B" />
          {targets.map((t, i) => {
            const base = coords[i] ?? { x: 115, y: 102 };
            const dx = (base.x - 115) * scale;
            const dy = (base.y - 102) * scale;
            const px = +(115 + dx).toFixed(1);
            const py = +(102 + dy).toFixed(1);
            const danger = t.cpa < 1.0;
            const selected = i === selectedIdx;
            const color = danger ? '#EF4444' : '#22C55E';
            return (
              <g
                key={t.name}
                className="cursor-pointer"
                onClick={() => setSelectedIdx(i)}
              >
                {selected && (
                  <circle
                    cx={px}
                    cy={py}
                    r="11"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="1.5"
                  />
                )}
                <polygon
                  points={`${px},${py - 5.5} ${px + 5},${py + 4} ${px - 5},${py + 4}`}
                  fill={color}
                />
                {danger && (
                  <line
                    x1={px}
                    y1={py}
                    x2="115"
                    y2="102"
                    stroke="#EF4444"
                    strokeWidth="1.4"
                  />
                )}
                <text
                  x={px + 6}
                  y={py + 3}
                  fontSize="8.5"
                  fontWeight="700"
                  fill={selected ? '#38BDF8' : color}
                >
                  {i + 1}
                  {danger ? '!' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid shrink-0 grid-cols-6 gap-1 text-[9px]">
        {targets.map((t, i) => {
          const danger = t.cpa < 1.0;
          const selected = i === selectedIdx;
          return (
            <button
              key={t.name}
              type="button"
              onClick={() => setSelectedIdx(i)}
              className={`min-w-0 cursor-pointer truncate rounded border px-1.5 py-1 text-left ${
                selected
                  ? 'border-[#38BDF8] bg-[#0B1926]'
                  : danger
                  ? 'border-[#EF4444]/60 bg-[#240B0E]/60'
                  : 'border-[#22C55E]/40 bg-[#09150E]/60'
              }`}
            >
              <div
                className={`truncate font-bold ${
                  danger ? 'text-[#EF4444]' : 'text-[#22C55E]'
                }`}
              >
                {i + 1}·{t.name}
              </div>
              <div className="truncate font-mono text-[8px] text-[#F8FAFC]">
                R{t.range}·CPA{t.cpa}
              </div>
            </button>
          );
        })}
      </div>

      <div
        className={`mt-1 shrink-0 truncate border-t border-[#F59E0B]/30 pt-1 text-[10px] font-semibold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#38BDF8]'
        }`}
      >
        {staleFeed
          ? 'STALE WATCHDOG · AIS TARGETS MAY BE DELAYED'
          : `AIS-catcher -x · ${activeTarget.name} R${activeTarget.range}nm CPA${activeTarget.cpa}nm · ${rangeNm}NM`}
      </div>
    </div>
  );
}

export function SwipeChartDeck({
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
  const [showCpaOverlay, setShowCpaOverlay] = useState(true);
  const safeIndex =
    ((Number(chartIndex) % chartDeck.length) + chartDeck.length) % chartDeck.length;
  const active = chartDeck[safeIndex] ?? chartDeck[0];

  const draftM = Number(navProfile?.draftM ?? DEFAULT_DRAFT_M);
  const bufferM = Number(navProfile?.bufferM ?? DEFAULT_BUFFER_M);
  const safetyDepth = (draftM + bufferM).toFixed(1);
  const orientation = navProfile?.orientation ?? 'North-Up';
  const fourColourDepth = navProfile?.fourColourDepth ?? DEFAULT_FOUR_COLOUR_DEPTH;
  const soundingsS = navProfile?.soundingsS ?? DEFAULT_SOUNDINGS_S;

  const rawHdg = Number(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg ?? DEFAULT_HDG_DEG);
  const hdg3 = String(Math.round(Number.isFinite(rawHdg) ? rawHdg : DEFAULT_HDG_DEG)).padStart(
    3,
    '0'
  );

  const go = (delta: number) => {
    const next = (safeIndex + delta + chartDeck.length) % chartDeck.length;
    onChangeChart(next);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragStartX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX === null) return;
    const dx = e.clientX - dragStartX;
    setDragStartX(null);
    if (Math.abs(dx) >= 45) {
      go(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="flex h-full min-h-0 cursor-grab flex-col justify-between overflow-hidden bg-[#090A0D] p-2.5 text-[#F59E0B] select-none active:cursor-grabbing tabular-nums"
    >
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded border border-[#38BDF8] bg-[#0B1926] px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
            CHART {safeIndex + 1}/{chartDeck.length} · SWIPE CHART L/R
          </span>
          <span className="truncate text-[10px] font-semibold text-[#22C55E]">
            {active.scale} · {orientation} · Safe {safetyDepth}m
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className={`${button} min-h-7 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-2 text-[10px] font-bold text-[#F59E0B]`}
            onClick={() => go(-1)}
          >
            ← Prev
          </button>
          <button
            type="button"
            className={`${button} min-h-7 cursor-pointer border border-[#38BDF8] bg-[#0B1926] px-2 text-[10px] font-bold text-[#38BDF8]`}
            onClick={() => go(1)}
          >
            Next →
          </button>
        </div>
      </div>

      <div className="mt-1 flex shrink-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#F8FAFC]">{active.title}</div>
          <div className="truncate text-[10px] text-[#38BDF8]">{active.subtitle}</div>
        </div>
        <button
          type="button"
          aria-pressed={showCpaOverlay}
          onClick={() => setShowCpaOverlay(!showCpaOverlay)}
          className={`shrink-0 cursor-pointer rounded border px-2 py-0.5 font-mono text-[9px] font-bold ${
            showCpaOverlay
              ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
              : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
          }`}
        >
          CPA {showCpaOverlay ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="my-1.5 min-h-0 flex-1 overflow-hidden rounded-xl border border-[#38BDF8]/40 bg-[#070B10] p-1.5">
        <svg
          viewBox="0 0 600 260"
          className="h-full w-full"
          role="img"
          aria-label={`${active.title} chart preview`}
        >
          {[50, 100, 150, 200].map((y) => (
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
          {[120, 240, 360, 480].map((x) => (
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
          {fourColourDepth && (
            <path
              d={active.shoal}
              fill="none"
              stroke="#22C55E"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          )}
          <circle cx="295" cy="148" r="22" fill="none" stroke="#F59E0B" strokeDasharray="3 3" />
          <line x1="295" y1="148" x2="230" y2="132" stroke="#F59E0B" strokeWidth="2" />
          <line
            x1="295"
            y1="148"
            x2="220"
            y2="170"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <path d="M295 136l6 18-6-4-6 4Z" fill="#F59E0B" />
          <text x="310" y="152" fontSize="11" fontWeight="700" fill="#F8FAFC">
            S/Y SOLSTICE · {hdg3}°
          </text>
          {soundingsS && (
            <text x="48" y="196" fontSize="10" fontWeight="700" fill="#38BDF8">
              SAFE {safetyDepth}m
            </text>
          )}
          {showCpaOverlay && (
            <>
              <circle cx="430" cy="112" r="7" fill="none" stroke="#EF4444" strokeWidth="2" />
              <text x="441" y="115" fontSize="10" fontWeight="700" fill="#EF4444">
                CPA 0.6 NM FLAG
              </text>
            </>
          )}
          <rect
            x="24"
            y="22"
            width="172"
            height="22"
            rx="4"
            fill="#090A0D"
            stroke="#38BDF8"
            strokeOpacity="0.5"
          />
          <text x="32" y="36" fontSize="9.5" fontWeight="700" fill="#38BDF8">
            {active.stream}
          </text>
        </svg>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="truncate text-[10px] text-[#F59E0B]">{active.note}</span>
        <div className="flex shrink-0 items-center gap-1">
          {chartDeck.map((item, idx) => {
            const current = idx === safeIndex;
            const shortName =
              item.id === 'coastal' ? 'Coastal' : item.id === 'harbour' ? 'Harbour' : 'Routeing';
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.title}
                aria-pressed={current}
                onClick={() => onChangeChart(idx)}
                className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  current
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`mt-1 shrink-0 truncate border-t border-[#F59E0B]/30 pt-1 text-[10px] font-semibold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        {staleFeed ? 'STALE WATCHDOG · CHART OVERLAY UNVERIFIED' : `Illustrative preview · ${telemetryStatus}`}
      </div>
    </div>
  );
}

const LEGEND_TRACKS = [
  { num: '01', title: 'Is This Love', duration: '3:52' },
  { num: '02', title: 'No Woman, No Cry (Live)', duration: '7:08' },
  { num: '03', title: 'Could You Be Loved', duration: '3:57' },
  { num: '04', title: 'Three Little Birds', duration: '3:00' },
  { num: '05', title: 'Buffalo Soldier', duration: '4:16' },
  { num: '06', title: 'Get Up, Stand Up', duration: '3:17' },
  { num: '07', title: 'Stir It Up', duration: '5:33' },
  { num: '08', title: 'Easy Skanking', duration: '2:57' },
  { num: '09', title: 'One Love / People Get Ready', duration: '2:52' },
  { num: '10', title: 'I Shot the Sheriff', duration: '4:41' },
  { num: '11', title: 'Waiting in Vain', duration: '4:16' },
  { num: '12', title: 'Redemption Song', duration: '3:47' },
  { num: '13', title: 'Satisfy My Soul', duration: '4:31' },
  { num: '14', title: 'Exodus', duration: '4:30' },
];

export function FlacNowPlayingPanel({
  alertWake,
  playing,
  onTogglePlay,
}: {
  alertWake: boolean;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  const [trackIdx, setTrackIdx] = useState(0);
  const track = flacTracks[trackIdx % flacTracks.length];
  const activeQueueIdx = trackIdx % LEGEND_TRACKS.length;
  const visibleStart = Math.max(0, Math.min(activeQueueIdx - 1, LEGEND_TRACKS.length - 4));
  const visibleTracks = LEGEND_TRACKS.slice(visibleStart, visibleStart + 4);

  return (
    <div className="flex h-full min-h-0 flex-col justify-between overflow-hidden bg-[#090A0D] p-3 text-[#F59E0B] tabular-nums">
      <div className="flex shrink-0 items-center justify-between border-b border-[#38BDF8]/40 pb-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#F8FAFC]">FLAC_AX · EXCLUSIVE DAC</div>
          <div className="truncate text-[10px] font-semibold text-[#38BDF8]">
            {track.spec} · Legend (54:18)
          </div>
        </div>
        <span className="shrink-0 rounded border border-[#22C55E] bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
          {alertWake ? 'MUTED · ALERT' : playing ? 'PLAYING' : 'PAUSED'}
        </span>
      </div>

      <div className="my-1.5 min-h-0 flex-1 space-y-1.5 overflow-hidden">
        <div>
          <div className="truncate text-base font-bold text-[#F8FAFC]">{track.title}</div>
          <div className="truncate text-xs font-semibold text-[#38BDF8]">
            Bob Marley &amp; The Wailers · {track.album}
          </div>
        </div>

        <div className="space-y-1 rounded-lg border border-[#38BDF8]/25 bg-[#0D0E12] p-1.5">
          {visibleTracks.map((item) => {
            const idx = LEGEND_TRACKS.findIndex((t) => t.num === item.num);
            const isCurrent = idx === activeQueueIdx;
            return (
              <div key={item.num} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setTrackIdx(idx % flacTracks.length)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left font-mono text-[10px] ${
                    isCurrent
                      ? 'border border-[#38BDF8]/60 bg-[#0B1926] font-bold text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">
                    <span className="mr-1.5 text-[#38BDF8]">{item.num}</span>
                    {item.title}
                  </span>
                  <span className="ml-2 shrink-0 text-[#F59E0B]">{item.duration}</span>
                </button>

                {isCurrent && (
                  <div className="px-2 pb-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#070B10]">
                      <div
                        className="h-full bg-[#22C55E]"
                        style={{ width: `${track.pct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-[10px] font-semibold text-[#F59E0B]">
                      <span>{track.elapsed}</span>
                      <span>{track.duration}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className={`${button} min-h-8 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
          onClick={() => setTrackIdx((i) => (i - 1 + flacTracks.length) % flacTracks.length)}
        >
          Prev
        </button>
        <button
          type="button"
          className={`${button} min-h-8 flex-1 cursor-pointer border border-[#38BDF8] bg-[#0B1926] text-xs font-bold text-[#38BDF8]`}
          onClick={onTogglePlay}
        >
          {alertWake ? 'Suspended (Alert)' : playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className={`${button} min-h-8 cursor-pointer border border-[#F59E0B]/50 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
          onClick={() => setTrackIdx((i) => (i + 1) % flacTracks.length)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
