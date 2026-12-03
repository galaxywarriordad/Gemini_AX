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

type SubSection = 'water_cold' | 'steering' | 'radio_msi' | 'starlink_bat' | 'modes_audio';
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
  const [section, setSection] = useState<SubSection>('water_cold');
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
    onNotify(
      mode === 'DockedMode3CleanP2Go'
        ? 'Docked Mode 3 clean Piccolo-2go selected (zero marine daemons on Zero, Un-Tiled Single-Focus).'
        : 'TRANSIT dual 10.5" (15:10) mode selected (games & desktop locked out).'
    );
  };

  const setDockedSub = (sub: DockedMode3SubView) => {
    setLiteCfg((prev) => ({
      ...prev,
      zeroBootMode: 'DockedMode3CleanP2Go',
      docked3SubView: sub,
    }));
  };

  return (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#090A0D] p-2.5 text-[#F59E0B] tabular-nums">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#38BDF8]/40 pb-1.5">
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['water_cold', 'Water & Cold'],
                ['steering', 'Steering (0W/Pilot)'],
                ['radio_msi', 'Radio / MSI'],
                ['starlink_bat', 'Starlink / Bat'],
                ['modes_audio', 'Modes & Audio'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={section === key}
                onClick={() => setSection(key)}
                className={`min-h-7 cursor-pointer rounded-lg border px-2 text-[10px] font-bold ${
                  section === key
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[9px] font-bold text-[#22C55E]">
            {telemetry.batteryV.toFixed(1)}V · {telemetry.batteryPct}% (~{remainingWh}Wh) ·{' '}
            {telemetry.netCurrentA >= 0
              ? `+${telemetry.netCurrentA.toFixed(1)}A`
              : `${telemetry.netCurrentA.toFixed(1)}A`}{' '}
            ({telemetry.chargeSource})
          </span>
        </div>

        {section === 'water_cold' && (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2 text-[10px]">
              <div className="flex items-center justify-between font-bold text-[#38BDF8]">
                <span>RO WATERMAKER &amp; BATCH</span>
                <span className="font-mono text-[9px] text-[#22C55E]">
                  TNK {telemetry.tankPct}% · RO {telemetry.roPct}%
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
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
              <div className="mt-1.5 flex flex-wrap gap-1.5">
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
              <div className="mt-1.5 space-y-0.5 border-t border-[#F59E0B]/20 pt-1 text-[9px] text-[#38BDF8]">
                <div>0 W foot-pump warm feed · 3–5m carbon flush / bisulfite (&gt;7d idle)</div>
                <div className={compressorInhibited ? 'font-bold text-[#F59E0B]' : 'text-[#22C55E]'}>
                  Compressor hold active: {compressorInhibited ? 'YES (RO running)' : 'NO'} · Bilge:{' '}
                  {telemetry.bilgeDry ? 'DRY' : 'WET ALERT'}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#38BDF8]/30 bg-[#0B1926]/65 p-2 text-[10px]">
              <div className="flex items-center justify-between font-bold text-[#38BDF8]">
                <span>COLD-CHAIN &amp; PROVISIONING</span>
                <span className="font-mono text-[9px] text-[#22C55E]">
                  FRZ {telemetry.freezerTempC.toFixed(1)}°C
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(
                  [
                    ['Freezer65L_Eco45W', '65L -18°C Eco 45W'],
                    ['AlpicoolGE50_Eco45W', 'GE50 ECO 45W'],
                    ['AlpicoolGE50_Max60W', 'GE50 MAX 60W'],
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
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[9px]">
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
                  {tropicalClimate ? 'Tropical 3.5L/d' : 'Temperate 3.0L/d'}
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
              <div className="mt-1.5 space-y-0.5 border-t border-[#38BDF8]/25 pt-1 text-[9px] text-[#F8FAFC]">
                <div>
                  Vent clearance &gt;=10–15 cm · Buf days: <strong>{bufferedDays}d</strong> · Req
                  water: <strong className="text-[#22C55E]">{requiredWaterL} L</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'steering' && (
          <div className="mt-2 rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2.5 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>STEERING: 0 W 316L HEBRIDEAN WINDVANE VS. PYPILOT</span>
              <span className="rounded border border-[#38BDF8]/40 bg-[#0B1926] px-1.5 py-0.5 font-mono text-[9px] text-[#38BDF8]">
                NO_AUTOPILOT_WRITE
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={windvaneActive}
                onClick={() => {
                  setWindvaneActive(true);
                  setPypilotArmed(false);
                }}
                className={`${button} min-h-8 border px-2.5 text-[10px] font-bold ${
                  windvaneActive
                    ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                    : 'border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B]'
                }`}
              >
                0 W 316L Windvane: {windvaneActive ? 'ENGAGED' : 'OFF'}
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
                className={`${button} min-h-8 border px-2.5 text-[10px] font-bold ${
                  pypilotArmed
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                    : 'border-[#38BDF8]/40 bg-[#0B1926] text-[#38BDF8]'
                }`}
              >
                Pypilot ({pypilotArmed ? 'ARMED' : 'StandbyAtBoot'})
              </button>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#F59E0B]/20 pt-1.5 font-mono text-[9px]">
              <div>
                windvane_active: <strong>{windvaneActive ? '1' : '0'}</strong>
              </div>
              <div>
                GNSS/Nav:{' '}
                <strong className={gnssNavFresh ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {gnssNavFresh ? 'OK' : 'STALE'}
                </strong>
              </div>
              <div>
                WGS84:{' '}
                <strong className={wgs84DatumOk ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                  {wgs84DatumOk ? 'OK' : 'FAIL'}
                </strong>
              </div>
            </div>
          </div>
        )}

        {section === 'radio_msi' && (
          <div className="mt-2 rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 p-2.5 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#38BDF8]">
              <span>GX1400GPS/E (OPTO RS-422) + 1× RTL-SDR BLOG V4L</span>
              <span className="font-mono text-[9px] text-[#22C55E]">
                #{priorityIdx + 1} {MSI_PRIORITY[priorityIdx]} · MSI{' '}
                {telemetry.hydroWeather.msiHealth.valid ? 'OK (<=4h)' : 'STALE'}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[
                'GX1400GPS/E ($CDDSC/$CDDSE)',
                '518/490 kHz NAVTEX',
                'HF Weatherfax & RTTY',
                'BBC Shipping / Inshore',
                'HM Coastguard MSI',
                'SatEgc',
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
            <div className="mt-2 flex flex-wrap gap-1 border-t border-[#38BDF8]/25 pt-1.5">
              {MSI_PRIORITY.map((p, idx) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={priorityIdx === idx}
                  onClick={() => setPriorityIdx(idx)}
                  className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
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
        )}

        {section === 'starlink_bat' && (
          <div className="mt-2 grid gap-2 text-[10px] sm:grid-cols-2">
            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#0D0E12] p-2">
              <div className="font-bold text-[#38BDF8]">PASSAGE &amp; ON-DEMAND STARLINK</div>
              <div className="mt-1.5 flex gap-1.5">
                {(['CoastalUk', 'Offshore'] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    aria-pressed={passageZone === z}
                    onClick={() => setPassageZone(z)}
                    className={`cursor-pointer rounded border px-2 py-0.5 text-[9px] font-bold ${
                      passageZone === z
                        ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                        : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                    }`}
                  >
                    {z} (25nm)
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={starlinkOnDemand}
                  onClick={() => setStarlinkOnDemand(!starlinkOnDemand)}
                  className={`cursor-pointer rounded border px-2 py-0.5 text-[9px] font-bold ${
                    starlinkOnDemand
                      ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                      : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  Starlink: {starlinkOnDemand ? 'REQ (12.8→57V)' : 'OFF (0W)'}
                </button>
              </div>
              <div className="mt-1.5 text-[9px] text-[#38BDF8]">
                Wake: next_broadcast_epoch - 90s · Never always-on
              </div>
            </div>

            <div className="rounded-lg border border-[#22C55E]/35 bg-[#09150E]/60 p-2">
              <div className="font-bold text-[#22C55E]">BATTERY &amp; SOLAR DATA</div>
              <div className="mt-1 space-y-0.5 font-mono text-[9px] text-[#F8FAFC]">
                <div>Fogstar Drift 12V 280Ah (3,584Wh nom / ~2,867Wh @ 80% DoD, 500A shunt)</div>
                <div>
                  {telemetry.netCurrentA >= 0
                    ? `+${telemetry.netCurrentA.toFixed(1)}A`
                    : `${telemetry.netCurrentA.toFixed(1)}A`}{' '}
                  ({telemetry.chargeSource}) · Solar: 250W–300W UK → MPPT 100/30 ({telemetry.solarW}W)
                  · TNK {telemetry.tankPct}% · Bilge {telemetry.bilgeDry ? 'DRY' : 'WET'}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'modes_audio' && (
          <div className="mt-2 grid gap-2 text-[10px] sm:grid-cols-2">
            <div className="rounded-lg border border-[#F59E0B]/35 bg-[#0D0E12] p-2">
              <div className="flex items-center justify-between font-bold text-[#38BDF8]">
                <span>ZERO BOOT &amp; DOCKED 3A / 3B / 3C</span>
                <span className="font-mono text-[9px] text-[#22C55E]">
                  {liteCfg.zeroBootMode === 'DockedMode3CleanP2Go' ? 'MODE 3 CLEAN' : 'TRANSIT 15:10'}
                </span>
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <button
                  type="button"
                  aria-pressed={liteCfg.zeroBootMode === 'MarineTransitDualMonitor'}
                  onClick={() => setBootMode('MarineTransitDualMonitor')}
                  className={`cursor-pointer rounded border px-2 py-0.5 text-[9px] font-bold ${
                    liteCfg.zeroBootMode === 'MarineTransitDualMonitor'
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#090A0D]'
                      : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  TRANSIT (Games Locked)
                </button>
                <button
                  type="button"
                  aria-pressed={liteCfg.zeroBootMode === 'DockedMode3CleanP2Go'}
                  onClick={() => setBootMode('DockedMode3CleanP2Go')}
                  className={`cursor-pointer rounded border px-2 py-0.5 text-[9px] font-bold ${
                    liteCfg.zeroBootMode === 'DockedMode3CleanP2Go'
                      ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                      : 'border-[#F59E0B]/35 bg-[#090A0D] text-[#F59E0B]'
                  }`}
                >
                  Docked Mode 3 (Clean P2Go)
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(
                  [
                    ['Docked3AP2GoAndGenXEngines', '3A · P2Go + 6 Gen-X (no Hatari)'],
                    ['Docked3BCleanAudioVideo', '3B · Clean A/V'],
                    ['Docked3CCleanLightDesktop', '3C · Light Desktop'],
                  ] as const
                ).map(([sub, lbl]) => (
                  <button
                    key={sub}
                    type="button"
                    aria-pressed={liteCfg.docked3SubView === sub}
                    onClick={() => setDockedSub(sub)}
                    className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                      liteCfg.docked3SubView === sub
                        ? 'border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]'
                        : 'border-[#F59E0B]/30 bg-[#090A0D] text-[#F59E0B]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 font-mono text-[9px] text-[#94A3B8]">
                {CANONICAL_SPEC_VERSION} · Vault: {CANONICAL_VAULT_KEY_INFO} · 3× 5V 5A rails · 3.3V max
              </div>
            </div>

            <div className="rounded-lg border border-[#38BDF8]/35 bg-[#0B1926]/65 p-2">
              <div className="font-bold text-[#38BDF8]">4-TIER CABIN SPEAKER (BUCK RAIL 3)</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(Object.keys(SPEAKER_LABELS) as CabinSpeakerProfile[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    aria-pressed={liteCfg.speakerProfile === sp}
                    onClick={() =>
                      setLiteCfg((prev) => ({ ...prev, speakerProfile: sp }))
                    }
                    className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                      liteCfg.speakerProfile === sp
                        ? 'border-[#22C55E] bg-[#09150E] text-[#22C55E]'
                        : 'border-[#38BDF8]/35 bg-[#090A0D] text-[#38BDF8]'
                    }`}
                  >
                    {SPEAKER_LABELS[sp].short}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 text-[9px] text-[#F8FAFC]">
                {SPEAKER_LABELS[liteCfg.speakerProfile].note}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-1.5 truncate border-t border-[#F59E0B]/30 pt-1 font-mono text-[9px] font-semibold text-[#38BDF8]">
        {waterBatch} · {cooler} · {passageZone} · Starlink{' '}
        {starlinkOnDemand ? 'ON-DEMAND' : '0W OFF'} · TNK {telemetry.tankPct}% · Bilge{' '}
        {telemetry.bilgeDry ? 'DRY' : 'WET'}
      </div>
    </div>
  );
}
