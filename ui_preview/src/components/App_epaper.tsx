import { useState } from 'react';
import { Icon } from '@/components/Icons';
import { button, targets, type TelemetryState } from '@/types/marineUi';

function sanitizeEpaperText(raw: string): string {
  return raw
    .replaceAll('0', 'Ø')
    .replace(/[^\x20-\x7E°↑↓→~◎▲]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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
  const [targetCursor, setTargetCursor] = useState(0);
  const [partialCount, setPartialCount] = useState(7);

  // Starlink / Passage / Battery profile state
  const [passageZone, setPassageZone] = useState<'CoastalUk' | 'Offshore'>('CoastalUk');
  const [distanceFromCoastNm, setDistanceFromCoastNm] = useState(14);
  const [starlinkRequested, setStarlinkRequested] = useState(false);
  const [solarWattsSpec, setSolarWattsSpec] = useState<250 | 300>(300);

  const effectivePassageZone: 'CoastalUk' | 'Offshore' =
    distanceFromCoastNm > 25 ? 'Offshore' : passageZone;
  const starlinkActive = starlinkRequested;
  const starlinkPowerW = starlinkActive ? 85 : 0;

  const usableWh = 2867;
  const estRemainingWh = Math.round((usableWh * telemetry.batteryPct) / 100);
  const nextWakeOffsetLabel = 'next_broadcast_epoch - 90 s';

  const paperPages = [
    'OVERVIEW',
    'AIS DETAIL',
    'HEATER & TEMP',
    'POWER & WATER',
    'NODES & WATCH',
  ] as const;

  const nearestCpa = Math.min(...targets.map((t) => t.cpa));
  const tightCount = targets.filter((t) => t.cpa < 1.0).length;
  const cardSurface = 'border-[#F59E0B]/50 bg-[#090A0D] text-[#F59E0B]';

  const triggerPartialStep = (dir: -1 | 1) => {
    setPartialCount((c) => (c >= 15 ? 1 : c + 1));
    if (menuOpen) {
      setDialPage((prev) => (prev + dir + paperPages.length) % paperPages.length);
      return;
    }
    if (page === 1) {
      setTargetCursor((prev) => (prev + dir + targets.length) % targets.length);
      return;
    }
    setPage((prev) => (prev + dir + paperPages.length) % paperPages.length);
  };

  const triggerFullRefresh = () => {
    setPartialCount(0);
    if (menuOpen) {
      setPage(dialPage);
      setMenuOpen(false);
    } else {
      setDialPage(page);
      setMenuOpen(true);
    }
    onRefreshPreview();
  };

  const headerAlertBadge =
    alert === 'High-Urgency'
      ? sanitizeEpaperText(`## ▲ CPA ${nearestCpa.toFixed(1)}NM · ${targets[0].name} ##`)
      : alert === 'Watch-Zone'
      ? sanitizeEpaperText(`[o ◎ ${tightCount}X <1.0NM]`)
      : 'NORMAL · NO ACTIVE ALERT';

  return (
    <>
      <section className="mt-7 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <article className={`rounded-xl border p-5 ${cardSurface}`}>
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
                <Icon name="paper" className="h-4 w-4 text-[#38BDF8]" />
                Exterior e-paper (Primary)
              </h2>
              <p className="mt-1 text-xs font-medium text-[#F59E0B]">
                CrowPanel 5.79″ · 792 × 272 · 2× SSD1683 · ESP32-S3 (3.3V max) · Junction-box mounted
              </p>
            </div>
            <span className="rounded-full border border-[#22C55E] bg-[#09150E] px-2.5 py-1 text-xs font-bold text-[#22C55E]">
              ● Online
            </span>
          </div>

          {/* Starlink / Passage / Battery Control Strip */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 px-3 py-2 text-[10px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={effectivePassageZone === 'CoastalUk'}
                onClick={() => {
                  setPassageZone('CoastalUk');
                  setDistanceFromCoastNm(14);
                }}
                className={`min-h-7 cursor-pointer rounded border px-2 font-bold ${
                  effectivePassageZone === 'CoastalUk'
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                CoastalUk
              </button>
              <button
                type="button"
                aria-pressed={effectivePassageZone === 'Offshore'}
                onClick={() => {
                  setPassageZone('Offshore');
                  setDistanceFromCoastNm(32);
                }}
                className={`min-h-7 cursor-pointer rounded border px-2 font-bold ${
                  effectivePassageZone === 'Offshore'
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                Offshore (&gt;25nm)
              </button>
              <button
                type="button"
                aria-pressed={starlinkRequested}
                onClick={() => setStarlinkRequested(!starlinkRequested)}
                className={`min-h-7 cursor-pointer rounded border px-2 font-bold ${
                  starlinkActive
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                Starlink: {starlinkActive ? `ON-DEMAND (${starlinkPowerW}W · 12.8→57V)` : 'OFF (0W)'}
              </button>
              <button
                type="button"
                onClick={() => setSolarWattsSpec((w) => (w === 300 ? 250 : 300))}
                className="min-h-7 cursor-pointer rounded border border-[#38BDF8]/40 bg-[#090A0D] px-2 font-bold text-[#38BDF8]"
              >
                Solar {solarWattsSpec}W · MPPT 100/30
              </button>
            </div>
            <div className="font-mono text-[9px] font-semibold text-[#22C55E]">
              {effectivePassageZone} ({distanceFromCoastNm}nm / 25nm) · {nextWakeOffsetLabel} · Drift
              280Ah (~{estRemainingWh}/{usableWh}Wh, 500A)
            </div>
          </div>

          <div className="rounded-xl bg-[#000000] p-2.5">
            <div
              style={{ filter: 'url(#epaper-1bit)' }}
              className="rounded-md bg-[#F5F5F0] px-4 py-3 font-mono text-[#000000] antialiased [color-scheme:light] [&_*]:!border-[#000000] [&_*]:!divide-[#000000]"
            >
              {/* Top Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 pb-2 text-xs font-bold">
                <span>
                  [{docked ? 'DOCKED' : effectivePassageZone.toUpperCase()}] {page}: {paperPages[page]}
                </span>
                <span
                  role="status"
                  className={`px-1.5 py-0.5 ${
                    alert === 'High-Urgency'
                      ? 'bg-[#000000] text-[#F5F5F0]'
                      : alert === 'Watch-Zone'
                      ? 'border'
                      : ''
                  }`}
                >
                  {headerAlertBadge}
                </span>
                <span>18:24 UTC</span>
              </div>

              {menuOpen ? (
                <div className="grid grid-cols-1 gap-1.5 py-3 sm:grid-cols-2">
                  {paperPages.map((p, i) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={dialPage === i}
                      className={`${button} px-3 text-left text-sm font-bold ${
                        dialPage === i ? 'bg-[#000000] text-[#F5F5F0]' : ''
                      }`}
                      onClick={() => setDialPage(i)}
                    >
                      {i}: {p}
                      {dialPage === i ? ' ←' : ''}
                    </button>
                  ))}
                </div>
              ) : page === 0 ? (
                /* Screen 0: 0: OVERVIEW (4-column watchkeeper matrix) */
                <div className="grid grid-cols-1 divide-y py-3 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="px-2 py-1.5">
                    <div className="text-[11px] font-bold">▲ AIS WATCH</div>
                    <div
                      className={`mt-1.5 px-1.5 py-1 text-base font-extrabold ${
                        alert === 'High-Urgency' ? 'bg-[#000000] text-[#F5F5F0]' : ''
                      }`}
                    >
                      {nearestCpa.toFixed(1)}NM / 6M
                    </div>
                    <div className="mt-1 border px-1.5 py-0.5 text-[11px] font-bold">
                      [o ◎ {tightCount}X &lt;1.0NM]
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      {targets.length} AIS · {effectivePassageZone.toUpperCase()} ({distanceFromCoastNm}NM)
                    </div>
                  </div>

                  <div className="px-2 py-1.5">
                    <div className="text-[11px] font-bold">PASSAGE &amp; STARLINK</div>
                    <div className="mt-1.5 text-base font-extrabold">
                      {starlinkActive ? `SLK ${starlinkPowerW}W ↑` : 'SLK ØW ØFF'}
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      12.8V-&gt;57V STEP-UP {starlinkActive ? 'REQ' : 'LOCK'}
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      WAKE: T-9ØS · CAB 21.2°
                    </div>
                  </div>

                  <div className="px-2 py-1.5">
                    <div className="text-[11px] font-bold">BATTERY &amp; SOLAR</div>
                    <div className="mt-1.5 text-lg font-extrabold">
                      {telemetry.batteryV.toFixed(1)}V {telemetry.batteryPct}%
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      DRIFT 28ØAH (~{estRemainingWh}/2,867WH)
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      {solarWattsSpec}W SOLAR · MPPT 1ØØ/3Ø · 5ØØA
                    </div>
                  </div>

                  <div className="px-2 py-1.5">
                    <div className="text-[11px] font-bold">NODES &amp; UI</div>
                    <div className="mt-1.5 text-sm font-extrabold">
                      CUBIE: {staleFeed ? 'STALE' : 'ØK'}
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      256GB NVMe · RFKILL ØN
                    </div>
                    <div className="mt-1 text-[11px] font-bold">
                      STEER: ØW VANE / STBY
                    </div>
                  </div>
                </div>
              ) : page === 1 ? (
                /* Screen 1: 1: AIS DETAIL */
                <div className="space-y-1.5 py-3 text-xs font-bold">
                  {targets.slice(0, 4).map((t, idx) => {
                    const isSelected = targetCursor === idx;
                    const isUrgent = t.cpa < 1.0 && (alert === 'High-Urgency' || idx === 0);
                    const isWatch = t.cpa < 1.5;
                    return (
                      <div
                        key={t.name}
                        className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 ${
                          isUrgent
                            ? 'bg-[#000000] text-[#F5F5F0]'
                            : isSelected
                            ? 'border-2'
                            : ''
                        }`}
                      >
                        <span className="truncate">
                          {isSelected ? '→ ' : ''}
                          {isUrgent ? '## ▲ ' : isWatch ? '[o ' : ''}
                          {sanitizeEpaperText(t.name)} · RNG {t.range.toFixed(1)}NM · CPA{' '}
                          {t.cpa.toFixed(1)}NM · {t.speed.toFixed(1)}KN
                          {isUrgent ? ' ##' : isWatch ? ' ]' : ''}
                        </span>
                        <span className="shrink-0">
                          {t.cpa < 1.0 ? 'ALERT-HIGH' : isWatch ? 'IN-RADIUS' : 'CLEAR'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : page === 2 ? (
                /* Screen 2: 2: HEATER & TEMP */
                <div className="grid grid-cols-1 divide-y py-3 text-xs font-bold sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">CALORIFIER &amp; COLD-CHAIN</div>
                    <div>TANK / FREEZER: 58.4° ↑ / -18.Ø°C</div>
                    <div>MODE: ECO 45W · RO COMP HOLD: ØN</div>
                    <div>COOLBOX: ØW 36QT · VENT &gt;=1Ø-15CM</div>
                  </div>
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">CABIN, LOCKER &amp; HULL</div>
                    <div>MAIN CABIN: 21.2° · 54% RH</div>
                    <div>CUBIE A5E: 46.Ø° · 256GB NVMe ØK</div>
                    <div>HULL / BILGE: BILGE DRY · HATCH CLSD</div>
                  </div>
                </div>
              ) : page === 3 ? (
                /* Screen 3: 3: POWER, BATTERY & STARLINK */
                <div className="grid grid-cols-1 divide-y py-3 text-xs font-bold sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">FOGSTAR DRIFT 12V 28ØAH</div>
                    <div>
                      NOM: 3,584WH · USABLE: ~2,867WH (@8Ø% DØD)
                    </div>
                    <div>
                      NOW: {telemetry.batteryV.toFixed(1)}V · {telemetry.batteryPct}% (~{estRemainingWh}WH) · 5ØØA SHUNT
                    </div>
                    <div>
                      SOLAR: {solarWattsSpec}W UK · MPPT 1ØØ/3Ø ({telemetry.solarW}W PV)
                    </div>
                  </div>
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">PASSAGE &amp; STARLINK</div>
                    <div>
                      ZONE: {effectivePassageZone.toUpperCase()} ({distanceFromCoastNm}NM / 25NM AUTO)
                    </div>
                    <div>WAKE ALIGN: NEXT_BRØADCAST_EPØCH - 9ØS</div>
                    <div>
                      STARLINK: {starlinkActive ? `ØN-DEMAND (${starlinkPowerW}W · 12.8-&gt;57V)` : 'ØFF (ØW · ØN-DEMAND ØNLY)'}
                    </div>
                  </div>
                </div>
              ) : (
                /* Screen 4: 4: NODES & WATCH */
                <div className="grid grid-cols-1 divide-y py-3 text-xs font-bold sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">WATCHKEEPER &amp; STORAGE</div>
                    <div>CUBIE A5E: PICCOLØ-2GØ MARINE &lt;14ØMB</div>
                    <div>MICROSD: EMPTY (BØØT LØCK)</div>
                    <div>WI-FI 6: RFKILL ØFFSHØRE · 3.3V SAFE</div>
                  </div>
                  <div className="space-y-1.5 px-2.5 py-1">
                    <div className="text-sm font-extrabold">DISPLAYS &amp; REFRESH</div>
                    <div>CABIN: 2× ZSUS 1Ø.5&quot; 15:1Ø</div>
                    <div>UDP STREAM: {staleFeed ? 'STALE WATCHDØG' : '1-WAY ATOMIC ØK'}</div>
                    <div>
                      REFRESH: {partialCount > 0 ? `PARTIAL (${partialCount}/15)` : 'FULL CLEAR'}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2 border-t pt-2 text-xs font-bold">
                <span>
                  {menuOpen
                    ? 'DIAL: SELECT · PUSH: ØPEN'
                    : 'MENU: SCREEN · DIAL: STEP · PUSH: FULL CLEAR'}
                </span>
                <span>
                  {page + 1}/5 · 792×272 1-BIT · {partialCount}/15
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#F59E0B]">
            <span>
              Last refresh {refresh} · Partial {partialCount}/15 · 1-bit B/W repeater
            </span>
            <div className="flex items-center gap-1">
              <button
                className={`${button} px-3 text-[#F59E0B]`}
                aria-label="Previous e-paper page"
                onClick={() => triggerPartialStep(-1)}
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
                onClick={() => triggerPartialStep(1)}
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
              Physical input simulator · Menu / Dial Up / Dial Down / Dial Push / Exit
            </p>
            <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#090A0D] p-4 text-[#F59E0B]">
              <button
                type="button"
                className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                onClick={() => {
                  setPartialCount((c) => (c >= 15 ? 1 : c + 1));
                  if (!menuOpen) {
                    setMenuOpen(true);
                    setDialPage(page);
                  } else {
                    const next = (dialPage + 1) % paperPages.length;
                    setDialPage(next);
                    setPage(next);
                  }
                }}
              >
                Menu
              </button>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  aria-label="Dial Up"
                  className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                  onClick={() => triggerPartialStep(-1)}
                >
                  ↑ Dial Up
                </button>
                <button
                  type="button"
                  aria-label="Dial Push"
                  className={`${button} min-h-14 rounded-full border-2 border-[#EF4444] bg-[#240B0E] px-5 text-sm font-bold text-[#EF4444]`}
                  onClick={triggerFullRefresh}
                >
                  Dial Push
                </button>
                <button
                  type="button"
                  aria-label="Dial Down"
                  className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                  onClick={() => triggerPartialStep(1)}
                >
                  ↓ Dial Down
                </button>
              </div>
              <button
                type="button"
                className={`${button} border border-[#F59E0B] px-4 text-sm font-bold`}
                onClick={() => {
                  setMenuOpen(false);
                  setPage(0);
                  setPartialCount((c) => (c >= 15 ? 1 : c + 1));
                }}
              >
                Exit
              </button>
            </div>
            <p className="text-sm font-medium text-[#F59E0B]">
              Menu cycles screens 0–4; Dial Up/Down steps views or target rows; Dial Push triggers a
              full refresh (SCREEN_UPDATE_FULL) to clear ghosting; Exit returns to 0: OVERVIEW.
              These controls never acknowledge or clear an active alert.
            </p>
            <fieldset className="mt-5 border-t border-[#F59E0B]/30 pt-4">
              <legend className="text-sm font-bold text-[#F8FAFC]">Alert State</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['Normal', 'Watch-Zone', 'High-Urgency'] as const).map((state) => (
                  <button
                    key={state}
                    type="button"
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
                High-Urgency renders inverted ## ... ## blocks; Watch-Zone renders [o ◎ ...]
                callouts; unmapped characters are sanitized before display.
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
          type="button"
          className={`${button} mt-5 border border-[#22C55E] bg-[#09150E] px-5 text-sm font-bold text-[#22C55E]`}
          onClick={triggerFullRefresh}
        >
          Refresh e-paper preview (Full Clear)
        </button>
      )}
    </>
  );
}
