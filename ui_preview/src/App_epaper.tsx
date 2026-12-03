import { useState } from 'react';
import { Icon } from '@/components/Icons';
import { button, targets, type TelemetryState } from '@/types/marineUi';

export function ExteriorEpaperSection({
  nav,
  docked,
  telemetry,
  staleFeed,
  alert,
  onChangeAlert,
  refresh,
  onRefreshPreview,
}: {
  nav: string;
  docked: boolean;
  telemetry: TelemetryState;
  staleFeed: boolean;
  alert: string;
  onChangeAlert: (nextAlert: string) => void;
  refresh: string;
  onRefreshPreview: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialPage, setDialPage] = useState(0);
  const [page, setPage] = useState(0);

  const paperPages = ['OVERVIEW', 'POWER', 'WEATHER', 'WATCHKEEPER', 'ALERTS'];
  const nearestCpa = Math.min(...targets.map((t) => t.cpa));
  const cardSurface = 'border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]';

  return (
    <>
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
                <span>{docked ? 'DOCKED' : 'TRANSIT'} · 14:32 UTC</span>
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
                <span>
                  {menuOpen ? 'DIAL: SELECT · PUSH: OPEN' : 'WATCHKEEPER INDEPENDENT'}
                </span>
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
                    onClick={() => onChangeAlert(state)}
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
                    <p className="mt-1 text-sm font-medium leading-5 text-[#F59E0B]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#F59E0B]/30 pt-4">
              <span className="text-sm font-semibold text-[#22C55E]">Complete display stack</span>
              <span className="text-lg font-bold text-[#F8FAFC]">
                £300–£420 <span className="text-xs font-semibold text-[#38BDF8]">est.</span>
              </span>
            </div>
          </article>
        )}
      </section>

      {nav === 'E-paper' && (
        <button
          className={`${button} mt-5 border border-[#22C55E] bg-[#09150E] px-5 text-sm font-bold text-[#22C55E]`}
          onClick={onRefreshPreview}
        >
          Refresh e-paper preview
        </button>
      )}
    </>
  );
}
