import { useEffect, useMemo, useState } from 'react';
import {
  BEAUFORT_SCALE,
  formatKindleUkmoText,
  getActiveWarningHeadline,
  getPrimaryParsedArea,
  loadUkmoManifest,
  resolveGeoFromTelemetry,
  sanitizeBulletinLines,
  windKnotsToBeaufort,
  type UkmoManifest,
} from '@/lib/metOfficeMarine';
import { clampNum, classifySquallRisk, computeGustSpreadKn, safeNum } from '@/lib/marineMath';
import type { TelemetryState } from '@/types/marineUi';

export interface BurstReceipt {
  startedAtUtc: string;
  endedAtUtc: string;
  acquireSec: number;
  durationSec: number;
  interface: string;
  tier: string;
  linkUp: boolean;
  exitCode: number;
  rxBytes: number;
  txBytes: number;
  totalBytes: number;
  totalKiB: number;
}

export type BurstReceiptStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

export interface BurstReceiptFetchResult {
  status: Exclude<BurstReceiptStatus, 'idle' | 'loading'>;
  receipt: BurstReceipt | null;
}

const LAYER_ORDER = [
  'surface-pressure',
  'weather-symbols',
  'wind-speed-and-direction',
  'wind-gust-and-direction',
  'rainfall-rate',
  'precipitation-type',
  'cloud-amount-total',
  'lightning',
  'temperature',
  'observations',
] as const;

const BULLETIN_ORDER = [
  'inshore',
  'shipping',
  'high-seas',
  'beach',
  'extended',
  'beaufort',
] as const;

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeBurstReceipt(raw: unknown): BurstReceipt | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const rxBytes = isFiniteNum(obj.rxBytes) ? obj.rxBytes : 0;
  const txBytes = isFiniteNum(obj.txBytes) ? obj.txBytes : 0;
  const totalBytes = isFiniteNum(obj.totalBytes) ? obj.totalBytes : rxBytes + txBytes;
  const totalKiB = isFiniteNum(obj.totalKiB)
    ? obj.totalKiB
    : +(totalBytes / 1024).toFixed(2);

  return {
    startedAtUtc: typeof obj.startedAtUtc === 'string' ? obj.startedAtUtc : '',
    endedAtUtc: typeof obj.endedAtUtc === 'string' ? obj.endedAtUtc : '',
    acquireSec: isFiniteNum(obj.acquireSec) ? obj.acquireSec : 0,
    durationSec: isFiniteNum(obj.durationSec) ? obj.durationSec : 0,
    interface: typeof obj.interface === 'string' ? obj.interface : 'eth0',
    tier: typeof obj.tier === 'string' ? obj.tier : 'departure',
    linkUp: typeof obj.linkUp === 'boolean' ? obj.linkUp : false,
    exitCode: isFiniteNum(obj.exitCode) ? obj.exitCode : 0,
    rxBytes,
    txBytes,
    totalBytes,
    totalKiB,
  };
}

export async function fetchBurstReceipt(
  signal?: AbortSignal
): Promise<BurstReceiptFetchResult> {
  try {
    const res = await fetch('./ukmo_cache/last_burst_receipt.json', {
      cache: 'no-store',
      signal,
    });
    if (res.status === 404) {
      return { status: 'missing', receipt: null };
    }
    if (!res.ok) {
      return { status: 'error', receipt: null };
    }
    const parsed: unknown = await res.json();
    const receipt = normalizeBurstReceipt(parsed);
    if (!receipt) {
      return { status: 'error', receipt: null };
    }
    return { status: 'ready', receipt };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'missing', receipt: null };
    }
    return { status: 'missing', receipt: null };
  }
}

export function UkmoMarineSubscreen({
  telemetry,
  staleFeed,
  telemetryStatus,
  offshoreMode,
  onToggleOffshoreMode,
  onNotify,
}: {
  telemetry: TelemetryState;
  staleFeed: boolean;
  telemetryStatus: string;
  offshoreMode: boolean;
  onToggleOffshoreMode: () => void;
  onNotify: (msg: string) => void;
}) {
  const [manifest, setManifest] = useState<UkmoManifest | null>(null);
  const [burstReceipt, setBurstReceipt] = useState<BurstReceipt | null>(null);
  const [receiptStatus, setReceiptStatus] = useState<BurstReceiptStatus>('idle');
  const [selectedLayerId, setSelectedLayerId] = useState<string>('surface-pressure');
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [selectedBulletinId, setSelectedBulletinId] = useState<string>('inshore');
  const [selectedBeaufortForce, setSelectedBeaufortForce] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    loadUkmoManifest().then((data) => {
      if (active) setManifest(data);
    });

    setReceiptStatus('loading');
    fetchBurstReceipt(controller.signal).then((result) => {
      if (!active || controller.signal.aborted) return;
      setBurstReceipt(result.receipt);
      setReceiptStatus(result.status);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    setSelectedImageIdx(0);
  }, [selectedLayerId]);

  const geo = useMemo(
    () => manifest?.geoContext ?? resolveGeoFromTelemetry(telemetry),
    [manifest, telemetry]
  );

  const windKn = safeNum(telemetry?.hydroWeather?.windKn ?? telemetry?.windKn, 16.0);
  const rawGust = telemetry?.hydroWeather?.gustKn ?? telemetry?.gustKn;
  const gustKn = Math.max(windKn, safeNum(rawGust, +(windKn * 1.25 + 1.5).toFixed(1)));
  const gustSpreadKn = computeGustSpreadKn(windKn, gustKn) ?? 0;
  const baroHpa = safeNum(telemetry?.hydroWeather?.baroHpa ?? telemetry?.baroHpa, 1016);
  const hist3h = Array.isArray(telemetry?.hydroWeather?.baroHistory3h)
    ? telemetry.hydroWeather.baroHistory3h
    : Array.isArray(telemetry?.baroHistory3h)
    ? telemetry.baroHistory3h
    : [baroHpa, baroHpa];
  const baroDelta3h = +(baroHpa - safeNum(hist3h[0], baroHpa)).toFixed(1);
  const squallEval = classifySquallRisk({ windKn, gustKn, baroDelta3h });

  const liveBeaufort = useMemo(() => windKnotsToBeaufort(windKn), [windKn]);
  const activeBeaufort = useMemo(() => {
    if (selectedBeaufortForce === null) return liveBeaufort;
    return (
      BEAUFORT_SCALE.find((b) => b.force === selectedBeaufortForce) ?? liveBeaufort
    );
  }, [selectedBeaufortForce, liveBeaufort]);

  const activeLayer = manifest?.layers?.[selectedLayerId];
  const cachedImages = activeLayer?.cachedImages ?? [];
  const safeImageIdx =
    cachedImages.length > 0
      ? ((selectedImageIdx % cachedImages.length) + cachedImages.length) % cachedImages.length
      : 0;
  const rawRelPath = cachedImages[safeImageIdx] ?? '';
  const activeImagePath =
    rawRelPath && !brokenImages[rawRelPath] ? `./${rawRelPath}` : null;

  const activeBulletin = manifest?.bulletins?.[selectedBulletinId];
  const bulletinLines = useMemo(
    () => sanitizeBulletinLines(activeBulletin?.lines ?? []),
    [activeBulletin]
  );
  const primaryAreaParsed = useMemo(
    () => getPrimaryParsedArea(activeBulletin, geo),
    [activeBulletin, geo]
  );
  const warningHeadline = useMemo(
    () => getActiveWarningHeadline(manifest),
    [manifest]
  );

  const kindleText = useMemo(() => {
    if (!manifest) return 'Loading UKMO cache manifest...';
    return formatKindleUkmoText({ manifest, telemetry, offshoreMode });
  }, [manifest, telemetry, offshoreMode]);

  const latDir = geo.lat >= 0 ? 'N' : 'S';
  const lonDir = geo.lon >= 0 ? 'E' : 'W';
  const isStale = staleFeed || Boolean(activeLayer?.status?.startsWith('STALE'));

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#060910] px-2.5 py-1.5 font-mono text-[9.5px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-extrabold text-[#38BDF8]">
            {geo.source === 'SOLENT_DEFAULT' ? 'GEO: SOLENT DEFAULT' : 'GEO: GNSS FIX'}
          </span>
          <span className="font-bold text-[#F8FAFC]">
            {Math.abs(geo.lat).toFixed(4)}°{latDir} {Math.abs(geo.lon).toFixed(4)}°{lonDir}
          </span>
          <span className="rounded border border-[#F59E0B]/50 bg-[#261B0A] px-1.5 py-0.5 font-bold text-[#FBBF24]">
            SEA: {geo.shippingArea.toUpperCase()}
          </span>
          <span className="rounded border border-[#22C55E]/40 bg-[#09150E] px-1.5 py-0.5 font-bold text-[#22C55E]">
            INSHORE: {geo.inshoreArea}
          </span>
          <span className="rounded border border-[#38BDF8]/40 bg-[#0B1926] px-1.5 py-0.5 font-bold text-[#38BDF8]">
            TX: {geo.transmitter}
          </span>
          {manifest?.transferStats && (
            <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-sky-300">
              {manifest.transferStats.wireKiB.toFixed(1)} KiB ·{' '}
              {manifest.transferStats.gzipRequested ? 'GZIP' : 'RAW'}
            </span>
          )}
          {receiptStatus === 'ready' && burstReceipt && (
            <span className="rounded border border-[#22C55E]/40 bg-[#09150E] px-1.5 py-0.5 font-bold text-[#22C55E]">
              BURST: {burstReceipt.totalKiB.toFixed(1)} KiB ({burstReceipt.acquireSec}s LOCK)
            </span>
          )}
          {receiptStatus === 'error' && (
            <span className="rounded border border-[#EF4444]/50 bg-[#240B0E] px-1.5 py-0.5 font-bold text-[#EF4444]">
              BURST RECEIPT ERR
            </span>
          )}
          {warningHeadline && (
            <span className="rounded border border-[#EF4444] bg-[#240B0E] px-1.5 py-0.5 font-extrabold text-[#EF4444]">
              ⚠ {warningHeadline}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={offshoreMode}
            onClick={onToggleOffshoreMode}
            className={`cursor-pointer rounded border px-2 py-0.5 font-bold ${
              offshoreMode
                ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                : 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
            }`}
          >
            {offshoreMode ? 'STARLINK: OFFSHORE ($6/GB · LOCAL ONLY)' : 'STARLINK: COASTAL / CACHE'}
          </button>
          <button
            type="button"
            onClick={() => {
              onNotify(
                `Kindle UKMO payload queued (${geo.shippingArea} · Force ${liveBeaufort.force}).`
              );
            }}
            className="cursor-pointer rounded border border-[#38BDF8]/50 bg-[#0B1926] px-2 py-0.5 font-bold text-[#38BDF8]"
          >
            SYNC KINDLE
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1.45fr_1fr]">
        <section className="flex flex-col gap-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#0D0E12] p-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
                1 · UKMO UKV &amp; Synoptic Cache
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                  isStale
                    ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                    : 'border-[#22C55E]/60 bg-[#09150E] text-[#22C55E]'
                }`}
              >
                {activeLayer?.status ?? 'LOADING'}
              </span>
            </div>

            {!offshoreMode && activeLayer?.upstreamUrl && (
              <a
                href={activeLayer.upstreamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#38BDF8] hover:bg-[#38BDF8] hover:text-[#090A0D]"
              >
                OPEN UKMO ↗
              </a>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {LAYER_ORDER.map((lid) => {
              const info = manifest?.layers?.[lid];
              const active = selectedLayerId === lid;
              return (
                <button
                  key={lid}
                  type="button"
                  onClick={() => setSelectedLayerId(lid)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                    active
                      ? 'border-[#7DD3FC] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-white/15 bg-[#060910] text-[#94A3B8] hover:border-[#38BDF8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {info?.label ?? lid}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5 rounded-lg border border-[#38BDF8]/30 bg-[#060910] p-2">
            <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[9.5px] text-[#94A3B8]">
              <span className="font-bold text-[#F8FAFC]">
                {activeLayer?.label ?? selectedLayerId} · TIER:{' '}
                {(activeLayer?.tier ?? 'ukv').toUpperCase()}
              </span>
              <span>
                BBOX: {geo.bboxParam} · {cachedImages.length} CACHED IMG
              </span>
            </div>

            {cachedImages.length > 1 && (
              <div className="flex flex-wrap items-center gap-1 font-mono text-[9px]">
                {cachedImages.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    className={`cursor-pointer rounded border px-1.5 py-0.5 font-bold ${
                      i === safeImageIdx
                        ? 'border-[#FBBF24] bg-[#F59E0B] text-[#090A0D]'
                        : 'border-white/15 bg-[#0D0E12] text-[#94A3B8]'
                    }`}
                  >
                    Chart #{i + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex min-h-[190px] items-center justify-center overflow-hidden rounded border border-white/10 bg-[#090A0D]">
              {activeImagePath ? (
                <img
                  src={activeImagePath}
                  alt={`${activeLayer?.label ?? selectedLayerId} cached chart`}
                  onError={() => {
                    if (rawRelPath) {
                      setBrokenImages((prev) => ({ ...prev, [rawRelPath]: true }));
                    }
                  }}
                  className="max-h-[250px] w-full object-contain"
                />
              ) : (
                <div className="space-y-1 p-3 text-center font-mono text-[10.5px] text-[#94A3B8]">
                  <div>
                    No local raster asset cached for {activeLayer?.label ?? selectedLayerId}.
                  </div>
                  {activeLayer?.summaryLines && activeLayer.summaryLines.length > 0 && (
                    <div className="text-[9.5px] text-[#38BDF8]">
                      {activeLayer.summaryLines.slice(0, 2).join(' · ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[9px] text-[#38BDF8]">
              <span className="truncate">
                {cachedImages[safeImageIdx] ?? 'Metadata only'} · SYNC{' '}
                {activeLayer?.fetchedAtUtc ?? manifest?.fetchedAtUtc ?? '---'}
              </span>
              <span className="text-[#F59E0B]">
                SQUALL: {squallEval.level} (+{gustSpreadKn.toFixed(0)}kt ·{' '}
                {baroDelta3h >= 0 ? '+' : ''}
                {clampNum(baroDelta3h, -20, 20).toFixed(1)}hPa/3h)
              </span>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
                2 · Coast &amp; Sea Bulletins
              </span>
              {!offshoreMode && activeBulletin?.url && (
                <a
                  href={activeBulletin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-[#F59E0B]/50 bg-[#261B0A] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#FBBF24]"
                >
                  SOURCE ↗
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              {BULLETIN_ORDER.map((bid) => {
                const b = manifest?.bulletins?.[bid];
                const active = selectedBulletinId === bid;
                return (
                  <button
                    key={bid}
                    type="button"
                    onClick={() => setSelectedBulletinId(bid)}
                    className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                      active
                        ? 'border-[#FBBF24] bg-[#F59E0B] text-[#090A0D]'
                        : 'border-[#F59E0B]/35 bg-[#060910] text-[#F59E0B]'
                    }`}
                  >
                    {b?.label ?? bid}
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-[#F59E0B]/25 bg-[#060910] p-2 font-mono text-[10px]">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1 border-b border-white/10 pb-1">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-extrabold text-[#38BDF8]">
                    {activeBulletin?.label?.toUpperCase() ?? selectedBulletinId.toUpperCase()} ·{' '}
                    {geo.shippingArea.toUpperCase()}
                  </span>
                  {primaryAreaParsed?.fallbackApplied && (
                    <span className="rounded border border-[#F59E0B]/40 bg-[#261B0A] px-1 py-0.2 text-[8.5px] text-[#FBBF24]">
                      {primaryAreaParsed.scopeUsed}: {primaryAreaParsed.sourceAreaLabel}
                    </span>
                  )}
                </div>
                <span className="text-[9px] text-[#94A3B8]">
                  {activeBulletin?.parsed?.timing?.issuedAtUtc ??
                    activeBulletin?.fetchedAtUtc ??
                    '---'}
                </span>
              </div>

              {primaryAreaParsed?.hasCoreData && (
                <div className="mb-1 flex flex-wrap gap-1.5 text-[9px] text-[#22C55E]">
                  {primaryAreaParsed.windDir && <span>DIR:{primaryAreaParsed.windDir}</span>}
                  {primaryAreaParsed.forceMin !== null && primaryAreaParsed.forceMax !== null && (
                    <span>
                      FORCE:F{primaryAreaParsed.forceMin}–F{primaryAreaParsed.forceMax}
                    </span>
                  )}
                  {primaryAreaParsed.seaState && <span>SEA:{primaryAreaParsed.seaState}</span>}
                  {primaryAreaParsed.visibility && <span>VIS:{primaryAreaParsed.visibility}</span>}
                </div>
              )}

              <div className="max-h-36 space-y-1 overflow-y-auto text-[9.5px] leading-snug text-[#F8FAFC]">
                {bulletinLines.length > 0 ? (
                  bulletinLines.map((line, i) => <p key={`${i}-${line.slice(0, 16)}`}>{line}</p>)
                ) : (
                  <p className="text-[#94A3B8]">Bulletin text pending cache sync.</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#475569] bg-[#141619] p-2">
            <div className="rounded border-2 border-[#334155] bg-[#E2E4DF] p-2 font-mono text-[9.5px] leading-snug text-[#111827]">
              <div className="mb-1 flex items-center justify-between border-b border-[#64748B] pb-0.5 font-extrabold">
                <span>KINDLE REPEATER · UKMO SYNC</span>
                <span>{offshoreMode ? 'OFFSHORE GUARD' : 'CACHE READY'}</span>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[9px]">{kindleText}</pre>
            </div>
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#0D0E12] p-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold uppercase text-[#F8FAFC]">
              3 · Beaufort Wind Scale
            </span>
            <span className="rounded border border-[#38BDF8]/50 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-[#38BDF8]">
              FORCE {activeBeaufort.force} · {activeBeaufort.name.toUpperCase()} ({activeBeaufort.knotsLabel} kt)
            </span>
            {selectedBeaufortForce !== null && (
              <button
                type="button"
                onClick={() => setSelectedBeaufortForce(null)}
                className="cursor-pointer rounded border border-white/20 bg-[#060910] px-1.5 py-0.5 font-mono text-[8.5px] text-[#94A3B8]"
              >
                Reset to Live ({windKn.toFixed(1)}kt)
              </button>
            )}
          </div>

          <span className="font-mono text-[9.5px] text-[#94A3B8]">
            {activeBeaufort.seaState}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
          {BEAUFORT_SCALE.map((b) => {
            const isSelected = b.force === activeBeaufort.force;
            const isLive = b.force === liveBeaufort.force;
            return (
              <button
                key={b.force}
                type="button"
                onClick={() => setSelectedBeaufortForce(b.force)}
                className={`cursor-pointer rounded border px-1 py-1 text-center font-mono ${
                  isSelected
                    ? 'border-2 border-[#38BDF8] bg-[#0B1926] text-[#F8FAFC]'
                    : isLive
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : b.force >= 8
                    ? 'border-[#EF4444]/40 bg-[#060910] text-[#F59E0B]'
                    : 'border-white/10 bg-[#060910] text-[#94A3B8]'
                }`}
              >
                <div className="text-[10px] font-extrabold">F{b.force}</div>
                <div className="text-[8px]">{b.knotsLabel}k</div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-between border-t border-[#F59E0B]/25 pt-1 font-mono text-[9px] font-semibold text-[#22C55E]">
        <span className="truncate">
          {telemetryStatus} · UKMO CACHE ({manifest?.departureCheck?.departureReady ? 'READY' : 'FALLBACK'})
          {manifest?.transferStats ? ` · ${manifest.transferStats.wireKiB.toFixed(1)} KiB` : ''} · Listen-Only
        </span>
        <span className="shrink-0 text-[#94A3B8]">NOT FOR PRIMARY NAVIGATION</span>
      </div>
    </div>
  );
}
