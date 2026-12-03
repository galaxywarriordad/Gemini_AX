function Chart({
  night,
  telemetryStatus,
  staleFeed,
}: {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [nightBoost, setNightBoost] = useState(true);

  const iframeFilterClass = night
    ? nightBoost
      ? 'bg-[#090A0D] invert hue-rotate-180 contrast-125 brightness-75 saturate-75 opacity-95'
      : 'bg-[#090A0D] brightness-65 contrast-125 opacity-85'
    : 'bg-[#090A0D] brightness-85 contrast-110 opacity-95';

  return (
    <div className="flex h-full flex-col bg-[#090A0D] text-[#F59E0B] tabular-nums">
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/40 px-3 py-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[#38BDF8]">OpenSeaMap · Solent</span>
          <span className="rounded border border-[#38BDF8]/60 bg-[#0B1926] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#38BDF8]">
            {night ? (nightBoost ? 'NIGHT NAV · INVERTED' : 'NIGHT DIM · SOFT') : 'DARK NAV · DAY WATCH'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {night && (
            <button
              type="button"
              aria-pressed={nightBoost}
              className={`${button} border px-3 text-xs font-bold ${
                nightBoost
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : 'border-[#38BDF8]/60 bg-[#0B1926] text-[#38BDF8]'
              }`}
              onClick={() => setNightBoost(!nightBoost)}
            >
              {nightBoost ? 'Crisp night: ON' : 'Crisp night: OFF'}
            </button>
          )}
          <button
            type="button"
            className={`${button} border border-[#F59E0B]/60 bg-[#090A0D] px-3 text-sm font-medium text-[#F59E0B] hover:bg-[#16120B]`}
            onClick={() => {
              setAttempt(attempt + 1);
              setHidden(false);
            }}
          >
            Reload map
          </button>
          <a
            className={`${button} inline-flex items-center border border-[#38BDF8]/60 bg-[#090A0D] px-3 text-sm font-medium text-[#38BDF8] underline hover:bg-[#0B1926]`}
            href={seaMapUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open full map ↗
          </a>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 bg-[#090A0D]">
        {hidden ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center">
            <Icon name="screen" className="h-9 w-9 text-[#38BDF8]" />
            <p className="text-sm font-medium text-[#F59E0B]">
              External map hidden to preserve low-glare watch view.
            </p>
            <button
              type="button"
              className={`${button} border border-[#F59E0B] bg-[#090A0D] px-4 text-sm font-bold text-[#F59E0B]`}
              onClick={() => setHidden(false)}
            >
              Show map
            </button>
          </div>
        ) : (
          <>
            <iframe
              key={attempt}
              src={seaMapUrl}
              title="OpenSeaMap interactive nautical map — Solent, UK"
              className={`h-full w-full border-0 transition-[filter,opacity] duration-200 ${iframeFilterClass}`}
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
            {night && nightBoost && (
              <svg
                viewBox="0 0 600 360"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <line x1="300" y1="0" x2="300" y2="360" stroke="#38BDF8" strokeOpacity="0.22" strokeDasharray="5 5" />
                <line x1="0" y1="180" x2="600" y2="180" stroke="#38BDF8" strokeOpacity="0.22" strokeDasharray="5 5" />
                <circle cx="300" cy="180" r="72" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
                <circle cx="300" cy="180" r="144" fill="none" stroke="#22C55E" strokeOpacity="0.18" strokeDasharray="6 6" />
              </svg>
            )}
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/40 bg-[#090A0D] px-3 py-1">
        <p className="text-xs font-medium text-[#38BDF8]">
          {night && nightBoost
            ? 'Inverted night tile contrast + faint range/bearing reference lines.'
            : 'External map retains its own tile palette · low-glare dark frame.'}
        </p>
        <button
          type="button"
          aria-pressed={hidden}
          className={`${button} border border-[#F59E0B]/60 bg-[#090A0D] px-3 text-xs font-bold text-[#F59E0B]`}
          onClick={() => setHidden(!hidden)}
        >
          {hidden ? 'Show map' : 'Hide bright map'}
        </button>
      </div>

      <p
        className={`shrink-0 border-t border-[#F59E0B]/40 px-3 py-2 text-xs font-semibold leading-5 ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#F59E0B]'
        }`}
      >
        OpenSeaMap / OSM · Not for navigation · {telemetryStatus} · Production: OpenCPN + licensed oeSENC.
      </p>
    </div>
  );
}
