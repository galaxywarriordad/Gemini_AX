import type { Dispatch, SetStateAction } from 'react';
import type { NavProfile, TelemetryState } from '@/types/marineUi';

export function OpenCpnProfileView({
  navProfile,
  setNavProfile,
  safetyDepthNum,
  telemetry,
}: {
  navProfile: NavProfile;
  setNavProfile: Dispatch<SetStateAction<NavProfile>>;
  safetyDepthNum: number;
  telemetry: TelemetryState;
}) {
  return (
    <div className="flex h-full flex-col justify-between overflow-auto bg-[#090A0D] p-3 text-[#F59E0B] tabular-nums">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#38BDF8]/40 pb-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                OpenCPN / OpenPlotter Core &amp; Chart Settings
              </h3>
              <span className="rounded border border-[#38BDF8]/60 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]">
                Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE
              </span>
            </div>
            <p className="text-[11px] text-[#38BDF8]">
              Scale 1:{telemetry.chartScaleK.toLocaleString()} · WP {telemetry.wpLabel} ({telemetry.wpNm.toFixed(1)}nm) · TTW {telemetry.ttwMin}m · ETA {telemetry.etaUtc}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="rounded border border-[#22C55E]/60 bg-[#09150E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#22C55E]">
              SAFE DEPTH: {safetyDepthNum.toFixed(1)} m
            </span>
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                telemetry.tideStatus === 'Verified'
                  ? 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                  : 'border-[#F59E0B]/60 bg-[#261B0A] text-[#F59E0B]'
              }`}
            >
              TIDE: {telemetry.tideStatus} · WGS84 {telemetry.wgs84DatumOk ? 'OK' : 'FAIL'}
            </span>
          </div>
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
            <p className="mt-1.5 font-mono text-[10px] text-[#38BDF8]">
              Roll {telemetry.rollDeg.toFixed(1)}° · Pitch {telemetry.pitchDeg.toFixed(1)}° · ROT {telemetry.rotDegPerMin.toFixed(1)}°/m · HDOP {telemetry.hdop.toFixed(1)}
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

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F59E0B]/30 pt-1.5 font-mono text-[10px] text-[#38BDF8]">
        <span>
          Tide: {telemetry.tideStatus} · Fix age {telemetry.fixAgeMs}ms · Scale 1:{telemetry.chartScaleK.toLocaleString()}
        </span>
        <span className="font-bold text-[#22C55E]">
          SAFE CONTOUR {safetyDepthNum.toFixed(1)}M
        </span>
      </div>
    </div>
  );
}
