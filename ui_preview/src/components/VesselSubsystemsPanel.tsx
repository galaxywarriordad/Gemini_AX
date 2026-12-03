import { useState } from 'react';
import {
  button,
  CANONICAL_SPEC_VERSION,
  CANONICAL_VAULT_KEY_INFO,
  defaultMarineLiteConfig,
  type CabinSpeakerProfile,
  type DockedMode3SubView,
  type MarineLiteConfigState,
  type TelemetryState,
  type ZeroBootMode,
} from '@/types/marineUi';

type WaterBatchChoice = 'TwoCubby60LRec' | 'OneCubby30LCompact' | 'MainTankNoCubbyAvoid';
type CoolerChoice = 'Freezer65L_Eco45W' | 'AlpicoolGE50_Eco45W' | 'AlpicoolGE50_Max60W';
type PassageZone = 'CoastalUk' | 'Offshore';

const MSI_PRIORITY = [
  'Mayday',
  'Pan-Pan',
  'Sécurité',
  'NAVAREA/WZ',
  'Forecast/VTS',
] as const;

const SPEAKER_LABELS: Record<CabinSpeakerProfile, { short: string; note: string }> = {
  Tier1_JblCharge6_FwdCentralSpace: {
    short: 'T1 · JBL Charge 6',
    note: 'Forward/central space · 5V USB-C on Buck Rail 3',
  },
  Tier2_SonyUltField3_MustSecure: {
    short: 'T2 · Sony ULT Field 3',
    note: 'Must secure against tipping · 5V USB-C on Buck Rail 3',
  },
  Tier3_SonyPairOfXps_Used25Each: {
    short: 'T3 · Sony XPs (~£25 ea)',
    note: 'Tight space/tie-mount · Keep 5V Rail 3 charging ON (no sound if bat dead even on 3.5mm)',
  },
  Tier4_CreativePebbleV2_Glued: {
    short: 'T4 · Pebble V2',
    note: 'Glue/bond down · 5V USB on Buck Rail 3 + inline vol',
  },
};

export function VesselSubsystemsPanel({
  telemetry,
  staleFeed,
  wgs84DatumOk = true,
  onNotify,
}: {
  telemetry: TelemetryState;
  staleFeed: boolean;
  wgs84DatumOk?: boolean;
  onNotify: (msg: string) => void;
}) {
  const [liteCfg, setLiteCfg] = useState<MarineLiteConfigState>(defaultMarineLiteConfig);

  const [waterBatch, setWaterBatch] = useState<WaterBatchChoice>('TwoCubby60LRec');
  const [cooler, setCooler] = useState<CoolerChoice>('Freezer65L_Eco45W');
  const [roActive, setRoActive] = useState(false);
  const [roCompressorHold, setRoCompressorHold] = useState(true);
  const [tropicalClimate, setTropicalClimate] = useState(false);
  const [crewCount] = useState(2);
  const [passageDays, setPassageDays] = useState(5);
  const [bufferPct, setBufferPct] = useState(30);

  const [windvaneActive, setWindvaneActive] = useState(true);
  const [pypilotArmed, setPypilotArmed] = useState(false);

  const [bearer, setBearer] = useState('GX1400GPS/E ($CDDSC/$CDDSE)');
  const [priorityIdx, setPriorityIdx] = useState(0);

  const [passageZone, setPassageZone] = useState<PassageZone>('CoastalUk');
  const [starlinkOnDemand, setStarlinkOnDemand] = useState(false);

  const clampedBuffer = Math.max(25, Math.min(30, bufferPct));
  const bufferedDays = Math.ceil(crewCount * passageDays * (1 + clampedBuffer / 100));
  const dailyWaterL = tropicalClimate ? 3.5 : 3.0;
  const requiredWaterL = +(bufferedDays * dailyWaterL).toFixed(1);

  const gnssNavFresh =
    !staleFeed && telemetry.nav.gnssHealth.valid && telemetry.nav.navHealth.valid;
  const canArmPypilot = !windvaneActive && gnssNavFresh && wgs84DatumOk;
  const compressorInhibited = roActive && roCompressorHold;

  const usableWh = 2867;
  const remainingWh = Math.round((usableWh * telemetry.batteryPct) / 100);

  const setBootMode = (mode: ZeroBootMode) => {
    setLiteCfg((prev) => ({
      ...prev,
      zeroBootMode: mode,
      gamesLockedInTransit: mode === 'MarineTransitDualMonitor',
    }));
  };

  const setDockedSub = (sub: DockedMode3SubView) => {
    setLiteCfg((prev) => ({
      ...prev,
      zeroBootMode: 'DockedMode3CleanP2Go',
      docked3SubView: sub,
    }));
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#090A0D] p-2 text-[#F59E0B] tabular-nums">
      <div className="space-y-2">
        {/* Top Summary Header */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1 text-[10px]">
          <span className="font-bold text-[#F8FAFC]">
            VESSEL &amp; SUBSYSTEMS · SINGLE VIEW ({CANONICAL_SPEC_VERSION})
          </span>
          <span className="font-mono text-[9px] font-bold text-[#22C55E]">
            {telemetry.batteryV.toFixed(1)}V · {telemetry.batteryPct}% (~{remainingWh}Wh) ·{' '}
            {telemetry.netCurrentA >= 0
              ? `+${telemetry.netCurrentA.toFixed(1)}A`
              : `${telemetry.netCurrentA.toFixed(1)}A`}{' '}
            ({telemetry.chargeSource})
          </span>
        </div>

        {/* Row 1: Water & Cold-Chain */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>RO WATERMAKER &amp; BATCH</span>
              <span className="font-mono text-[9px] text-[#22C55E]">
                TNK {telemetry.tankPct}% · RO {telemetry.roPct}%
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(
                [
                  ['TwoCubby60LRec', '2-Cubby 60L (Rec)'],
                  ['OneCubby30LCompact', '1-Cubby 30L'],
                  ['MainTankNoCubbyAvoid', 'Opt 3 (Avoid)'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={waterBatch === mode}
                  onClick={() => {
                    setWaterBatch(mode);
                    if (mode === 'MainTankNoCubbyAvoid') {
                      onNotify('Option 3 (direct main tank, no Chubby) is not recommended.');
                    }
                  }}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    waterBatch === mode
                      ? mode === 'MainTankNoCubbyAvoid'
                        ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                        : 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                      : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              <button
                type="button"
                aria-pressed={roActive}
                onClick={() => setRoActive(!roActive)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  roActive
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#090A0D] text-[#38BDF8]'
                }`}
              >
                12V RO: {roActive ? 'RUNNING' : 'IDLE'}
              </button>
              <button
                type="button"
                aria-pressed={roCompressorHold}
                onClick={() => setRoCompressorHold(!roCompressorHold)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  roCompressorHold
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                RO Comp Hold: {roCompressorHold ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="mt-1 border-t border-[#F59E0B]/20 pt-1 text-[9px] text-[#38BDF8]">
              0W foot-pump → Chubby 1 → 12V RO → Chubby 2 ·{' '}
              <span className={compressorInhibited ? 'font-bold text-[#F59E0B]' : 'text-[#22C55E]'}>
                Hold: {compressorInhibited ? 'YES' : 'NO'}
              </span>{' '}
              · Bilge: {telemetry.bilgeDry ? 'DRY' : 'WET'}
            </div>
          </div>

          <div className="rounded-lg border border-[#38BDF8]/30 bg-[#0B1926]/65 p-2 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>COLD-CHAIN &amp; PROVISIONING</span>
              <span className="font-mono text-[9px] text-[#22C55E]">
                FRZ {telemetry.freezerTempC.toFixed(1)}°C
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(
                [
                  ['Freezer65L_Eco45W', '65L Eco 45W'],
                  ['AlpicoolGE50_Eco45W', 'GE50 ECO'],
                  ['AlpicoolGE50_Max60W', 'GE50 MAX'],
                ] as const
              ).map(([cMode, label]) => (
                <button
                  key={cMode}
                  type="button"
                  aria-pressed={cooler === cMode}
                  onClick={() => setCooler(cMode)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    cooler === cMode
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#38BDF8]/35 bg-[#090A0D] text-[#38BDF8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px]">
              <button
                type="button"
                aria-pressed={tropicalClimate}
                onClick={() => setTropicalClimate(!tropicalClimate)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 font-bold ${
                  tropicalClimate
                    ? 'border-[#F59E0B] bg-[#261B0A] text-[#F59E0B]'
                    : 'border-[#22C55E]/50 bg-[#09150E] text-[#22C55E]'
                }`}
              >
                {tropicalClimate ? 'Tropical 3.5L/d' : 'Temp 3.0L/d'}
              </button>
              <button
                type="button"
                onClick={() => setBufferPct((p) => (p >= 30 ? 25 : p + 1))}
                className="cursor-pointer rounded border border-[#38BDF8]/40 bg-[#090A0D] px-1.5 py-0.5 font-bold text-[#38BDF8]"
              >
                Buf {clampedBuffer}%
              </button>
              <button
                type="button"
                onClick={() => setPassageDays((d) => (d >= 10 ? 3 : d + 1))}
                className="cursor-pointer rounded border border-[#38BDF8]/40 bg-[#090A0D] px-1.5 py-0.5 font-bold text-[#38BDF8]"
              >
                {crewCount}c×{passageDays}d
              </button>
            </div>
            <div className="mt-1 border-t border-[#38BDF8]/25 pt-1 text-[9px] text-[#F8FAFC]">
              0W 36QT coolbox · Vent &gt;=10–15cm · <strong>{bufferedDays}d</strong> · Req{' '}
              <strong className="text-[#22C55E]">{requiredWaterL}L</strong>
            </div>
          </div>
        </div>

        {/* Row 2: Steering & Radio / MSI */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>STEERING (0W VANE / PYPILOT)</span>
              <span className="font-mono text-[9px] text-[#38BDF8]">NO_AUTOPILOT_WRITE</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={windvaneActive}
                onClick={() => {
                  setWindvaneActive(true);
                  setPypilotArmed(false);
                }}
                className={`${button} min-h-7 border px-2 text-[9px] font-bold ${
                  windvaneActive
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                0W 316L Vane: {windvaneActive ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-pressed={pypilotArmed}
                onClick={() => {
                  if (windvaneActive) {
                    onNotify('Mutual exclusion: windvane_active == 1 blocks Pypilot.');
                    return;
                  }
                  if (!canArmPypilot) {
                    onNotify('Requires windvane_active == 0, fresh GNSS/Nav, and WGS84 OK.');
                    return;
                  }
                  setPypilotArmed(!pypilotArmed);
                }}
                className={`${button} min-h-7 border px-2 text-[9px] font-bold ${
                  pypilotArmed
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#0B1926] text-[#38BDF8]'
                }`}
              >
                Pypilot ({pypilotArmed ? 'ARMED' : 'StandbyAtBoot'})
              </button>
            </div>
            <div className="mt-1 font-mono text-[9px] text-[#94A3B8]">
              Vane Qty 2 spares · GNSS/Nav:{' '}
              <strong className={gnssNavFresh ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                {gnssNavFresh ? 'OK' : 'STALE'}
              </strong>{' '}
              · WGS84:{' '}
              <strong className={wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                {wgs84DatumOk ? 'OK' : 'FAIL'}
              </strong>
            </div>
          </div>

          <div className="rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 p-2 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>RADIO / MSI (GX1400 + V4L)</span>
              <span className="font-mono text-[9px] text-[#22C55E]">
                #{priorityIdx + 1} {MSI_PRIORITY[priorityIdx]}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {[
                'GX1400GPS/E ($CDDSC/$CDDSE)',
                '518/490 kHz NAVTEX',
                'HF Weatherfax & RTTY',
                'HM Coastguard MSI',
              ].map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={bearer === b}
                  onClick={() => setBearer(b)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    bearer === b
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#38BDF8]/35 bg-[#090A0D] text-[#38BDF8]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {MSI_PRIORITY.map((p, idx) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={priorityIdx === idx}
                  onClick={() => setPriorityIdx(idx)}
                  className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                    priorityIdx === idx
                      ? 'border-[#EF4444] bg-[#240B0E] text-[#EF4444]'
                      : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#F8FAFC]'
                  }`}
                >
                  {idx + 1}.{p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3: Starlink / Battery & Zero Boot Modes + 4-Tier Cabin Speaker */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2 text-[10px]">
            <div className="font-bold text-[#38BDF8]">STARLINK (ON-DEMAND) &amp; BATTERY</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(['CoastalUk', 'Offshore'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  aria-pressed={passageZone === z}
                  onClick={() => setPassageZone(z)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    passageZone === z
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {z}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={starlinkOnDemand}
                onClick={() => setStarlinkOnDemand(!starlinkOnDemand)}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  starlinkOnDemand
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                SLK: {starlinkOnDemand ? 'ON-DEMAND' : 'OFF (0W)'}
              </button>
            </div>
            <div className="mt-1 font-mono text-[9px] text-[#F8FAFC]">
              Drift 12V 280Ah (~{remainingWh}/2,867Wh) · 250–300W solar · MPPT 100/30 ({telemetry.solarW}W) · Wake T-90s
            </div>
          </div>

          <div className="rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 p-2 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>ZERO MODE 3 &amp; 4-TIER SPEAKER</span>
              <span className="font-mono text-[9px] text-[#94A3B8]">
                {CANONICAL_VAULT_KEY_INFO}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              <button
                type="button"
                aria-pressed={liteCfg.zeroBootMode === 'MarineTransitDualMonitor'}
                onClick={() => setBootMode('MarineTransitDualMonitor')}
                className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                  liteCfg.zeroBootMode === 'MarineTransitDualMonitor'
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                TRANSIT
              </button>
              {(
                [
                  ['Docked3AP2GoAndGenXEngines', '3A'],
                  ['Docked3BCleanAudioVideo', '3B'],
                  ['Docked3CCleanLightDesktop', '3C'],
                ] as const
              ).map(([sub, lbl]) => (
                <button
                  key={sub}
                  type="button"
                  aria-pressed={
                    liteCfg.zeroBootMode === 'DockedMode3CleanP2Go' &&
                    liteCfg.docked3SubView === sub
                  }
                  onClick={() => setDockedSub(sub)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    liteCfg.zeroBootMode === 'DockedMode3CleanP2Go' &&
                    liteCfg.docked3SubView === sub
                      ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                      : 'border-[#38BDF8]/35 bg-[#090A0D] text-[#38BDF8]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(Object.keys(SPEAKER_LABELS) as CabinSpeakerProfile[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  aria-pressed={liteCfg.speakerProfile === sp}
                  onClick={() => setLiteCfg((prev) => ({ ...prev, speakerProfile: sp }))}
                  className={`cursor-pointer rounded border px-1 py-0.5 text-[8px] font-bold ${
                    liteCfg.speakerProfile === sp
                      ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                      : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  {SPEAKER_LABELS[sp].short}
                </button>
              ))}
            </div>
            <div className="mt-0.5 truncate text-[8px] text-[#F8FAFC]">
              {SPEAKER_LABELS[liteCfg.speakerProfile].note}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-1 truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[9px] font-semibold text-[#38BDF8]">
        {waterBatch} · {cooler} · {passageZone} · SLK {starlinkOnDemand ? 'ON-DEMAND' : '0W'} · 3× 5V 5A rails · 3.3V max
      </div>
    </div>
  );
}
