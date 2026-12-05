import { useMemo, useState } from 'react';
import {
  BarometerGauge,
  computeSetDriftLeeway,
  evaluateShoalCoupling,
} from '@/components/HelmGauges';
import {
  clampNum,
  inferBaroTrend,
  normalize360,
  RO_LOAD_W_AT_12V8,
  safeNum,
  TYPICAL_QUIET_OFFSHORE_WH_DAY,
  UK_SOLAR_YIELD_MAX,
  UK_SOLAR_YIELD_MIN,
  USABLE_BANK_WH_80_DOD,
} from '@/lib/marineMath';
import {
  button,
  initialForecastSlots,
  MET_OFFICE_WEATHER,
  satFrames,
  type ForecastSlot,
  type MetOfficeWeatherLabel,
  type TelemetryState,
} from '@/types/marineUi';

const MODEL_SOURCES = ['Met Office', 'Open-Meteo', 'EUMETSAT'] as const;
type WeatherModelSource = (typeof MODEL_SOURCES)[number];

export interface MetOfficeCoastalBulletin {
  seaArea: string;
  inshoreArea: string;
  warningSummary: string;
  windSeaVis: string;
  issueValidUtc: string;
}

const DEFAULT_COASTAL_BULLETIN: MetOfficeCoastalBulletin = {
  seaArea: 'Wight',
  inshoreArea: 'Solent / Hurst to Bembridge',
  warningSummary: 'No gale warning · Strong coastal breeze watch',
  windSeaVis: 'SW 4–5 veer W 5, slight/mod sea, good vis',
  issueValidUtc: 'ISS 12:00Z · VAL 24H',
};

export interface UnifiedWeatherPowerState {
  batteryPct: number;
  batteryV: number;
  netCurrentA: number;
  solarW: number;
  solarArrayRatingW: number;
  freezerTempC: number;
  freezerMode: string;
  roActive: boolean;
  freezerInhibitedDuringRo: boolean;
  baroHpa: number;
  baroHistory3h: number[];
  baroDelta3h: number;
  baroTrend: TelemetryState['baroTrend'];
  windKn: number;
  windAngleDeg: number;
  windShiftDeg3h: number;
}

export interface PassageRunwayResult {
  remainingWh: number;
  netPowerW: number;
  instantNetHours: number | null;
  estDailySolarWh: number;
  estDailyLoadWh: number;
  netDailyBalanceWh: number;
  passage24hRunwayHours: number | null;
  passage24hRunwayDays: number | null;
  weatherCueLevel: 'NOMINAL' | 'WATCH' | 'ALERT';
  cues: string[];
}

export interface GustSquallEvaluation {
  windKn: number;
  gustKn: number;
  gustSpreadKn: number;
  level: 'NOMINAL' | 'WATCH' | 'ALERT';
  badgeLabel: string;
}

export interface BaroDropEvaluation {
  baroHpa: number;
  baroDelta3h: number;
  formattedDelta: string;
  rateLabel: string;
  level: 'NOMINAL' | 'WATCH' | 'ALERT';
}

export interface MultiModelDisagreementResult {
  rows: Array<{
    source: WeatherModelSource;
    windKn: number;
    gustKn: number;
    baroHpa: number;
    windDir: string;
  }>;
  windSpreadKn: number;
  gustSpreadKn: number;
  baroSpreadHpa: number;
  confidence: 'LOW' | 'MOD' | 'HIGH';
  flagged: boolean;
}

export function evaluateGustSquall(windKn: unknown, gustKn: unknown): GustSquallEvaluation {
  const safeWind = Math.max(0, safeNum(windKn, 0));
  const safeGust = Math.max(safeWind, safeNum(gustKn, safeWind));
  const gustSpreadKn = Math.max(0, +(safeGust - safeWind).toFixed(1));

  const isSevereSquall = gustSpreadKn >= 12 || safeGust >= 28 || safeWind >= 22;
  const isElevatedGust = !isSevereSquall && gustSpreadKn >= 8;

  return {
    windKn: safeWind,
    gustKn: safeGust,
    gustSpreadKn,
    level: isSevereSquall ? 'ALERT' : isElevatedGust ? 'WATCH' : 'NOMINAL',
    badgeLabel: isSevereSquall
      ? `SQUALL +${gustSpreadKn.toFixed(0)}k`
      : isElevatedGust
      ? `GUST +${gustSpreadKn.toFixed(0)}k`
      : `+${gustSpreadKn.toFixed(0)}k`,
  };
}

export function evaluateBaroDropRate(
  baroHpa: unknown,
  baroDelta3h: unknown
): BaroDropEvaluation {
  const delta = safeNum(baroDelta3h, 0);
  let rateLabel = 'STEADY';
  let level: 'NOMINAL' | 'WATCH' | 'ALERT' = 'NOMINAL';

  if (delta <= -2.0) {
    rateLabel = 'RAPID FALL';
    level = 'ALERT';
  } else if (delta <= -1.5) {
    rateLabel = 'FALLING FAST';
    level = 'WATCH';
  } else if (delta <= -0.6) {
    rateLabel = 'EASING / FALL';
    level = 'NOMINAL';
  } else if (delta >= 1.5) {
    rateLabel = 'RISING';
    level = 'NOMINAL';
  }

  return {
    baroHpa: safeNum(baroHpa, 1013.0),
    baroDelta3h: delta,
    formattedDelta: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} hPa/3h`,
    rateLabel,
    level,
  };
}

export function evaluateMultiModelDisagreement(
  slotIdx: number,
  forecastsBySource: Record<WeatherModelSource, ForecastSlot[]>
): MultiModelDisagreementResult {
  const rows = MODEL_SOURCES.map((src) => {
    const list =
      forecastsBySource?.[src] ??
      initialForecastSlots[src] ??
      initialForecastSlots['Met Office'];
    const slot = list[slotIdx] ?? list[0] ?? initialForecastSlots['Met Office'][0];
    return {
      source: src,
      windKn: safeNum(slot?.windKn, 15),
      gustKn: safeNum(slot?.gustKn, safeNum(slot?.windKn, 18)),
      baroHpa: safeNum(slot?.baroHpa, 1012),
      windDir: String(slot?.windDir ?? 'SW'),
    };
  });

  const winds = rows.map((r) => r.windKn);
  const gusts = rows.map((r) => r.gustKn);
  const baros = rows.map((r) => r.baroHpa);

  const windSpreadKn = +(Math.max(...winds) - Math.min(...winds)).toFixed(1);
  const gustSpreadKn = +(Math.max(...gusts) - Math.min(...gusts)).toFixed(1);
  const baroSpreadHpa = +(Math.max(...baros) - Math.min(...baros)).toFixed(1);

  const isLowConfidence = windSpreadKn >= 5 || baroSpreadHpa >= 3 || gustSpreadKn >= 8;
  const isModConfidence =
    !isLowConfidence && (windSpreadKn >= 3 || baroSpreadHpa >= 1.8 || gustSpreadKn >= 5);

  const confidence: 'LOW' | 'MOD' | 'HIGH' = isLowConfidence
    ? 'LOW'
    : isModConfidence
    ? 'MOD'
    : 'HIGH';

  return {
    rows,
    windSpreadKn,
    gustSpreadKn,
    baroSpreadHpa,
    confidence,
    flagged: isLowConfidence,
  };
}

export function resolveUnifiedTelemetry(
  raw: Partial<TelemetryState> & {
    solarArrayRatingW?: number;
    freezerMode?: string;
    roActive?: boolean;
    freezerInhibitedDuringRo?: boolean;
    windShiftDeg3h?: number;
    trafficPower?: Partial<TelemetryState['trafficPower']> & {
      solarArrayRatingW?: number;
      freezerMode?: string;
      roActive?: boolean;
      freezerInhibitedDuringRo?: boolean;
    };
    hydroWeather?: Partial<TelemetryState['hydroWeather']> & {
      windShiftDeg3h?: number;
    };
    nav?: Partial<TelemetryState['nav']> & {
      windKn?: number;
      windAngleDeg?: number;
      windShiftDeg3h?: number;
    };
  }
): UnifiedWeatherPowerState {
  const tp = raw?.trafficPower ?? {};
  const hw = raw?.hydroWeather ?? {};
  const nav = raw?.nav ?? {};

  const batteryV = safeNum(tp?.batteryV ?? raw?.batteryV, 13.3);
  const batteryPct = clampNum(
    safeNum(tp?.batteryPct ?? raw?.batteryPct, ((batteryV - 12.0) / 1.4) * 100),
    0,
    100
  );
  const netCurrentA = safeNum(tp?.netCurrentA ?? raw?.netCurrentA, 6.8);
  const solarW = Math.max(0, safeNum(tp?.solarW ?? raw?.solarW, 145));
  const solarArrayRatingW = Math.max(
    100,
    safeNum(tp?.solarArrayRatingW ?? raw?.solarArrayRatingW, 280)
  );
  const freezerTempC = safeNum(tp?.freezerTempC ?? raw?.freezerTempC, -18.0);
  const freezerMode = tp?.freezerMode ?? raw?.freezerMode ?? 'Eco 45W';
  const roActive = Boolean(tp?.roActive ?? raw?.roActive ?? false);
  const freezerInhibitedDuringRo = Boolean(
    tp?.freezerInhibitedDuringRo ?? raw?.freezerInhibitedDuringRo ?? roActive
  );

  const rawBaroHpa = safeNum(hw?.baroHpa ?? raw?.baroHpa, 1016);
  const rawHistory = Array.isArray(hw?.baroHistory3h)
    ? hw.baroHistory3h
    : Array.isArray(raw?.baroHistory3h)
    ? raw.baroHistory3h
    : [1017, 1017, 1016, rawBaroHpa];
  const baroHistory3h =
    rawHistory.length > 0
      ? rawHistory.map((v) => safeNum(v, rawBaroHpa))
      : [rawBaroHpa, rawBaroHpa];

  const oldestBaro = baroHistory3h[0];
  const baroDelta3h = +(rawBaroHpa - oldestBaro).toFixed(1);
  const baroTrend = inferBaroTrend(baroDelta3h, hw?.baroTrend ?? raw?.baroTrend);

  const windKn = Math.max(0, safeNum(hw?.windKn ?? nav?.windKn ?? raw?.windKn, 16.0));
  const windAngleDeg = safeNum(
    hw?.windAngleDeg ?? nav?.windAngleDeg ?? raw?.windAngleDeg,
    -35
  );
  const windShiftDeg3h = safeNum(
    hw?.windShiftDeg3h ?? nav?.windShiftDeg3h ?? raw?.windShiftDeg3h,
    12
  );

  return {
    batteryPct,
    batteryV,
    netCurrentA,
    solarW,
    solarArrayRatingW,
    freezerTempC,
    freezerMode,
    roActive,
    freezerInhibitedDuringRo,
    baroHpa: rawBaroHpa,
    baroHistory3h,
    baroDelta3h,
    baroTrend,
    windKn,
    windAngleDeg,
    windShiftDeg3h,
  };
}

export function computePassageRunwayAndWeather({
  batteryPct,
  batteryV,
  netCurrentA,
  solarW,
  solarArrayRatingW,
  freezerTempC,
  roActive,
  freezerInhibitedDuringRo,
  baroDelta3h,
  baroTrend,
  windKn,
  windShiftDeg3h,
}: UnifiedWeatherPowerState): PassageRunwayResult {
  const clampedPct = clampNum(safeNum(batteryPct, 84), 0, 100);
  const remainingWh = (clampedPct / 100) * USABLE_BANK_WH_80_DOD;

  const netPowerW = safeNum(netCurrentA, 0) * safeNum(batteryV, 13.2);
  const instantNetHours =
    netPowerW < -0.5 ? Math.max(0.1, remainingWh / Math.abs(netPowerW)) : null;

  const safeArrayW = Math.max(100, safeNum(solarArrayRatingW, 280));
  const instantaneousRatio = clampNum(safeNum(solarW, 0) / safeArrayW, 0, 1.15);
  const effectiveYieldWhPerWDay = clampNum(
    UK_SOLAR_YIELD_MIN + instantaneousRatio * (UK_SOLAR_YIELD_MAX - UK_SOLAR_YIELD_MIN),
    UK_SOLAR_YIELD_MIN,
    UK_SOLAR_YIELD_MAX
  );
  const estDailySolarWh =
    safeArrayW * effectiveYieldWhPerWDay * (0.45 + 0.55 * instantaneousRatio);

  const freezerAdjustmentWhDay =
    freezerTempC < -19.5 ? 45 : freezerTempC > -16.5 ? -25 : 0;
  const roPassageAllowanceWh = roActive
    ? (RO_LOAD_W_AT_12V8 - (freezerInhibitedDuringRo ? 35 : 0)) * 1.5
    : 0;
  const estDailyLoadWh = Math.max(
    450,
    TYPICAL_QUIET_OFFSHORE_WH_DAY + freezerAdjustmentWhDay + roPassageAllowanceWh
  );

  const netDailyBalanceWh = estDailySolarWh - estDailyLoadWh;
  const passage24hRunwayHours =
    netDailyBalanceWh < -1
      ? Math.max(0.5, (remainingWh / Math.abs(netDailyBalanceWh)) * 24)
      : null;
  const passage24hRunwayDays =
    passage24hRunwayHours !== null ? passage24hRunwayHours / 24 : null;

  const absWindShift = Math.abs(safeNum(windShiftDeg3h, 0));
  const fallingPressureCue = baroTrend === 'FALLING' || baroDelta3h <= -1.5;
  const windShiftCue = absWindShift >= 25 || (windKn >= 22 && absWindShift >= 15);
  const tightSocWithLowSolar = clampedPct < 45 && (solarW < 60 || netPowerW < -45);
  const roHeadroomContention = roActive && (clampedPct < 55 || solarW < 160);

  let weatherCueLevel: 'NOMINAL' | 'WATCH' | 'ALERT' = 'NOMINAL';
  const cues: string[] = [];

  if (
    (baroDelta3h <= -2.0 && windKn >= 18) ||
    (tightSocWithLowSolar && fallingPressureCue)
  ) {
    weatherCueLevel = 'ALERT';
  } else if (
    fallingPressureCue ||
    windShiftCue ||
    tightSocWithLowSolar ||
    roHeadroomContention
  ) {
    weatherCueLevel = 'WATCH';
  }

  if (baroDelta3h <= -1.5 || baroTrend === 'FALLING') {
    cues.push(
      `Baro ${baroDelta3h >= 0 ? '+' : ''}${baroDelta3h.toFixed(1)}hPa/3h (${baroTrend})`
    );
  }
  if (windShiftCue) {
    const dirLabel = windShiftDeg3h >= 0 ? 'veer' : 'back';
    cues.push(`Wind ${dirLabel} ${absWindShift.toFixed(0)}° @ ${windKn.toFixed(0)}kn`);
  }
  if (tightSocWithLowSolar) {
    cues.push(`SoC ${clampedPct.toFixed(0)}% · ${solarW.toFixed(0)}W solar`);
  }
  if (roHeadroomContention) {
    cues.push(`RO ~${RO_LOAD_W_AT_12V8}W · 65L freezer inhibit`);
  }

  return {
    remainingWh,
    netPowerW,
    instantNetHours,
    estDailySolarWh,
    estDailyLoadWh,
    netDailyBalanceWh,
    passage24hRunwayHours,
    passage24hRunwayDays,
    weatherCueLevel,
    cues,
  };
}

function BaroWindSolarRunwayDial({
  unified,
  runway,
}: {
  unified: UnifiedWeatherPowerState;
  runway: PassageRunwayResult;
}) {
  const cx = 64;
  const cy = 64;
  const rOuter = 50;
  const rInner = 35;

  const baroNorm = clampNum((unified.baroHpa - 985) / 50, 0, 1);
  const baroDeg = -150 + baroNorm * 120;
  const baroRad = ((baroDeg - 90) * Math.PI) / 180;
  const bx = cx + (rOuter - 7) * Math.cos(baroRad);
  const by = cy + (rOuter - 7) * Math.sin(baroRad);

  const windDeg = normalize360(unified.windAngleDeg);
  const windRad = ((windDeg - 90) * Math.PI) / 180;
  const wx = cx + (rInner - 6) * Math.cos(windRad);
  const wy = cy + (rInner - 6) * Math.sin(windRad);

  const socFrac = clampNum(unified.batteryPct, 0, 100) / 100;
  const circumference = 2 * Math.PI * rOuter;
  const strokeDashoffset = circumference * (1 - socFrac);

  const runwayText =
    runway.passage24hRunwayHours !== null
      ? `${runway.passage24hRunwayHours.toFixed(0)}h / ${runway.passage24hRunwayDays?.toFixed(1)}d`
      : '24h+ SURPLUS';

  const badgeStyle =
    runway.weatherCueLevel === 'ALERT'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : runway.weatherCueLevel === 'WATCH'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/75 p-2 font-mono text-[10px] tabular-nums">
      <div className="flex items-center gap-2.5">
        <svg
          viewBox="0 0 128 128"
          className="h-20 w-20 shrink-0"
          role="img"
          aria-label="Barometric tendency, wind shift, and LiFePO4 solar runway dial"
        >
          <circle cx={cx} cy={cy} r={rOuter} fill="#05080D" stroke="#1E293B" strokeWidth="5" />
          <circle
            cx={cx}
            cy={cy}
            r={rOuter}
            fill="none"
            stroke={unified.batteryPct < 45 ? '#F59E0B' : '#22C55E'}
            strokeWidth="3.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
          <circle
            cx={cx}
            cy={cy}
            r={rInner}
            fill="#090D14"
            stroke="#38BDF8"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeDasharray="2 3"
          />
          <line
            x1={cx}
            y1={cy}
            x2={bx}
            y2={by}
            stroke={unified.baroTrend === 'FALLING' ? '#F59E0B' : '#38BDF8'}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx={bx} cy={by} r="3" fill="#38BDF8" />
          <line
            x1={cx}
            y1={cy}
            x2={wx}
            y2={wy}
            stroke="#22C55E"
            strokeWidth="1.8"
            strokeDasharray="3 2"
          />
          <circle cx={wx} cy={wy} r="3.2" fill="#22C55E" />
          <text x={cx} y={cy - 3} textAnchor="middle" fontSize="7" fontWeight="700" fill="#94A3B8">
            RUNWAY
          </text>
          <text x={cx} y={cy + 7} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#F8FAFC">
            {runwayText}
          </text>
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#22C55E">
            {Math.round(unified.batteryPct)}% · {Math.round(runway.remainingWh)}Wh
          </text>
        </svg>

        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-sans text-[10px] font-bold text-[#F8FAFC]">
              BARO · WIND · 12V 280Ah RUNWAY
            </span>
            <span className={`rounded border px-1.5 py-0.2 text-[8px] font-bold ${badgeStyle}`}>
              {runway.weatherCueLevel} · {unified.baroTrend}
            </span>
          </div>
          <div className="text-[#F8FAFC]">
            {unified.baroHpa.toFixed(1)}hPa ({unified.baroDelta3h >= 0 ? '+' : ''}
            {unified.baroDelta3h.toFixed(1)}/3h) · {unified.windKn.toFixed(1)}kn @{' '}
            {String(Math.round(windDeg)).padStart(3, '0')}° (
            {unified.windShiftDeg3h >= 0 ? '+' : ''}
            {unified.windShiftDeg3h.toFixed(0)}°)
          </div>
          <div className="text-[#38BDF8]">
            SOLAR {Math.round(unified.solarW)}W (~{Math.round(runway.estDailySolarWh)}Wh/d) vs 65L
            ECO 45W ~{Math.round(runway.estDailyLoadWh)}Wh/d
          </div>
          <div className="text-[#94A3B8]">
            NET {runway.netPowerW >= 0 ? `+${runway.netPowerW.toFixed(0)}W` : `${runway.netPowerW.toFixed(0)}W`} ·{' '}
            {runway.instantNetHours !== null
              ? `Live ${runway.instantNetHours.toFixed(1)}h`
              : 'Net surplus'}
          </div>
        </div>
      </div>

      {runway.cues.length > 0 && (
        <div className={`max-w-[210px] rounded border px-2 py-1 text-[9px] font-bold ${badgeStyle}`}>
          {runway.cues.join(' · ')}
        </div>
      )}
    </div>
  );
}

function SquallModelConfidenceSubsection({
  gustEval,
  baroEval,
  modelSpread,
  primarySource,
  bulletin,
}: {
  gustEval: GustSquallEvaluation;
  baroEval: BaroDropEvaluation;
  modelSpread: MultiModelDisagreementResult;
  primarySource: WeatherModelSource;
  bulletin: MetOfficeCoastalBulletin;
}) {
  const gustBoxStyle =
    gustEval.level === 'ALERT'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : gustEval.level === 'WATCH'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-white/15 bg-[#090A0D] text-[#F8FAFC]';

  const baroBoxStyle =
    baroEval.level === 'ALERT'
      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
      : baroEval.level === 'WATCH'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : 'border-white/15 bg-[#090A0D] text-[#38BDF8]';

  const confBoxStyle =
    modelSpread.confidence === 'LOW'
      ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
      : modelSpread.confidence === 'MOD'
      ? 'border-[#38BDF8]/50 bg-[#0B1926] text-[#38BDF8]'
      : 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]';

  return (
    <section
      aria-label="Squall, 3h pressure drop, and multi-model spread"
      className="rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2 font-mono text-[9px] tabular-nums"
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 border-b border-white/10 pb-1">
        <span className="font-sans text-[10px] font-bold text-[#F8FAFC]">
          SQUALL · 3H ΔP · MULTI-MODEL SPREAD
        </span>
        <span className={`rounded border px-1.5 py-0.5 text-[8px] font-bold ${confBoxStyle}`}>
          {modelSpread.flagged
            ? `LOW CONF · SPREAD ${modelSpread.windSpreadKn}k / ${modelSpread.baroSpreadHpa}hPa`
            : `${modelSpread.confidence} CONF · MODEL SPREAD ${modelSpread.windSpreadKn}k / ${modelSpread.baroSpreadHpa}hPa`}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <div className={`rounded border px-2 py-1 ${gustBoxStyle}`}>
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase opacity-75">GUST SPREAD</span>
            <span className="text-[8px] font-bold">{gustEval.level}</span>
          </div>
          <div className="mt-0.5 text-[11px] font-bold">
            +{gustEval.gustSpreadKn.toFixed(0)}kn ({gustEval.windKn}/{gustEval.gustKn}k)
          </div>
        </div>

        <div className={`rounded border px-2 py-1 ${baroBoxStyle}`}>
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase opacity-75">3H BARO RATE</span>
            <span className="text-[8px] font-bold">{baroEval.rateLabel}</span>
          </div>
          <div className="mt-0.5 text-[11px] font-bold">{baroEval.formattedDelta}</div>
        </div>

        <div className={`rounded border px-2 py-1 ${confBoxStyle}`}>
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase opacity-75">3-MODEL DELTA</span>
            <span className="text-[8px] font-bold">{modelSpread.confidence}</span>
          </div>
          <div className="mt-0.5 truncate text-[10px] font-bold">
            W {modelSpread.windSpreadKn}k · G {modelSpread.gustSpreadKn}k · P {modelSpread.baroSpreadHpa}hPa
          </div>
        </div>
      </div>

      <div className="mt-1.5 grid grid-cols-3 gap-1">
        {modelSpread.rows.map((row) => {
          const isPrimary = row.source === primarySource;
          const rSpread = evaluateGustSquall(row.windKn, row.gustKn);
          return (
            <div
              key={row.source}
              className={`truncate rounded border px-1.5 py-0.5 text-[8px] ${
                isPrimary
                  ? 'border-[#38BDF8]/60 bg-[#0B1926] font-bold text-[#F8FAFC]'
                  : 'border-white/10 bg-[#090A0D] text-[#94A3B8]'
              }`}
            >
              <span>{row.source}:</span>{' '}
              <span className="text-[#F8FAFC]">
                {row.windKn}/{row.gustKn}k
              </span>{' '}
              <span className="text-[#F59E0B]">(+{rSpread.gustSpreadKn.toFixed(0)}k)</span>{' '}
              <span className="text-[#38BDF8]">{row.baroHpa.toFixed(1)}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 rounded border border-[#38BDF8]/25 bg-[#090A0D] px-2 py-1 text-[8px] text-[#CBD5E1]">
        <span className="truncate">
          <b className="text-[#38BDF8]">{bulletin.seaArea} / {bulletin.inshoreArea}:</b>{' '}
          {bulletin.warningSummary} · {bulletin.windSeaVis}
        </span>
        <span className="shrink-0 text-[#F59E0B]">{bulletin.issueValidUtc}</span>
      </div>
    </section>
  );
}

const WEATHER_OPTIONS = Object.keys(MET_OFFICE_WEATHER) as MetOfficeWeatherLabel[];

export function WeatherForecastPanel({
  telemetry,
  onUpdateBaro,
  alert,
  staleFeed,
  telemetryStatus,
  onNotify,
  bulletin = DEFAULT_COASTAL_BULLETIN,
}: {
  telemetry: TelemetryState;
  onUpdateBaro: (
    nextHpa: number,
    nextHistory3h: number[],
    nextTrend: TelemetryState['baroTrend']
  ) => void;
  alert: string;
  staleFeed: boolean;
  telemetryStatus: string;
  onNotify: (msg: string) => void;
  bulletin?: MetOfficeCoastalBulletin;
}) {
  const [source, setSource] = useState<WeatherModelSource>('Met Office');
  const [viewMode, setViewMode] = useState<'forecast' | 'satellite'>('forecast');
  const [forecastsBySource, setForecastsBySource] = useState(initialForecastSlots);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [satIdx, setSatIdx] = useState(0);
  const [autoFetchWeather, setAutoFetchWeather] = useState(true);
  const [lastApiSyncUtc, setLastApiSyncUtc] = useState('14:30 UTC');

  const unified = useMemo(() => resolveUnifiedTelemetry(telemetry), [telemetry]);
  const runway = useMemo(() => computePassageRunwayAndWeather(unified), [unified]);

  const setDrift = useMemo(
    () =>
      computeSetDriftLeeway({
        stw: safeNum(telemetry?.nav?.stwKn ?? telemetry?.stwKn, 5.4),
        hdg: safeNum(telemetry?.nav?.hdgDeg ?? telemetry?.hdgDeg, 252),
        sog: safeNum(telemetry?.nav?.sogKn ?? telemetry?.sogKn, 5.5),
        cog: safeNum(telemetry?.nav?.cogDeg ?? telemetry?.cogDeg, 242),
      }),
    [telemetry]
  );

  const shoal = useMemo(
    () =>
      evaluateShoalCoupling({
        depthM: safeNum(telemetry?.nav?.depthM ?? telemetry?.depthM, 12.8),
        draftM: 2.0,
        bufferM: 0.8,
        setDeg: setDrift.setDeg,
        driftKn: setDrift.driftKn,
        leewayDeg: setDrift.leewayDeg,
        cog: safeNum(telemetry?.nav?.cogDeg ?? telemetry?.cogDeg, 242),
        tideStatus: telemetry?.nav?.tideStatus ?? telemetry?.tideStatus ?? 'UnverifiedMissingData',
      }),
    [telemetry, setDrift]
  );

  const slots = forecastsBySource[source] ?? initialForecastSlots['Met Office'];
  const safeSlotIdx = Math.min(selectedSlotIdx, Math.max(0, slots.length - 1));
  const activeSlot = slots[safeSlotIdx] ?? slots[0];
  const activeWx = MET_OFFICE_WEATHER[activeSlot.weatherLabel] ?? {
    emoji: '⛅',
    group: 'Dry / Mixed',
    note: activeSlot.note,
  };
  const activeSat = satFrames[satIdx % satFrames.length];
  const activeSatWx = MET_OFFICE_WEATHER[activeSat.weatherLabel] ?? {
    emoji: '⛅',
    group: 'Dry / Mixed',
    note: activeSat.summary,
  };

  const gustEval = useMemo(
    () => evaluateGustSquall(activeSlot.windKn, activeSlot.gustKn),
    [activeSlot.windKn, activeSlot.gustKn]
  );

  const slotBaroDelta3h = useMemo(() => {
    if (safeSlotIdx === 0) return unified.baroDelta3h;
    const prevSlot = slots[Math.max(0, safeSlotIdx - 1)] ?? activeSlot;
    return +(
      safeNum(activeSlot.baroHpa, unified.baroHpa) -
      safeNum(prevSlot.baroHpa, unified.baroHpa)
    ).toFixed(1);
  }, [safeSlotIdx, slots, activeSlot, unified.baroDelta3h, unified.baroHpa]);

  const baroEval = useMemo(
    () => evaluateBaroDropRate(activeSlot.baroHpa, slotBaroDelta3h),
    [activeSlot.baroHpa, slotBaroDelta3h]
  );

  const modelSpread = useMemo(
    () => evaluateMultiModelDisagreement(safeSlotIdx, forecastsBySource),
    [safeSlotIdx, forecastsBySource]
  );

  const applyBarometerReading = (nextHpa: number) => {
    const clampedHpa = Math.round(clampNum(nextHpa, 970, 1050));
    const baseHistory =
      Array.isArray(telemetry?.baroHistory3h) && telemetry.baroHistory3h.length >= 2
        ? telemetry.baroHistory3h
        : [clampedHpa, clampedHpa, clampedHpa, clampedHpa];
    const nextHistory = [...baseHistory.slice(1), clampedHpa];
    const delta = clampedHpa - nextHistory[0];
    const nextTrend = inferBaroTrend(delta);
    onUpdateBaro(clampedHpa, nextHistory, nextTrend);
  };

  const updateSelectedSlot = (patch: Partial<ForecastSlot>) => {
    setForecastsBySource((prev) => {
      const currentList = prev[source] ?? initialForecastSlots[source];
      const nextList = currentList.map((item, idx) =>
        idx === safeSlotIdx ? { ...item, ...patch } : item
      );
      return { ...prev, [source]: nextList };
    });
  };

  const syncFromSlot = (slot: ForecastSlot) => {
    applyBarometerReading(slot.baroHpa);
    const utcNow = new Date().toISOString().slice(11, 16) + ' UTC';
    setLastApiSyncUtc(utcNow);
    onNotify(
      `${source} ${slot.label}: ${slot.weatherLabel} · ${slot.windKn}/${slot.gustKn}kn (${slot.windDir}) · ${slot.baroHpa}hPa`
    );
  };

  const stepBaro = (delta: number) => {
    const next = unified.baroHpa + delta;
    applyBarometerReading(next);
    onNotify(`Barometer updated to ${Math.round(clampNum(next, 970, 1050))} hPa.`);
  };

  return (
    <div className="flex h-full flex-col justify-between gap-1.5 overflow-auto bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1">
        <div className="flex flex-wrap items-center gap-1">
          {MODEL_SOURCES.map((src) => {
            const active = source === src;
            return (
              <button
                key={src}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSource(src);
                  setSelectedSlotIdx(0);
                }}
                className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#0B1926] text-[#38BDF8]'
                }`}
              >
                {src}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            aria-pressed={viewMode === 'forecast'}
            onClick={() => setViewMode('forecast')}
            className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold ${
              viewMode === 'forecast'
                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#090A0D]'
                : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
            }`}
          >
            Forecast
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'satellite'}
            onClick={() => setViewMode('satellite')}
            className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold ${
              viewMode === 'satellite'
                ? 'border-[#22C55E] bg-[#22C55E] text-[#090A0D]'
                : 'border-[#22C55E]/40 bg-[#09150E] text-[#22C55E]'
            }`}
          >
            Sat / IR
          </button>
          <button
            type="button"
            aria-pressed={autoFetchWeather}
            onClick={() => {
              const next = !autoFetchWeather;
              setAutoFetchWeather(next);
              onNotify(
                next
                  ? `Auto weather sync enabled (${source} · ${lastApiSyncUtc}).`
                  : 'Auto weather sync paused (manual/cached mode).'
              );
            }}
            className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
              autoFetchWeather
                ? 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
                : 'border-white/20 bg-[#0D0E12] text-[#94A3B8]'
            }`}
          >
            {autoFetchWeather ? 'AUTO' : 'MAN'}
          </button>
        </div>
      </div>

      <BaroWindSolarRunwayDial unified={unified} runway={runway} />

      <SquallModelConfidenceSubsection
        gustEval={gustEval}
        baroEval={baroEval}
        modelSpread={modelSpread}
        primarySource={source}
        bulletin={bulletin}
      />

      {viewMode === 'forecast' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col justify-between rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-[#F8FAFC]">
                {source} · {activeSlot.label}
              </span>
              <span className="rounded bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] text-[#38BDF8]">
                {activeWx.group} · {lastApiSyncUtc}
              </span>
            </div>

            <div className="my-1 flex items-center justify-between gap-2 rounded border border-white/10 bg-[#090A0D] px-2 py-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xl leading-none" role="img" aria-label={activeSlot.weatherLabel}>
                  {activeWx.emoji}
                </span>
                <div>
                  <div className="text-xs font-bold text-[#F8FAFC]">{activeSlot.weatherLabel}</div>
                  <div className="text-[10px] text-[#94A3B8]">{activeSlot.note}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => syncFromSlot(activeSlot)}
                className="shrink-0 cursor-pointer rounded border border-[#38BDF8] bg-[#0B1926] px-2 py-1 text-[9px] font-bold text-[#38BDF8]"
              >
                Apply Slot
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 font-mono text-[9px] sm:grid-cols-4">
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">WIND/GUST</span>
                <span className="font-bold text-[#F8FAFC]">
                  {activeSlot.windKn}/{activeSlot.gustKn}k
                </span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">SPREAD / ΔP</span>
                <span className="font-bold text-[#F59E0B]">
                  +{gustEval.gustSpreadKn.toFixed(0)}k · {baroEval.baroDelta3h >= 0 ? '+' : ''}
                  {baroEval.baroDelta3h.toFixed(1)}
                </span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">RAIN / SEA</span>
                <span className="font-bold text-[#22C55E]">
                  {activeSlot.rainMm}mm·{activeSlot.waveM}m
                </span>
              </div>
              <div className="rounded bg-[#090A0D] p-1">
                <span className="block text-[8px] text-[#94A3B8]">SOLAR W/m²</span>
                <span className="font-bold text-[#38BDF8]">{activeSlot.solarWm2}</span>
              </div>
            </div>

            <div className="mt-1.5 grid grid-cols-5 gap-1">
              {slots.map((slot, idx) => {
                const isSel = idx === safeSlotIdx;
                const wx = MET_OFFICE_WEATHER[slot.weatherLabel];
                const sGust = evaluateGustSquall(slot.windKn, slot.gustKn);
                const sModel = evaluateMultiModelDisagreement(idx, forecastsBySource);
                const slotBorder =
                  sGust.level === 'ALERT'
                    ? 'border-[#EF4444]/70 bg-[#240B0E]/60'
                    : sGust.level === 'WATCH'
                    ? 'border-[#F59E0B]/60 bg-[#261B0A]/60'
                    : isSel
                    ? 'border-[#38BDF8] bg-[#0B1926]'
                    : 'border-white/15 bg-[#090A0D]';

                return (
                  <button
                    key={slot.label}
                    type="button"
                    onClick={() => setSelectedSlotIdx(idx)}
                    className={`cursor-pointer rounded border px-1 py-1 text-center font-mono text-[9px] ${slotBorder} ${
                      isSel ? 'ring-1 ring-[#38BDF8] font-bold text-[#F8FAFC]' : 'text-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center justify-between px-0.5 text-[8px]">
                      <span>{slot.label}</span>
                      <span
                        className={
                          sGust.level === 'ALERT'
                            ? 'text-[#EF4444] font-bold'
                            : sGust.level === 'WATCH'
                            ? 'text-[#F59E0B] font-bold'
                            : 'text-[#38BDF8]'
                        }
                      >
                        +{sGust.gustSpreadKn.toFixed(0)}k
                      </span>
                    </div>
                    <div className="text-xs leading-tight">{wx?.emoji ?? '⛅'}</div>
                    <div className="truncate text-[8px] text-[#F8FAFC]">
                      {slot.windKn}/{slot.gustKn}k{sModel.flagged ? ' · !M' : ''}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-1.5 flex items-center gap-1.5">
              <label htmlFor="wx-condition-select" className="sr-only">
                Weather condition
              </label>
              <select
                id="wx-condition-select"
                value={activeSlot.weatherLabel}
                onChange={(e) => {
                  const nextLabel = e.target.value as MetOfficeWeatherLabel;
                  updateSelectedSlot({
                    weatherLabel: nextLabel,
                    note: MET_OFFICE_WEATHER[nextLabel]?.note ?? activeSlot.note,
                  });
                }}
                className="min-w-0 flex-1 rounded border border-[#F59E0B]/40 bg-[#090A0D] px-1.5 py-1 text-[10px] text-[#F8FAFC]"
              >
                {WEATHER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {MET_OFFICE_WEATHER[opt].emoji} {opt}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => stepBaro(-2)}
                className="cursor-pointer rounded border border-[#EF4444]/60 bg-[#240B0E] px-1.5 py-1 font-mono text-[9px] font-bold text-[#EF4444]"
              >
                -2hPa
              </button>
              <button
                type="button"
                onClick={() => stepBaro(2)}
                className="cursor-pointer rounded border border-[#22C55E]/60 bg-[#09150E] px-1.5 py-1 font-mono text-[9px] font-bold text-[#22C55E]"
              >
                +2hPa
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <BarometerGauge
              hpa={unified.baroHpa}
              trend={unified.baroTrend}
              history3h={unified.baroHistory3h}
            />
            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2 font-mono text-[9px]">
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">ALERT / SHOAL</span>
                <span className="font-bold text-[#F8FAFC]">
                  {alert} · {shoal.alertLevel}
                </span>
              </div>
              <div className="mt-0.5 flex justify-between">
                <span className="text-[#94A3B8]">SET / DRIFT</span>
                <span className="text-[#38BDF8]">
                  {String(Math.round(setDrift.setDeg)).padStart(3, '0')}° ·{' '}
                  {setDrift.driftKn.toFixed(1)}k
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col justify-between rounded-lg border border-[#22C55E]/40 bg-[#070B10] p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold text-[#22C55E]">
              {activeSat.step} · {activeSat.satSource} · IR {activeSat.irTemp}
            </span>
            <div className="flex gap-1">
              {satFrames.map((frame, idx) => (
                <button
                  key={frame.step}
                  type="button"
                  onClick={() => setSatIdx(idx)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    idx === satIdx % satFrames.length
                      ? 'border-[#22C55E] bg-[#22C55E] text-[#090A0D]'
                      : 'border-[#22C55E]/40 bg-[#090A0D] text-[#22C55E]'
                  }`}
                >
                  {frame.step}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 320 120" className="my-1 h-28 w-full rounded bg-[#05080D]">
            <rect x="0" y="0" width="320" height="120" fill="#05080D" />
            <ellipse
              cx={160 + activeSat.frontOffsetX}
              cy={activeSat.cloudBandY}
              rx="95"
              ry="22"
              fill="#38BDF8"
              fillOpacity="0.22"
              stroke="#38BDF8"
              strokeDasharray="4 3"
            />
            <text x="12" y="18" fontSize="9" fill="#94A3B8" className="font-mono">
              {activeSatWx.emoji} {activeSat.weatherLabel} · RAIN {activeSat.rainMm}mm/h
            </text>
          </svg>

          <div className="truncate font-mono text-[10px] text-[#F8FAFC]">{activeSat.summary}</div>
        </div>
      )}

      <div className="truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[10px] font-bold text-[#38BDF8]">
        {telemetryStatus} · {source} · {lastApiSyncUtc}
      </div>
    </div>
  );
}
