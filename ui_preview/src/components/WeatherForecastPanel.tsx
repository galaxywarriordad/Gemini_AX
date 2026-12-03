import { useState, type PointerEvent } from 'react';
import { BarometerGauge } from '@/components/HelmGauges';
import {
  initialForecastSlots,
  MET_OFFICE_WEATHER,
  satFrames,
  type ForecastSlot,
  type MetOfficeWeatherLabel,
  type TelemetryState,
} from '@/types/marineUi';

export function WeatherForecastPanel({
  telemetry,
  onUpdateBaro,
  alert,
  staleFeed,
  telemetryStatus,
  onNotify,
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
}) {
  const [paneMode, setPaneMode] = useState<'forecast' | 'satellite'>('forecast');
  const [weatherTransport, setWeatherTransport] = useState<'mock' | 'live'>('mock');
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const [satIdx, setSatIdx] = useState(0);
  const [source, setSource] = useState<'Open-Meteo' | 'Met Office' | 'EUMETSAT'>('Met Office');
  const [slotsBySource, setSlotsBySource] = useState(initialForecastSlots);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [fetchNote, setFetchNote] = useState(
    'Mock mode active · Key stays in proxy server .env (never in GitHub)'
  );

  const slots = slotsBySource[source];
  const activeSlot = slots[selectedSlotIdx] ?? slots[0];
  const activeSlotMeta = MET_OFFICE_WEATHER[activeSlot.weatherLabel];
  const activeSat = satFrames[satIdx] ?? satFrames[0];
  const activeSatMeta = MET_OFFICE_WEATHER[activeSat.weatherLabel];
  const effectiveStale = staleFeed || !telemetry.hydroWeather.msiHealth.valid;

  const handleWeatherPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setSwipeStartX(e.clientX);
  };

  const handleWeatherPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (swipeStartX === null) return;
    const dx = e.clientX - swipeStartX;
    setSwipeStartX(null);
    if (Math.abs(dx) >= 45) {
      setPaneMode(dx < 0 ? 'satellite' : 'forecast');
    }
  };

  const mapWeatherStringToLabel = (raw?: string): MetOfficeWeatherLabel => {
    const s = (raw || '').toLowerCase();
    if (s.includes('snow')) return 'Light snow / Heavy snow';
    if (s.includes('sleet') || s.includes('hail')) return 'Sleet / Hail';
    if (s.includes('thunder') && s.includes('shower')) return 'Thunder shower';
    if (s.includes('thunder')) return 'Thunder';
    if (s.includes('heavy rain') && s.includes('shower')) return 'Heavy rain shower (day)';
    if (s.includes('heavy rain')) return 'Heavy rain';
    if (s.includes('shower') && s.includes('night')) return 'Light rain shower (night)';
    if (s.includes('shower')) return 'Light rain shower (day)';
    if (s.includes('drizzle') || s.includes('light rain') || s.includes('rain')) {
      return 'Drizzle / Light rain';
    }
    if (s.includes('fog') || s.includes('mist')) return 'Mist / Fog';
    if (s.includes('overcast')) return 'Overcast';
    if (s.includes('clear night')) return 'Clear night';
    if (s.includes('partly cloudy') && s.includes('night')) return 'Partly cloudy (night)';
    if (s.includes('sunny') && s.includes('interval')) return 'Sunny intervals';
    if (s.includes('sunny')) return 'Sunny day';
    return 'Cloudy';
  };

  const applyMockForecast = () => {
    setSlotsBySource(initialForecastSlots);
    setSelectedSlotIdx(0);
    const h3 = telemetry.baroHistory3h.length >= 2 ? telemetry.baroHistory3h : [1017, 1017, 1016, 1016];
    onUpdateBaro(h3[h3.length - 1], h3, telemetry.baroTrend);
    setFetchNote('Mock mode active · Local preset data (no network call)');
    onNotify('Switched weather panel to Mock mode.');
  };

  const syncProxyWeather = async (lane: 'routine' | 'hazard' | 'ai' = 'routine') => {
    if (weatherTransport === 'mock') {
      applyMockForecast();
      return;
    }
    setFetching(true);
    const sensorLat = 50.74;
    const sensorLon = -1.38;
    try {
      const res = await fetch(
        `/api/weather?lat=${encodeURIComponent(sensorLat)}&lon=${encodeURIComponent(sensorLon)}&lane=${encodeURIComponent(lane)}`
      );
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !Array.isArray(data.hourly) || data.hourly.length === 0) {
        const msg = data?.error || data?.gateNote || `Proxy status ${res.status}`;
        setFetchNote(`Kept cached/mock forecast (${msg})`);
        onNotify(`Live /api/weather fallback: ${msg}`);
        return;
      }

      const labels = ['+3h', '+6h', '+12h', '+24h', '+48h'];
      const indices = [0, 1, 2, 3, 4].map((n) => Math.min(data.hourly.length - 1, n));
      const waves: number[] = Array.isArray(data?.marine?.wave_height)
        ? data.marine.wave_height
        : [];

      const nextSlots: ForecastSlot[] = indices.map((idx, i) => {
        const row = data.hourly[idx] || data.hourly[0];
        const kn = typeof row.windKn === 'number' ? row.windKn : 14.0;
        const gKn = typeof row.gustKn === 'number' ? row.gustKn : +(kn * 1.3).toFixed(1);
        const hpa =
          typeof row.mslpHpa === 'number' ? Math.round(row.mslpHpa) : telemetry.baroHpa;
        const rainMm = typeof row.precipMm === 'number' ? row.precipMm : 0;
        const waveM =
          typeof waves[idx] === 'number'
            ? +waves[idx].toFixed(1)
            : +Math.max(0.4, kn * 0.065).toFixed(1);
        const wLabel = mapWeatherStringToLabel(row.weather);
        return {
          label: labels[i],
          weatherLabel: wLabel,
          windKn: kn,
          gustKn: gKn,
          windDir:
            typeof row.windDirDeg === 'number' ? `${Math.round(row.windDirDeg)}°` : 'SW 225°',
          baroHpa: hpa,
          rainMm,
          waveM,
          solarWm2: Math.max(40, 320 - Math.round(rainMm * 55)),
          note: `${wLabel} · ${kn} kn`,
        };
      });

      const h3 = [0, 1, 2, 3].map((i) => {
        const r = data.hourly[Math.min(data.hourly.length - 1, i)];
        return typeof r?.mslpHpa === 'number' ? Math.round(r.mslpHpa) : telemetry.baroHpa;
      });
      const diff3h = h3[3] - h3[0];
      const trend: TelemetryState['baroTrend'] =
        diff3h <= -1.5 ? 'FALLING' : diff3h >= 1.5 ? 'RISING' : 'STEADY';
      onUpdateBaro(h3[3], h3, trend);

      setSlotsBySource((prev) => ({ ...prev, 'Met Office': nextSlots }));
      setSource('Met Office');
      setSelectedSlotIdx(0);
      const qRem = data?.quota?.remaining;
      setFetchNote(
        `Live /api/weather (${data.cached ? 'Cached' : 'Fresh'})${
          data.stale ? ' · STALE' : ''
        }${typeof qRem === 'number' ? ` · Quota rem: ${qRem}` : ''}`
      );
      onNotify(`Weather updated via live /api/weather (${lane} lane).`);
    } catch {
      setFetchNote('Live /api/weather unreachable · Preserved existing forecast');
      onNotify('Live /api/weather offline · Preserved existing forecast.');
    } finally {
      setFetching(false);
    }
  };

  return (
    <div
      onPointerDown={handleWeatherPointerDown}
      onPointerUp={handleWeatherPointerUp}
      className="flex h-full select-none flex-col justify-between overflow-y-auto bg-[#090A0D] p-2.5 text-[#F59E0B]"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            aria-pressed={paneMode === 'forecast'}
            onClick={() => setPaneMode('forecast')}
            className="min-h-7 cursor-pointer rounded-lg border border-[#38BDF8] bg-[#38BDF8] px-2 text-[10px] font-bold text-[#090A0D]"
          >
            1/2 · Forecast &amp; Brief
          </button>
          <button
            type="button"
            aria-pressed={paneMode === 'satellite'}
            onClick={() => setPaneMode('satellite')}
            className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
              paneMode === 'satellite'
                ? 'border-[#22C55E] bg-[#22C55E] text-[#090A0D]'
                : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
            }`}
          >
            2/2 · Sat (Swipe)
          </button>

          {/* Mock / Live /api/weather toggle */}
          <div
            role="group"
            aria-label="Weather feed mode"
            className="ml-1 flex rounded-lg border border-[#F59E0B]/40 bg-[#0D0E12] p-0.5"
          >
            <button
              type="button"
              aria-pressed={weatherTransport === 'mock'}
              onClick={() => {
                setWeatherTransport('mock');
                applyMockForecast();
              }}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-bold ${
                weatherTransport === 'mock'
                  ? 'bg-[#F59E0B] text-[#090A0D]'
                  : 'text-[#F59E0B]'
              }`}
            >
              Mock
            </button>
            <button
              type="button"
              aria-pressed={weatherTransport === 'live'}
              onClick={() => {
                setWeatherTransport('live');
                setFetchNote('Live mode selected · Calls /api/weather (key in server env)');
              }}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-bold ${
                weatherTransport === 'live'
                  ? 'bg-[#22C55E] text-[#090A0D]'
                  : 'text-[#22C55E]'
              }`}
            >
              Live
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {paneMode === 'forecast' ? (
            <button
              type="button"
              disabled={fetching}
              onClick={() => syncProxyWeather('routine')}
              className="min-h-7 cursor-pointer rounded-lg border border-[#22C55E] bg-[#09150E] px-2 text-[10px] font-bold text-[#22C55E] disabled:opacity-50"
            >
              {fetching
                ? 'Fetching…'
                : weatherTransport === 'live'
                ? 'Fetch /api/weather'
                : 'Reset Mock'}
            </button>
          ) : (
            <span className="rounded border border-[#22C55E]/60 bg-[#09150E] px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">
              {activeSatMeta.emoji} {activeSat.weatherLabel} · {activeSat.satSource}
            </span>
          )}
          <span className="rounded border border-[#38BDF8]/60 bg-[#0B1926] px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
            {telemetry.baroHpa} hPa · {telemetry.baroTrend}
          </span>
        </div>
      </div>

      {paneMode === 'satellite' ? (
        <div className="my-1 flex min-h-0 flex-1 flex-col justify-between gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {satFrames.map((fr, idx) => {
                const meta = MET_OFFICE_WEATHER[fr.weatherLabel];
                return (
                  <button
                    key={fr.step}
                    type="button"
                    aria-pressed={satIdx === idx}
                    title={`${fr.weatherLabel}: ${meta.note}`}
                    onClick={() => setSatIdx(idx)}
                    className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                      satIdx === idx
                        ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                        : 'border-[#F59E0B]/40 bg-[#0D0E12] text-[#F59E0B]'
                    }`}
                  >
                    {meta.emoji} {fr.step} · {fr.weatherLabel}
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] font-semibold text-[#38BDF8]">
              Rain <strong className="text-[#22C55E]">{activeSat.rainMm}mm</strong> · IR{' '}
              <strong className="text-[#F8FAFC]">{activeSat.irTemp}</strong>
            </span>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-[#38BDF8]/40 bg-[#05080D]">
            <svg
              viewBox="0 0 520 190"
              className="h-full w-full"
              role="img"
              aria-label={`Satellite weather forecast ${activeSat.step} (${activeSat.weatherLabel}): ${activeSat.summary}`}
            >
              <rect x="0" y="0" width="520" height="190" fill="#05080D" />
              {[38, 76, 114, 152].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="520"
                  y2={y}
                  stroke="#38BDF8"
                  strokeOpacity="0.14"
                  strokeDasharray="3 4"
                />
              ))}
              {[104, 208, 312, 416].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="190"
                  stroke="#38BDF8"
                  strokeOpacity="0.14"
                  strokeDasharray="3 4"
                />
              ))}

              <path
                d="M 110 22 L 155 18 L 190 48 L 235 66 L 265 92 L 220 112 L 165 104 L 118 82 Z"
                fill="#0D1824"
                stroke="#38BDF8"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              <path
                d="M 145 145 L 260 132 L 380 124 L 495 138 L 495 185 L 145 185 Z"
                fill="#0A131D"
                stroke="#38BDF8"
                strokeOpacity="0.4"
                strokeWidth="1.2"
              />

              <ellipse
                cx={210 + activeSat.frontOffsetX}
                cy={activeSat.cloudBandY}
                rx="92"
                ry="34"
                fill="#38BDF8"
                fillOpacity="0.22"
                stroke="#38BDF8"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
              <ellipse
                cx={235 + activeSat.frontOffsetX}
                cy={activeSat.cloudBandY - 8}
                rx="56"
                ry="18"
                fill="#F8FAFC"
                fillOpacity="0.18"
              />

              <circle cx="215" cy="108" r="5" fill="#F59E0B" />
              <text x="224" y="112" fontSize="11" fontWeight="700" fill="#F59E0B">
                SOLENT ({activeSat.step})
              </text>
            </svg>
          </div>

          <div className="rounded-lg border border-[#38BDF8]/30 bg-[#0B1926]/75 px-2.5 py-1 text-[11px] text-[#F8FAFC]">
            <div className="font-bold text-[#38BDF8]">
              {activeSatMeta.emoji} {activeSat.weatherLabel} ({activeSatMeta.group}) ·{' '}
              {activeSat.summary}
            </div>
            <div className="text-[10px] text-[#F59E0B]">{activeSatMeta.note}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="my-1 flex flex-wrap items-center gap-1.5">
            {(['Met Office', 'Open-Meteo', 'EUMETSAT'] as const).map((src) => (
              <button
                key={src}
                type="button"
                aria-pressed={source === src}
                onClick={() => {
                  setSource(src);
                  setSelectedSlotIdx(0);
                }}
                className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                  source === src
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="my-1 grid gap-2 sm:grid-cols-[148px_1fr]">
            <BarometerGauge
              hpa={telemetry.baroHpa}
              trend={telemetry.baroTrend}
              history3h={telemetry.baroHistory3h}
            />

            <div className="flex flex-col justify-between rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/75 p-2 text-[11px]">
              <div className="flex items-center justify-between gap-2 font-bold text-[#38BDF8]">
                <span>
                  {activeSlotMeta.emoji} {activeSlot.weatherLabel} · SHIPPING BRIEF
                </span>
                <span className="text-[9px] text-[#22C55E]">WIGHT · PORTLAND · PLYMOUTH</span>
              </div>
              <p className="mt-0.5 leading-4 text-[#F8FAFC]">
                <strong>Wight:</strong> SW 4–5 (occ 6), becoming cyclonic 2–4. Drizzle / Light rain;
                vis good, occ Mist / Fog.
                <br />
                <strong>Portland / Plymouth:</strong> Cyclonic becoming SE 3–5 (occ 6 Portland).
                Light rain shower (day); vis mod/good.
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#38BDF8]/25 pt-1 text-[9px] text-[#38BDF8]">
                <span>{fetchNote}</span>
                <span className="font-bold text-[#22C55E]">{activeSlot.note}</span>
              </div>
            </div>
          </div>

          <div className="my-1">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
              <span className="text-[#38BDF8]">FORECAST HORIZON (SCROLL L/R OR SELECT)</span>
              <span className="text-[#22C55E]">
                {activeSlotMeta.emoji} {activeSlot.label} · {activeSlot.weatherLabel}:{' '}
                {activeSlot.windKn} kn ({activeSlot.windDir}) · Rain {activeSlot.rainMm}mm ·{' '}
                {activeSlot.baroHpa} hPa
              </span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {slots.map((slot, idx) => {
                const meta = MET_OFFICE_WEATHER[slot.weatherLabel];
                const active = selectedSlotIdx === idx;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    aria-pressed={active}
                    title={`${slot.weatherLabel}: ${meta.note}`}
                    onClick={() => setSelectedSlotIdx(idx)}
                    className={`min-w-[132px] shrink-0 cursor-pointer rounded-lg border p-1.5 text-left ${
                      active
                        ? 'border-[#38BDF8] bg-[#0B1926] text-[#F8FAFC]'
                        : 'border-[#F59E0B]/35 bg-[#0D0E12] text-[#F59E0B]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-extrabold">
                      <span className="text-[#38BDF8]">
                        {meta.emoji} {slot.label}
                      </span>
                      <span className="text-[#22C55E]">{slot.baroHpa}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] font-bold text-[#F8FAFC]">
                      {slot.weatherLabel}
                    </div>
                    <div className="text-xs font-bold text-[#F8FAFC]">
                      {slot.windKn} <span className="text-[9px] text-[#38BDF8]">kn</span>
                    </div>
                    <div className="text-[9px] font-semibold text-[#F59E0B]">
                      {slot.windDir} · G{slot.gustKn} · {slot.rainMm}mm
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] px-2 py-1 text-[11px]">
            <div>
              <span className="font-bold text-[#F59E0B]">MSI &amp; SHOCK: </span>
              <span
                className={`font-bold ${
                  telemetry.shockG >= 2.0 ? 'text-[#EF4444]' : 'text-[#22C55E]'
                }`}
              >
                {telemetry.shockG.toFixed(1)}G
              </span>
              <span className="ml-2 text-[9px] text-[#38BDF8]">
                NAVTEX 518/490 kHz · Alert: {alert} · Starlink OFF
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onNotify('MOB drill logged in preview only. No distress/DSC signal transmitted.')
              }
              className="min-h-7 cursor-pointer rounded-lg border border-[#EF4444] bg-[#240B0E] px-2 text-[10px] font-extrabold text-[#EF4444]"
            >
              MOB MARK
            </button>
          </div>
        </>
      )}

      <div
        className={`mt-1 border-t border-[#F59E0B]/30 pt-0.5 text-center text-[10px] font-bold ${
          effectiveStale ? 'text-[#EF4444]' : 'text-[#22C55E]'
        }`}
      >
        {telemetryStatus} · {weatherTransport.toUpperCase()}
      </div>
    </div>
  );
}
