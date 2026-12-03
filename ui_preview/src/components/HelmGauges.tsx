import { useState } from 'react';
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
      <div className="my-0.5 flex items-baseline justify-between">
        <span
          className={`font-mono text-xl font-bold tabular-nums ${
            shoalRisk ? 'text-[#EF4444]' : 'text-[#F8FAFC]'
          }`}
        >
          {depthM.toFixed(1)} <span className="text-[11px] text-[#38BDF8]">m</span>
        </span>
        <span className="font-mono text-[11px] font-semibold text-[#F59E0B] tabular-nums">
          Safe {safetyDepthM.toFixed(1)}m
        </span>
      </div>
      <div>
        <div className="relative h-3 overflow-hidden rounded border border-[#38BDF8]/40 bg-[#070B10]">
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
        <div className="mt-1 flex justify-between font-mono text-[10px] font-semibold text-[#38BDF8] tabular-nums">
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
        <span
          className={`font-mono tabular-nums ${
            deltaKn >= 0 ? 'text-[#22C55E]' : 'text-[#F59E0B]'
          }`}
        >
          {deltaKn >= 0 ? `+${deltaKn}` : deltaKn} kn
        </span>
      </div>

      <div className="my-1 space-y-1.5 text-[11px]">
        <div>
          <div className="flex justify-between font-semibold">
            <span className="text-[#38BDF8]">STW</span>
            <span className="font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
              {stwKn.toFixed(1)} kn
            </span>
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
            <span className="font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
              {sogKn.toFixed(1)} kn
            </span>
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

export function AttitudeGnssSummaryCard({ telemetry }: { telemetry: TelemetryState }) {
  const tp = telemetry?.trafficPower;
  const netCurrentA = Number(tp?.netCurrentA ?? telemetry?.netCurrentA ?? 6.8);
  const chargeSource = tp?.chargeSource ?? telemetry?.chargeSource ?? 'solar';
  const freezerTempC = Number(tp?.freezerTempC ?? telemetry?.freezerTempC ?? -18.0);
  const tankPct = Number(tp?.tankPct ?? telemetry?.tankPct ?? 78);
  const bilgeDry = tp?.bilgeDry ?? telemetry?.bilgeDry ?? true;

  return (
    <div className="flex flex-1 flex-col justify-between rounded-lg border border-[#38BDF8]/30 bg-[#0D0E12] p-2 font-mono text-[10px] tabular-nums">
      <div className="flex items-center justify-between font-sans text-[10px] font-bold text-[#38BDF8]">
        <span>ATTITUDE · GNSS · WAYPOINT</span>
        <span className={telemetry.wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
          WGS84 {telemetry.wgs84DatumOk ? 'OK' : 'FAIL'}
        </span>
      </div>
      <div className="mt-1 space-y-0.5 text-[#F8FAFC]">
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">ROLL / PITCH / ROT</span>
          <span>
            {telemetry.rollDeg.toFixed(1)}° / {telemetry.pitchDeg.toFixed(1)}° /{' '}
            {telemetry.rotDegPerMin.toFixed(1)}°/m
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">FIX AGE / HDOP</span>
          <span>
            {telemetry.fixAgeMs}ms · HDOP {telemetry.hdop.toFixed(1)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">WP / TTW / ETA</span>
          <span className="text-[#38BDF8]">
            {telemetry.wpLabel} · {telemetry.ttwMin}m · {telemetry.etaUtc}
          </span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-0.5">
          <span className="text-[#94A3B8]">
            {chargeSource.toUpperCase()} {netCurrentA >= 0 ? `+${netCurrentA.toFixed(1)}` : netCurrentA.toFixed(1)}A
          </span>
          <span className={bilgeDry ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
            65L {freezerTempC.toFixed(0)}°C · H2O {Math.round(tankPct)}% · {bilgeDry ? 'DRY' : 'WET'}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SailSteerRoseCard({
  telemetry,
  lightCanvas = false,
}: {
  telemetry: TelemetryState;
  lightCanvas?: boolean;
}) {
  const [closeHauledZoom, setCloseHauledZoom] = useState(false);

  const hdgNum = ((Math.round(telemetry.hdgDeg) % 360) + 360) % 360;
  const cogNum = ((Math.round(telemetry.cogDeg) % 360) + 360) % 360;

  let leewayDeg = cogNum - hdgNum;
  if (leewayDeg > 180) leewayDeg -= 360;
  if (leewayDeg < -180) leewayDeg += 360;

  const awaSigned = telemetry.windAngleDeg;
  const isPortWind = awaSigned < 0;
  const awaAbs = Math.min(180, Math.round(Math.abs(awaSigned)));
  const awsKn = telemetry.windKn;

  const awaRad = (awaSigned * Math.PI) / 180;
  const twx =
    awsKn * Math.sin(awaRad) - telemetry.sogKn * Math.sin((leewayDeg * Math.PI) / 180);
  const twy =
    awsKn * Math.cos(awaRad) - telemetry.sogKn * Math.cos((leewayDeg * Math.PI) / 180);
  const twsKn = Math.max(0, +Math.hypot(twx, twy).toFixed(1));
  const twaSigned = (Math.atan2(twx, twy) * 180) / Math.PI;
  const twaAbs = Math.min(180, Math.round(Math.abs(twaSigned)));
  const twaSide = twaSigned < 0 ? 'P' : 'S';

  const windColor = isPortWind ? '#EF4444' : '#22C55E';
  const hdgColor = lightCanvas ? '#0F172A' : '#F8FAFC';
  const cogColor = '#38BDF8';
  const canvasBg = lightCanvas ? '#FFFFFF' : '#05080D';
  const cardBg = lightCanvas ? '#FFFFFF' : '#090A0D';
  const cornerBg = lightCanvas ? '#F8FAFC' : '#0D0E12';
  const ringStroke = lightCanvas ? '#0F172A' : '#334155';

  const mapAngleToDeg = (relDeg: number) => {
    if (!closeHauledZoom) return relDeg;
    const clamped = Math.max(-60, Math.min(60, relDeg));
    return (clamped / 60) * 90;
  };

  const hdgTipDeg = mapAngleToDeg(0);
  const cogTipDeg = mapAngleToDeg(leewayDeg);
  const windTipDeg = mapAngleToDeg(awaSigned);

  const toPt = (degFromTop: number, r: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: 110 + Math.cos(rad) * r,
      y: 110 + Math.sin(rad) * r,
    };
  };

  const hdgTip = toPt(hdgTipDeg, 72);
  const cogTip = toPt(cogTipDeg, 68);
  const windOuter = toPt(windTipDeg, 90);
  const windInner = toPt(windTipDeg, 54);

  const pad3 = (n: number) => String(n).padStart(3, '0');

  return (
    <div
      className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/40 p-2"
      style={{ backgroundColor: cardBg }}
    >
      <div className="mb-1 grid grid-cols-2 gap-1.5">
        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              AWA
            </span>
            <div
              className="font-mono text-base font-extrabold leading-tight tabular-nums"
              style={{ color: windColor }}
            >
              {pad3(awaAbs)}°
            </div>
          </div>
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold tabular-nums"
            style={{
              backgroundColor: isPortWind
                ? 'rgba(239,68,68,0.18)'
                : 'rgba(34,197,94,0.18)',
              color: windColor,
            }}
          >
            {isPortWind ? 'PORT' : 'STBD'}
          </span>
        </div>

        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              AWS
            </span>
            <div className="font-mono text-base font-extrabold leading-tight text-[#F8FAFC] tabular-nums">
              {awsKn.toFixed(1)}
              <span className="ml-0.5 text-[10px] font-bold text-[#38BDF8]">kn</span>
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">APP WIND</span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div
          className="relative flex h-40 w-40 items-center justify-center rounded-full border sm:h-44 sm:w-44"
          style={{ backgroundColor: canvasBg, borderColor: ringStroke }}
        >
          <button
            type="button"
            aria-pressed={closeHauledZoom}
            onClick={() => setCloseHauledZoom(!closeHauledZoom)}
            className={`absolute top-1 z-10 cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[8px] font-bold tabular-nums ${
              closeHauledZoom
                ? 'border-[#38BDF8] bg-[#38BDF8] text-[#05080D]'
                : 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
            }`}
          >
            {closeHauledZoom ? '20°–60° ZOOM' : '360° ROSE'}
          </button>

          <svg
            viewBox="0 0 220 220"
            className="h-full w-full"
            role="img"
            aria-label="Unified SailSteer compass rose showing Heading, COG, Leeway, and Wind"
          >
            <circle
              cx="110"
              cy="110"
              r="90"
              fill="none"
              stroke={ringStroke}
              strokeWidth="3"
            />
            <circle
              cx="110"
              cy="110"
              r="62"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.22"
              strokeDasharray="3 4"
            />
            <path
              d="M 110 20 A 90 90 0 0 0 110 200"
              fill="none"
              stroke="#EF4444"
              strokeOpacity="0.45"
              strokeWidth="3"
            />
            <path
              d="M 110 20 A 90 90 0 0 1 110 200"
              fill="none"
              stroke="#22C55E"
              strokeOpacity="0.45"
              strokeWidth="3"
            />

            <text x="62" y="56" fontSize="9" fontWeight="700" fill="#EF4444" className="font-mono">
              {closeHauledZoom ? '20°P' : '30°'}
            </text>
            <text x="144" y="56" fontSize="9" fontWeight="700" fill="#22C55E" className="font-mono">
              {closeHauledZoom ? '60°S' : '60°'}
            </text>

            <line
              x1="110"
              y1="110"
              x2={hdgTip.x}
              y2={hdgTip.y}
              stroke={hdgColor}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            <line
              x1="110"
              y1="110"
              x2={cogTip.x}
              y2={cogTip.y}
              stroke={cogColor}
              strokeWidth="2.4"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
            <circle cx={cogTip.x} cy={cogTip.y} r="4" fill={cogColor} />

            <line
              x1={windOuter.x}
              y1={windOuter.y}
              x2={windInner.x}
              y2={windInner.y}
              stroke={windColor}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx={windOuter.x} cy={windOuter.y} r="5" fill={windColor} />

            <path
              d="M 110 92 C 118 102, 119 118, 115 128 L 105 128 C 101 118, 102 102, 110 92 Z"
              fill={lightCanvas ? '#0F172A' : '#E2E8F0'}
              stroke={cogColor}
              strokeWidth="1.4"
            />

            <text
              x="110"
              y="152"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill={cogColor}
              className="font-mono tabular-nums"
            >
              {leewayDeg >= 0 ? `+${Math.round(leewayDeg)}°` : `${Math.round(leewayDeg)}°`}
            </text>
            <text
              x="110"
              y="163"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#94A3B8"
            >
              LEEWAY
            </text>
          </svg>
        </div>
      </div>

      <div className="mt-1 grid grid-cols-2 gap-1.5">
        <div
          className="flex items-center justify-between rounded-lg border border-[#F59E0B]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
              HDG
            </span>
            <div className="font-mono text-sm font-extrabold text-[#F8FAFC] tabular-nums">
              {pad3(hdgNum)}°
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">HEADING</span>
        </div>

        <div
          className="flex items-center justify-between rounded-lg border border-[#38BDF8]/30 px-2 py-1"
          style={{ backgroundColor: cornerBg }}
        >
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              COG
            </span>
            <div className="font-mono text-sm font-extrabold text-[#38BDF8] tabular-nums">
              {pad3(cogNum)}°
            </div>
          </div>
          <span className="text-[8px] font-semibold uppercase text-[#94A3B8]">COURSE GND</span>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between border-t border-[#38BDF8]/20 pt-1 font-mono text-[9px] font-semibold tabular-nums">
        <span className="text-[#38BDF8]">
          APP: AWA {pad3(awaAbs)}° {isPortWind ? 'P' : 'S'} · AWS {awsKn.toFixed(1)}kn
        </span>
        <span className="text-[#22C55E]">
          TRUE: TWA {pad3(twaAbs)}° {twaSide} · TWS {twsKn.toFixed(1)}kn
        </span>
      </div>
    </div>
  );
}

export function WindDialGauge({ angleDeg }: { angleDeg: number }) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const tipX = 90 + Math.cos(rad) * 74;
  const tipY = 90 + Math.sin(rad) * 74;
  const pointerColor = angleDeg < 0 ? '#EF4444' : '#22C55E';

  return (
    <div className="flex h-full min-h-[190px] items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#070B10] p-1">
      <svg
        viewBox="0 0 180 180"
        className="h-44 w-44 sm:h-48 sm:w-48"
        role="img"
        aria-label="Wind angle dial"
      >
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="#090A0D"
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="3"
        />
        <circle
          cx="90"
          cy="90"
          r="52"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="90"
          y1="6"
          x2="90"
          y2="174"
          stroke="#38BDF8"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <line
          x1="6"
          y1="90"
          x2="174"
          y2="90"
          stroke="#38BDF8"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#F59E0B">
          B
        </text>
        <text x="12" y="96" fontSize="15" fontWeight="800" fill="#EF4444">
          P
        </text>
        <text x="157" y="96" fontSize="15" fontWeight="800" fill="#22C55E">
          S
        </text>
        <line
          x1="90"
          y1="90"
          x2={tipX}
          y2={tipY}
          stroke={pointerColor}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx={tipX} cy={tipY} r="6.5" fill={pointerColor} />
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
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="#090A0D"
          stroke="#F59E0B"
          strokeOpacity="0.65"
          strokeWidth="3"
        />
        <circle
          cx="90"
          cy="90"
          r="52"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="90"
          y1="6"
          x2="90"
          y2="174"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <line
          x1="6"
          y1="90"
          x2="174"
          y2="90"
          stroke="#38BDF8"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <text x="84" y="23" fontSize="15" fontWeight="800" fill="#38BDF8">
          N
        </text>
        <line
          x1="90"
          y1="90"
          x2={hX}
          y2={hY}
          stroke="#F59E0B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx={hX} cy={hY} r="6" fill="#F59E0B" />
        <line
          x1="90"
          y1="90"
          x2={cX}
          y2={cY}
          stroke="#22C55E"
          strokeWidth="3.6"
          strokeDasharray="6 3"
          strokeLinecap="round"
        />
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
    trend === 'FALLING'
      ? 'text-[#EF4444]'
      : trend === 'RISING'
      ? 'text-[#22C55E]'
      : 'text-[#38BDF8]';
  const strokeColor = delta3h < 0 ? '#EF4444' : delta3h > 0 ? '#22C55E' : '#38BDF8';

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/80 p-2">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#38BDF8]">BARO · 3H</span>
        <span className={trendColor}>{trend}</span>
      </div>

      <div className="flex items-baseline justify-between gap-1">
        <span className="font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
          {hpa} <span className="text-[10px] font-semibold text-[#38BDF8]">hPa</span>
        </span>
        <span
          className="font-mono text-[10px] font-bold tabular-nums"
          style={{ color: strokeColor }}
        >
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
          <line
            x1="10"
            y1="8"
            x2="126"
            y2="8"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="2 2"
          />
          <line
            x1="10"
            y1="34"
            x2="126"
            y2="34"
            stroke="#38BDF8"
            strokeOpacity="0.16"
            strokeDasharray="2 2"
          />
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
        <div className="flex justify-between px-1 pb-0.5 font-mono text-[9px] font-semibold text-[#F59E0B] tabular-nums">
          <span>-3h ({series[0]})</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  );
}
