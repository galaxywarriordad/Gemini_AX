import type { TelemetryState } from '@/types/marineUi';

export function DepthGaugeCard({
  depthM,
  safetyDepthM,
}: {
  depthM: number;
  safetyDepthM: number;
}) {
  const clearanceM = +(depthM - safetyDepthM).toFixed(1);
  const shoalRisk = clearanceM < 1.5;
  const maxDepthScale = Math.max(20, Math.ceil(depthM * 1.15));
  const depthPct = Math.min(100, Math.max(4, (depthM / maxDepthScale) * 100));
  const safePct = Math.min(95, Math.max(4, (safetyDepthM / maxDepthScale) * 100));

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">DEPTH &amp; KEEL</span>
        <span className={shoalRisk ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
          {shoalRisk ? 'SHALLOW' : `CLR ${clearanceM}m`}
        </span>
      </div>
      <div className="my-1 flex items-baseline justify-between">
        <span className={`text-xl font-bold ${shoalRisk ? 'text-[#EF4444]' : 'text-[#F8FAFC]'}`}>
          {depthM.toFixed(1)} <span className="text-[11px] text-[#38BDF8]">m</span>
        </span>
        <span className="text-[11px] font-semibold text-[#F59E0B]">
          Safe {safetyDepthM.toFixed(1)}m
        </span>
      </div>
      <div>
        <div className="relative h-3.5 overflow-hidden rounded border border-[#38BDF8]/40 bg-[#070B10]">
          <div
            className={`h-full transition-all duration-300 ${
              shoalRisk ? 'bg-[#EF4444]' : 'bg-[#38BDF8]'
            }`}
            style={{ width: `${depthPct}%` }}
          />
          <div
            title={`Safety contour ${safetyDepthM.toFixed(1)}m`}
            className="absolute inset-y-0 w-0.5 bg-[#F59E0B]"
            style={{ left: `${safePct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#38BDF8]">
          <span>0m</span>
          <span className="text-[#F59E0B]">| Safe {safetyDepthM.toFixed(1)}m</span>
          <span>{maxDepthScale}m</span>
        </div>
      </div>
    </div>
  );
}

export function SpeedGaugeCard({ stwKn, sogKn }: { stwKn: number; sogKn: number }) {
  const maxSpeedScale = Math.max(12, Math.ceil(Math.max(stwKn, sogKn) * 1.25));
  const stwPct = Math.min(100, Math.max(5, (stwKn / maxSpeedScale) * 100));
  const sogPct = Math.min(100, Math.max(5, (sogKn / maxSpeedScale) * 100));
  const deltaKn = +(sogKn - stwKn).toFixed(1);

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">STW vs SOG</span>
        <span className={deltaKn >= 0 ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
          {deltaKn >= 0 ? `+${deltaKn}` : deltaKn} kn
        </span>
      </div>

      <div className="my-1 space-y-1.5 text-[11px]">
        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#38BDF8]">STW</span>
            <span className="text-xs font-bold text-[#F8FAFC]">{stwKn.toFixed(1)} kn</span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${stwPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#22C55E]">SOG</span>
            <span className="text-xs font-bold text-[#F8FAFC]">{sogKn.toFixed(1)} kn</span>
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#070B10]">
            <div
              className="h-full bg-[#22C55E] transition-all duration-300"
              style={{ width: `${sogPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function WindDialGauge({ angleDeg }: { angleDeg: number }) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const tipX = 90 + Math.cos(rad) * 74;
  const tipY = 90 + Math.sin(rad) * 74;

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Wind angle dial"
      >
        <circle cx="90" cy="90" r="80" fill="#090A0D" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="3" />
        <circle cx="90" cy="90" r="52" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="90" y1="6" x2="90" y2="174" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
        <line x1="6" y1="90" x2="174" y2="90" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#F59E0B">B</text>
        <text x="12" y="96" fontSize="15" fontWeight="800" fill="#EF4444">P</text>
        <text x="157" y="96" fontSize="15" fontWeight="800" fill="#22C55E">S</text>
        <line x1="90" y1="90" x2={tipX} y2={tipY} stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx={tipX} cy={tipY} r="6.5" fill="#22C55E" />
        <circle cx="90" cy="90" r="7" fill="#F59E0B" />
      </svg>
    </div>
  );
}

export function HeadingCogDial({ hdgDeg, cogDeg }: { hdgDeg: number; cogDeg: number }) {
  const hRad = ((hdgDeg - 90) * Math.PI) / 180;
  const cRad = ((cogDeg - 90) * Math.PI) / 180;
  const hX = 90 + Math.cos(hRad) * 74;
  const hY = 90 + Math.sin(hRad) * 74;
  const cX = 90 + Math.cos(cRad) * 65;
  const cY = 90 + Math.sin(cRad) * 65;

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Heading and course over ground dial"
      >
        <circle cx="90" cy="90" r="80" fill="#090A0D" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="3" />
        <circle cx="90" cy="90" r="52" fill="none" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="90" y1="6" x2="90" y2="174" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <line x1="6" y1="90" x2="174" y2="90" stroke="#38BDF8" strokeOpacity="0.25" strokeDasharray="4 4" />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#38BDF8">N</text>
        <line x1="90" y1="90" x2={hX} y2={hY} stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx={hX} cy={hY} r="6" fill="#F59E0B" />
        <line x1="90" y1="90" x2={cX} y2={cY} stroke="#22C55E" strokeWidth="3.6" strokeDasharray="6 3" strokeLinecap="round" />
        <circle cx={cX} cy={cY} r="6" fill="#22C55E" />
        <circle cx="90" cy="90" r="6.5" fill="#F8FAFC" />
      </svg>
    </div>
  );
}

export function BarometerGauge({
  hpa,
  trend,
  history3h,
}: {
  hpa: number;
  trend: TelemetryState['baroTrend'];
  history3h: number[];
}) {
  const series = history3h.length >= 2 ? history3h : [hpa, hpa, hpa, hpa];
  const delta3h = series[series.length - 1] - series[0];
  const minVal = Math.min(...series) - 1;
  const maxVal = Math.max(...series) + 1;
  const span = Math.max(1, maxVal - minVal);

  const coords = series.map((val, i) => {
    const x = 10 + (i / Math.max(1, series.length - 1)) * 116;
    const y = 34 - ((val - minVal) / span) * 26;
    return { x, y, val };
  });
  const polylinePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');

  const trendColor =
    trend === 'FALLING' ? 'text-[#EF4444]' : trend === 'RISING' ? 'text-[#22C55E]' : 'text-[#38BDF8]';
  const strokeColor =
    delta3h < 0 ? '#EF4444' : delta3h > 0 ? '#22C55E' : '#38BDF8';

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">BARO · 3H</span>
        <span className={trendColor}>{trend}</span>
      </div>

      <div className="flex items-baseline justify-between gap-1">
        <span className="text-base font-bold text-[#F8FAFC]">
          {hpa} <span className="text-[10px] font-semibold text-[#38BDF8]">hPa</span>
        </span>
        <span className="font-mono text-[10px] font-bold" style={{ color: strokeColor }}>
          {delta3h > 0 ? `+${delta3h}` : delta3h} hPa
        </span>
      </div>

      <div className="rounded border border-[#38BDF8]/30 bg-[#070B10] px-1 pt-1">
        <svg
          viewBox="0 0 136 42"
          className="h-10 w-full"
          role="img"
          aria-label={`Barometric pressure over the last 3 hours: ${series.join(', ')} hPa`}
        >
          <line x1="10" y1="8" x2="126" y2="8" stroke="#38BDF8" strokeOpacity="0.16" strokeDasharray="2 2" />
          <line x1="10" y1="34" x2="126" y2="34" stroke="#38BDF8" strokeOpacity="0.16" strokeDasharray="2 2" />
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          {coords.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="2.6" fill={strokeColor} />
          ))}
        </svg>
        <div className="flex justify-between px-1 pb-0.5 text-[9px] font-semibold text-[#F59E0B]">
          <span>-3h ({series[0]})</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  );
}
