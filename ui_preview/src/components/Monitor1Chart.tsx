import type { NavProfile, TelemetryState } from '@/types/marineUi';

export interface ChartProps {
  night: boolean;
  telemetryStatus: string;
  staleFeed: boolean;
  navProfile: NavProfile;
  telemetry: TelemetryState;
}

export function Chart({
  night,
  telemetryStatus,
  staleFeed,
  navProfile,
  telemetry,
}: ChartProps) {
  const safetyDepth = (navProfile.draftM + navProfile.bufferM).toFixed(1);
  const cogPad = String(Math.round(telemetry.cogDeg)).padStart(3, '0');
  const hdgPad = String(Math.round(telemetry.hdgDeg)).padStart(3, '0');

  return (
    <div
      className={`flex h-full w-full flex-col justify-between p-3 font-mono text-xs tabular-nums ${
        night ? 'bg-[#090A0D] text-[#F59E0B]' : 'bg-[#111827] text-[#F8FAFC]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[#F59E0B]/40 pb-1.5">
        <span className="font-bold text-[#F8FAFC]">
          CHARTPLOTTER · {navProfile.orientation.toUpperCase()}
        </span>
        <span className="text-[10px] font-bold text-[#38BDF8]">
          1:{Math.round(telemetry.chartScaleK / 1000)},000
        </span>
      </div>

      <div className="my-auto grid grid-cols-2 gap-2 py-2">
        <div className="rounded-lg border border-[#F59E0B]/40 bg-[#0D0E12] p-2">
          <div className="text-[10px] font-semibold text-[#38BDF8]">TRACK / HEADING</div>
          <div className="mt-0.5 text-sm font-bold text-[#F8FAFC]">
            COG {cogPad}° · SOG {telemetry.sogKn.toFixed(1)} kn
          </div>
          <div className="text-[11px] text-[#F59E0B]">
            HDG {hdgPad}° · STW {telemetry.stwKn.toFixed(1)} kn
          </div>
        </div>

        <div className="rounded-lg border border-[#F59E0B]/40 bg-[#0D0E12] p-2">
          <div className="text-[10px] font-semibold text-[#38BDF8]">DEPTH / WAYPOINT</div>
          <div className="mt-0.5 text-sm font-bold text-[#F8FAFC]">
            {telemetry.depthM.toFixed(1)} m (SAF {safetyDepth} m)
          </div>
          <div className="text-[11px] text-[#F59E0B]">
            {telemetry.wpLabel} · {telemetry.wpNm.toFixed(1)} nm · ETA {telemetry.etaUtc}
          </div>
        </div>
      </div>

      <div
        className={`truncate border-t border-[#F59E0B]/30 pt-1 text-[10px] font-bold ${
          staleFeed ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        {telemetryStatus}
      </div>
    </div>
  );
}

export default Chart;
