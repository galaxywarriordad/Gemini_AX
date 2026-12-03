import { useState, type PointerEvent } from 'react';
import { Icon } from '@/components/Icons';
import {
  button,
  chartDeck,
  targets,
  type NavProfile,
  type TelemetryState,
} from '@/types/marineUi';

type TransportControl = 'play' | 'pause' | 'stop';

interface LegendAlbumTrack {
  trackNumber: number;
  title: string;
  artist: string;
  album: string;
  duration: string;
  spec: string;
  elapsed: string;
  pct: number;
}

const LEGEND_TOTAL_LENGTH = '54:18';

const LEGEND_ALBUM_TRACKS: LegendAlbumTrack[] = [
  {
    trackNumber: 1,
    title: '"Is This Love"',
    artist: 'Bob Marley',
    album: 'Kaya (1978)',
    duration: '3:50',
    spec: '24-BIT · 96.0 kHz · 2,810 kbps',
    elapsed: '1:26',
    pct: 37,
  },
  {
    trackNumber: 2,
    title: '"No Woman, No Cry" (Live)',
    artist: 'Vincent Ford',
    album: 'Live! (1975)',
    duration: '7:08',
    spec: '24-BIT · 96.0 kHz · 2,790 kbps',
    elapsed: '2:44',
    pct: 38,
  },
  {
    trackNumber: 3,
    title: '"Could You Be Loved"',
    artist: 'Marley',
    album: 'Uprising (1980)',
    duration: '3:57',
    spec: '24-BIT · 96.0 kHz · 2,780 kbps',
    elapsed: '1:30',
    pct: 38,
  },
  {
    trackNumber: 4,
    title: '"Three Little Birds"',
    artist: 'Marley',
    album: 'Exodus (1977)',
    duration: '3:00',
    spec: '24-BIT · 96.0 kHz · 2,842 kbps',
    elapsed: '1:03',
    pct: 35,
  },
  {
    trackNumber: 5,
    title: '"Buffalo Soldier" (7" Edit)',
    artist: 'Marley, Noel Williams',
    album: 'Confrontation (1983)',
    duration: '2:43',
    spec: '24-BIT · 96.0 kHz · 2,895 kbps',
    elapsed: '0:55',
    pct: 34,
  },
  {
    trackNumber: 6,
    title: '"Get Up, Stand Up"',
    artist: 'Marley, Peter Tosh',
    album: "Burnin' (1973)",
    duration: '3:17',
    spec: '24-BIT · 96.0 kHz · 2,825 kbps',
    elapsed: '1:10',
    pct: 36,
  },
  {
    trackNumber: 7,
    title: '"Stir It Up" (Edit)',
    artist: 'Marley',
    album: 'Catch a Fire (1973)',
    duration: '3:38',
    spec: '24-BIT · 96.0 kHz · 2,765 kbps',
    elapsed: '1:18',
    pct: 36,
  },
  {
    trackNumber: 8,
    title: '"One Love/People Get Ready"',
    artist: 'Marley, Curtis Mayfield',
    album: 'Exodus (1977)',
    duration: '2:52',
    spec: '24-BIT · 96.0 kHz · 2,805 kbps',
    elapsed: '1:00',
    pct: 35,
  },
  {
    trackNumber: 9,
    title: '"I Shot the Sheriff" (Edit)',
    artist: 'Marley',
    album: "Burnin' (1973)",
    duration: '3:46',
    spec: '24-BIT · 96.0 kHz · 2,850 kbps',
    elapsed: '1:24',
    pct: 37,
  },
  {
    trackNumber: 10,
    title: '"Waiting in Vain"',
    artist: 'Marley',
    album: 'Exodus (1977)',
    duration: '4:16',
    spec: '24-BIT · 96.0 kHz · 2,775 kbps',
    elapsed: '1:35',
    pct: 37,
  },
  {
    trackNumber: 11,
    title: '"Redemption Song"',
    artist: 'Marley',
    album: 'Uprising (1980)',
    duration: '3:48',
    spec: '24-BIT · 96.0 kHz · 2,740 kbps',
    elapsed: '1:25',
    pct: 37,
  },
  {
    trackNumber: 12,
    title: '"Satisfy My Soul"',
    artist: 'Marley',
    album: 'Kaya (1978)',
    duration: '4:30',
    spec: '24-BIT · 96.0 kHz · 2,860 kbps',
    elapsed: '1:40',
    pct: 37,
  },
  {
    trackNumber: 13,
    title: '"Exodus" (7" Edit)',
    artist: 'Marley',
    album: 'Exodus (1977)',
    duration: '4:16',
    spec: '24-BIT · 96.0 kHz · 2,880 kbps',
    elapsed: '1:34',
    pct: 37,
  },
  {
    trackNumber: 14,
    title: '"Jamming" (7" Edit)',
    artist: 'Marley',
    album: 'Exodus (1977)',
    duration: '3:17',
    spec: '24-BIT · 96.0 kHz · 2,905 kbps',
    elapsed: '1:12',
    pct: 37,
  },
];

function TransportSvgIcon({ control }: { control: TransportControl }) {
  if (control === 'play') {
    return (
      <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
        <path d="M8 5.45v13.1c0 .78.86 1.26 1.53.85l10.29-6.55a1 1 0 0 0 0-1.7L9.53 4.6A1 1 0 0 0 8 5.45Z" />
      </svg>
    );
  }
  if (control === 'pause') {
    return (
      <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
        <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M6 6h12v12H6z" />
    </svg>
  );
}

export function CpaPlot({ staleFeed }: { staleFeed: boolean }) {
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
              const cpaX = 130 + ((Math.sin(angle) * cpaRatio) / 1) * radius;
              const cpaY = 110 - ((Math.cos(angle) * cpaRatio) / 1) * radius;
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
                    <circle
                      cx={cpaX}
                      cy={cpaY}
                      r="3.5"
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="1.6"
                    />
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

      <div
        className={`mt-0.5 truncate text-[8px] font-semibold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        AIS-catcher -x · {staleFeed ? 'STALE WATCHDOG' : `UDP NMEA · ${rangeNm}NM`}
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

export function FlacNowPlayingPanel({
  alertWake,
  playing,
  onTogglePlay,
}: {
  alertWake: boolean;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  // Default to Track 4 ("Three Little Birds") so Track 3 sits right above and Track 5 right below
  const [queueIdx, setQueueIdx] = useState(3);
  const [transport, setTransport] = useState<TransportControl>(playing ? 'play' : 'pause');
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const effectiveTransport: TransportControl = alertWake
    ? 'pause'
    : transport === 'play' && !playing
    ? 'pause'
    : transport;

  const totalTracks = LEGEND_ALBUM_TRACKS.length;
  const activeEntry = LEGEND_ALBUM_TRACKS[queueIdx] ?? LEGEND_ALBUM_TRACKS[3];
  const prevEntry = queueIdx > 0 ? LEGEND_ALBUM_TRACKS[queueIdx - 1] : null;
  const nextEntry = queueIdx < totalTracks - 1 ? LEGEND_ALBUM_TRACKS[queueIdx + 1] : null;

  const prevTrack = () => {
    if (shuffle) {
      setQueueIdx((prev) => (prev + totalTracks - 2) % totalTracks);
      return;
    }
    if (queueIdx > 0) {
      setQueueIdx(queueIdx - 1);
    } else if (repeat) {
      setQueueIdx(totalTracks - 1);
    }
  };

  const nextTrack = () => {
    if (shuffle) {
      setQueueIdx((prev) => (prev + 3) % totalTracks);
      return;
    }
    if (queueIdx < totalTracks - 1) {
      setQueueIdx(queueIdx + 1);
    } else if (repeat) {
      setQueueIdx(0);
    }
  };

  const handleSelectControl = (ctrl: TransportControl) => {
    if (alertWake) return;
    setTransport(ctrl);
    if (ctrl === 'play' && !playing) {
      onTogglePlay();
    } else if (ctrl !== 'play' && playing) {
      onTogglePlay();
    }
  };

  const bitrateLabel = activeEntry.spec.split('·')[2]?.trim() || '2,842 kbps';

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#11100e] p-2.5 text-[#f5f5f0] tabular-nums">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{
          background:
            'linear-gradient(90deg, #1db954 0% 33.3%, #f4b41a 33.3% 66.6%, #d93829 66.6% 100%)',
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-1.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="uppercase tracking-wider text-[#9e9b91]">
            24-Bit Direct Output · DAC Exclusive
          </span>
          <span className="font-mono text-[9px] text-[#b5b1a6]">
            24-BIT · 96.0 kHz · {bitrateLabel}
          </span>
          <span className="font-mono text-[9px] text-[#9CA3AF]">
            Trk {activeEntry.trackNumber}/{totalTracks} · {LEGEND_TOTAL_LENGTH}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#f4b41a]/40 bg-[#f4b41a]/15 px-2 py-0.5 text-[9px] font-bold text-[#f4b41a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f4b41a]" />
          FLAC
        </span>
      </div>

      {/* Only visible window: preceding track (light grey), active track + bar, subsequent track (light grey) */}
      <div className="my-1 flex min-h-0 flex-1 flex-col justify-center gap-1.5 rounded-xl border border-white/10 bg-[#1c1a17] px-3 py-2">
        {prevEntry ? (
          <div className="truncate font-mono text-[10px] text-[#9CA3AF]">
            {prevEntry.trackNumber}. {prevEntry.title} · {prevEntry.artist} · {prevEntry.album} ·{' '}
            {prevEntry.duration}
          </div>
        ) : null}

        <div className="rounded-lg border border-white/10 bg-[#151412] px-2.5 py-1.5">
          <div className="truncate text-sm font-bold text-[#f8fafc]">
            {activeEntry.trackNumber}. {activeEntry.title}
          </div>
          <div className="truncate text-[11px] text-[#9e9b91]">
            {activeEntry.artist} · {activeEntry.album} · {activeEntry.duration}
          </div>

          <div className="mt-1.5">
            <div className="mb-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${effectiveTransport === 'stop' ? 0 : activeEntry.pct}%`,
                  background: 'linear-gradient(90deg, #1db954, #f4b41a)',
                }}
              />
            </div>
            <div className="flex justify-between font-mono text-[9px] text-[#9e9b91]">
              <span>{effectiveTransport === 'stop' ? '0:00' : activeEntry.elapsed}</span>
              <span>{activeEntry.duration}</span>
            </div>
          </div>
        </div>

        {nextEntry ? (
          <div className="truncate font-mono text-[10px] text-[#9CA3AF]">
            {nextEntry.trackNumber}. {nextEntry.title} · {nextEntry.artist} · {nextEntry.album} ·{' '}
            {nextEntry.duration}
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-[#1c1a17] px-2.5 py-1.5">
        <button
          type="button"
          aria-label="Shuffle"
          aria-pressed={shuffle}
          onClick={() => setShuffle(!shuffle)}
          className={`cursor-pointer rounded p-1.5 ${
            shuffle ? 'text-[#f4b41a]' : 'text-[#9e9b91] hover:text-[#f5f5f0]'
          }`}
        >
          <svg
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Previous"
          onClick={prevTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </button>

        <div className="flex items-center gap-1.5" role="group" aria-label="Transport controls">
          {(['play', 'pause', 'stop'] as const).map((ctrl) => {
            const active = effectiveTransport === ctrl;
            return (
              <button
                key={ctrl}
                type="button"
                disabled={alertWake}
                aria-label={ctrl.charAt(0).toUpperCase() + ctrl.slice(1)}
                aria-pressed={active}
                onClick={() => handleSelectControl(ctrl)}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:border-[#EF4444] disabled:bg-[#240B0E] disabled:text-[#EF4444] ${
                  active
                    ? 'border-[#f4b41a] bg-[#f4b41a] text-[#14120e]'
                    : 'border-white/15 bg-[#151412] text-[#9e9b91] hover:border-[#f4b41a]/50 hover:text-[#f4b41a]'
                }`}
              >
                {alertWake ? <Icon name="bell" className="h-4 w-4" /> : <TransportSvgIcon control={ctrl} />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Next"
          onClick={nextTrack}
          className="cursor-pointer rounded p-1.5 text-[#9e9b91] hover:text-[#f5f5f0]"
        >
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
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
          <svg
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M17 1l4 4-4 4" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <path d="M7 23l-4-4 4-4" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        </button>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-1 font-mono text-[9px] font-semibold">
        <span className="text-[#f4b41a]">
          {alertWake
            ? 'Priority alert · Playback suspended'
            : effectiveTransport === 'stop'
            ? 'Stopped · flac_ax'
            : effectiveTransport === 'pause'
            ? 'Paused · flac_ax'
            : 'Playing · flac_ax'}
        </span>
        <span className="truncate text-[#4ade80]">
          ✓ DAC LOCKED · NORMAL PASSAGE · BACKUP AID · LISTEN-ONLY
        </span>
      </div>
    </div>
  );
}

export { button };
