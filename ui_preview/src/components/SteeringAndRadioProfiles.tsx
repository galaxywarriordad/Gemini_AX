import { useState } from 'react';
import { GNSS_MAX_AGE_MS, NAV_MAX_AGE_MS } from '@/lib/marineMath';
import { button } from '@/types/marineUi';

export type SteeringModeSelection = 'windvane_0w' | 'pypilot_armed';
export type MsiBearerSelection =
  | 'GX1400GPS/E ($CDDSC/$CDDSE)'
  | '518/490 kHz NAVTEX'
  | 'HF Weatherfax & RTTY'
  | 'BBC Shipping / Inshore'
  | 'HM Coastguard MSI'
  | 'SatEgc';

const MSI_PRIORITY_ORDER = [
  'Mayday',
  'Pan-Pan',
  'Sécurité',
  'NAVAREA/WZ',
  'Forecast/VTS',
] as const;

export function SteeringAndRadioProfilesView({
  staleFeed,
  wgs84DatumOk = true,
  onNotify,
}: {
  staleFeed: boolean;
  wgs84DatumOk?: boolean;
  onNotify: (msg: string) => void;
}) {
  const [steeringMode, setSteeringMode] = useState<SteeringModeSelection>('windvane_0w');
  const [pypilotArmed, setPypilotArmed] = useState(false);
  const [activeBearer, setActiveBearer] = useState<MsiBearerSelection>(
    'GX1400GPS/E ($CDDSC/$CDDSE)'
  );
  const [selectedPriorityIdx, setSelectedPriorityIdx] = useState(0);

  const windvaneActive = steeringMode === 'windvane_0w';
  const gnssFresh = !staleFeed;
  const navFresh = !staleFeed;
  const canArmPypilot = !windvaneActive && gnssFresh && navFresh && wgs84DatumOk;
  const pypilotEngaged = !windvaneActive && pypilotArmed && canArmPypilot;

  const selectWindvane = () => {
    setSteeringMode('windvane_0w');
    setPypilotArmed(false);
    onNotify(
      '0 W 316L Hebridean windvane active (Qty 2 spares); Pypilot held in StandbyAtBoot.'
    );
  };

  const togglePypilotArm = () => {
    if (windvaneActive) {
      onNotify(
        'Mutual exclusion active: disarm/deselect 0 W windvane before arming Pypilot.'
      );
      return;
    }
    if (!canArmPypilot) {
      onNotify(
        'Pypilot arm blocked: requires windvane_active == 0, fresh GNSS/Nav streams, and WGS84 OK.'
      );
      return;
    }
    const nextArmed = !pypilotArmed;
    setPypilotArmed(nextArmed);
    onNotify(
      nextArmed
        ? 'Pypilot ARMED (windvane_active == 0, GNSS/Nav fresh, WGS84 OK).'
        : 'Pypilot returned to StandbyAtBoot.'
    );
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#090A0D] p-2.5 text-[#F59E0B] tabular-nums">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#38BDF8]">STEERING PROFILE</span>
            <span
              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                pypilotEngaged
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : windvaneActive
                  ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                  : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
              }`}
            >
              {pypilotEngaged
                ? 'PYPILOT ARMED'
                : windvaneActive
                ? 'WINDVANE 0W · STANDBY'
                : 'STANDBY AT BOOT'}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={windvaneActive}
              onClick={selectWindvane}
              className={`${button} min-h-8 border px-2 text-[10px] font-bold ${
                windvaneActive
                  ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                  : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
              }`}
            >
              0 W 316L Windvane
            </button>
            <button
              type="button"
              aria-pressed={!windvaneActive}
              onClick={() => {
                setSteeringMode('pypilot_armed');
                if (!canArmPypilot) setPypilotArmed(false);
              }}
              className={`min-h-8 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                !windvaneActive
                  ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                  : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
              }`}
            >
              Pypilot (StandbyAtBoot)
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-pressed={pypilotArmed}
              onClick={togglePypilotArm}
              className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                pypilotArmed
                  ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                  : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
              }`}
            >
              {pypilotArmed ? 'Disarm → StandbyAtBoot' : 'Arm Pypilot'}
            </button>
            <span className="text-[9px] font-semibold text-[#38BDF8]">
              Qty 2 spares · Mutual excl.
            </span>
          </div>

          <div className="mt-2 space-y-0.5 border-t border-[#F59E0B]/20 pt-1.5 text-[9px] font-semibold">
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">windvane_active</span>
              <span className={windvaneActive ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                {windvaneActive ? '1 (0W)' : '0'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">GNSS / Nav fresh</span>
              <span className={gnssFresh && navFresh ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                {gnssFresh && navFresh
                  ? `FRESH (<=${GNSS_MAX_AGE_MS}ms / <=${NAV_MAX_AGE_MS}ms)`
                  : 'STALE'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">WGS84 datum</span>
              <span className={wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                {wgs84DatumOk ? 'OK' : 'UNVERIFIED'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#38BDF8]">RADIO / SDR &amp; MSI</span>
            <span className="rounded border border-[#22C55E]/50 bg-[#09150E] px-1.5 py-0.5 text-[9px] font-bold text-[#22C55E]">
              OPTO RS-422 + 1× V4L
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1">
            {(
              [
                'GX1400GPS/E ($CDDSC/$CDDSE)',
                '518/490 kHz NAVTEX',
                'HF Weatherfax & RTTY',
                'BBC Shipping / Inshore',
                'HM Coastguard MSI',
                'SatEgc',
              ] as const
            ).map((bearer) => (
              <button
                key={bearer}
                type="button"
                aria-pressed={activeBearer === bearer}
                onClick={() => setActiveBearer(bearer)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  activeBearer === bearer
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/35 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                {bearer}
              </button>
            ))}
          </div>

          <div className="mt-2 border-t border-[#38BDF8]/25 pt-1.5">
            <div className="text-[9px] font-bold text-[#F59E0B]">
              MSI PRIORITY ORDERING (HIGHEST → LOWEST)
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {MSI_PRIORITY_ORDER.map((tier, idx) => (
                <button
                  key={tier}
                  type="button"
                  aria-pressed={selectedPriorityIdx === idx}
                  onClick={() => setSelectedPriorityIdx(idx)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    selectedPriorityIdx === idx
                      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                      : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#F8FAFC]'
                  }`}
                >
                  {idx + 1}. {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 truncate text-[9px] font-semibold text-[#22C55E]">
            Active: {activeBearer} · Priority #{selectedPriorityIdx + 1} (
            {MSI_PRIORITY_ORDER[selectedPriorityIdx]})
          </div>
        </div>
      </div>

      <div className="mt-1.5 truncate border-t border-[#F59E0B]/30 pt-1 text-[9px] font-semibold text-[#38BDF8]">
        Chain: Mayday &gt; Pan-Pan &gt; Sécurité &gt; NAVAREA/WZ &gt; Forecast/VTS · 0W 316L
        windvane (Qty 2 spares) vs. Pypilot StandbyAtBoot
      </div>
    </div>
  );
}
