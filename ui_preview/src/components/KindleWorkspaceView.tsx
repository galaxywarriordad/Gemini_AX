import React, { useMemo, useState } from "react";

export type KindleSubView = "docs" | "checklist" | "route" | "meals";
export type KindleDocFilter = "all" | "partA" | "partB" | "tweaks";
export type KindleCheckMode = "pre" | "post";

export interface KindleWorkspaceViewProps {
  initialView?: KindleSubView;
  compact?: boolean;
}

interface KindleDocSection {
  id: string;
  part: Exclude<KindleDocFilter, "all">;
  badge: string;
  title: string;
  summary: string;
  files: string[];
  guardrail: string;
  sampleMarkdown: string;
}

export interface WaterDayRow {
  day: number;
  startL: string;
  useL: string;
  roAddL: string;
  endL: string;
  roTriggered: boolean;
}

export interface WaterScheduleResult {
  crew: number;
  days: number;
  bufferPct: number;
  rateL: number;
  startWaterL: number;
  roBatchCapL: number;
  triggerWaterL: number;
  bufferedCrewDays: number;
  totalRequiredL: number;
  dailyUseL: number;
  roKickInDay: number | null;
  rows: WaterDayRow[];
}

const PRE_SAIL_CHECKLIST: string[] = [
  '15.6" HD156 touch, SmartSolar MPPT 100/30 & IP20 boards strictly in-cabin',
  "Cubie A5E + screwed 256GB BC711 NVMe in IP65/IP67 box (bottom glands, 100-150mm drip loops)",
  "microSD empty in active duty; Wi-Fi 6 rfkill-blocked offshore; 3.3V (3.63V max) logic safe",
  "Fogstar 12V 280Ah (~2,867Wh @ 80% DoD) busbar fuses & >0°C charge guard verified",
  "Piccolo-2go Marine (<140MB SquashFS zstd, 1024MB ZRAM, /dev/watchdog) & eth0 WoL/AX_READY OK",
  "S3 sleep (~2.5W) + WAL sync; P05 off-grid mapplot cap; P0 Dock-gated; GNSS/AIS/MSI/WGS84 OK",
  "0W 316L Hebridean windvane + Qty 2 spares vs. Pypilot (StandbyAtBoot); Core 0 alarms on DAC lock",
  "65L freezer pre-cooled 12-24h on 240V AC to -18.0°C; 0W 36QT coolbox & RO compressor hold tested",
  "Bananas separated from ethylene produce; cardboard stripped ashore; tins marked; glass padded",
];

const POST_SAIL_CHECKLIST: string[] = [
  "Record final passage log, bearings/fixes, engine hours & fuel/jerry status",
  "Shut down engine cleanly; verify raw-water exhaust & bilge dry/operational",
  "Coil & stow halyards/lines; fit mainsail cover; lock wheel; engage Pypilot StandbyAtBoot",
  "Fit instrument covers; power down non-watchkeeping electronics; turn on anchor/nav lights",
  "Open hatches & rig mosquito screens; check battery SoC & 250-300W solar / shore connection",
  "Stow winch handles & loose gear; secure dinghy/fenders; seal sea-day rubbish",
  "Rinse salt off deck/hardware & align boom clear of solar panels",
];

const KINDLE_DOC_SECTIONS: KindleDocSection[] = [
  {
    id: "partA-master",
    part: "partA",
    badge: "PART A · 3 FILES",
    title: "1. Master Architecture & Marine-Lite Baseline",
    summary:
      "Load on Day One for 26–40 ft yacht layouts (8+ yr old hulls), 12.8V -> 5.0V buck rails, and bounded watchkeeping vs. display roles.",
    files: [
      "Piccolo_AX_Marine_Canonical_Master_Spec_v5_68 (8).md",
      "MANUAL_Piccolo-AX_Marine-Lite.md",
      "README (6).md",
    ],
    guardrail: 'USB Target: /documents/PartA_Master/ · 15.6" touch & IP20 boards strictly in-cabin',
    sampleMarkdown:
      "# Piccolo-AX Marine (v5.68) — Canonical Master Spec\n" +
      "- Target: 26–40 ft yachts (8+ yr hulls)\n" +
      "- Cubie A5E: headless watchkeeping, IP65/IP67 box, 100–150mm drip loops, empty microSD, Wi-Fi 6 rfkill offshore\n" +
      "- GPU: RTX 3050 6GB (70W) marine default; GTX 980 Ti & GTX 1660-series supported\n" +
      "- Power: Fogstar 12V 280Ah + 250–300W solar + SmartSolar MPPT 100/30\n" +
      "- Cold & Water: 65L freezer (-18.0°C, Eco 45W, >=10–15cm vent, RO hold) + 0W coolbox; 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2",
  },
  {
    id: "partA-hydraulics",
    part: "partA",
    badge: "PART A · 6 FILES",
    title: "2. Windvane, Watermaker Hydraulics & Cold Chain",
    summary:
      "0W 316L Hebridean windvane (+2 spares), 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2, and 65L freezer (-18.0°C) + 0W coolbox.",
    files: [
      "navigation-cold-water-steering-reference-v5_68.md",
      "Piccolo_AX_Marine_Watermaker_Purifier_Spec_v1_4 (17).md",
      "manual-foot-pump-chubby1-v5_62.md",
      "chubby1-warm-feed-chubby2-fresh-v5_60.md",
      "freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md",
      "Bungee_Cord_fishing.md",
    ],
    guardrail: "USB Target: /documents/PartA_Hydraulics_Windvane/ · Anti-syphon >300–450mm · Vent >=10–15cm",
    sampleMarkdown:
      "# Navigation, Cold Chain, Water & Steering (v5.68)\n" +
      "- 0W 316L Hebridean windvane (Qty 2 spares) vs. Pypilot (StandbyAtBoot)\n" +
      "- Direct 12V RO (Pumptec 107SS + SEAFLO 51 + SW30-2521) with 2x Chubby Apollo 30L (60L)\n" +
      "- 65L freezer (-18.0°C, Eco 45W, freezer_inhibit_during_ro) + 0W coolbox",
  },
  {
    id: "partA-nodes",
    part: "partA",
    badge: "PART A · 8 FILES",
    title: "3. Cubie A5E, Intel Node, Monitors & Zero Build",
    summary:
      "Radxa Cubie A5E IP65/IP67 box, SK hynix BC711 NVMe, Piccolo-2go, 70W RTX 3050 6GB default GPU, GNSS & Zero reference.",
    files: [
      "cubie_a5e_watchkeeping.md",
      "Piccolo2go_Marine_Supporting_Files (13).md",
      "piccolo2go-and-cpp20-schemas.md",
      "cpp20-marine-schema-v5_68.md",
      "power-and-watchkeeping-reference-v5_68.md",
      "rtx3050-70w-and-v5_66-spec.md",
      "Capsule_Gemini_AX_Marine_GNSS_Spec_v3_9 (1).md",
      "Capsule_Gemini_AX_Unified_4Mode_Design_v2_2_PeripheralProfiles (12).md",
    ],
    guardrail: "USB Target: /documents/PartA_Compute_Nodes/ · Keep microSD empty in active Cubie duty",
    sampleMarkdown:
      "# Radxa Cubie A5E Watchkeeping Rules\n" +
      "- A5E 2GB-A527, Piccolo-2go <140MB SquashFS zstd, 1024MB LZ4 ZRAM, /dev/watchdog\n" +
      "- Screwed-down 256GB SK hynix BC711 NVMe in IP65/IP67 box; microSD empty; 3.3V GPIO (3.63V max)",
  },
  {
    id: "partB-commissioning",
    part: "partB",
    badge: "PART B · 2 FILES",
    title: "4. Commissioning Checklist & Master Doc Index",
    summary: "Dockside and sea-trial sign-off checks plus cross-reference index across v5.68 documents.",
    files: ["pre-sail-commissioning-checklist-v5_68.md", "README (9).md"],
    guardrail: "USB Target: /documents/PartB_Commissioning/ · Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE",
    sampleMarkdown:
      "# Pre-Sail Commissioning Checklist (v5.68)\n" +
      '- [ ] Indoor-only 15.6" monitors & IP20 boards verified\n' +
      "- [ ] Cubie IP65/IP67 box, drip loops, empty microSD & >0°C LiFePO4 charge guard verified\n" +
      "- [ ] 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2 & freezer_inhibit_during_ro verified",
  },
  {
    id: "partB-watchkeeping",
    part: "partB",
    badge: "PART B · 8 FILES",
    title: "5. Watchkeeping, Wake, Radio/MSI, Steering & Audit",
    summary:
      "Headless Cubie off-dock gate, 102B WoL, broadcast wake, MSI/NAVTEX/DSC, OpenPlotter v4 audit & 4-mode memory rules.",
    files: [
      "cubie-audio-gate-and-crew-alerts-v5_64.md",
      "Piccolo_AX_Marine_Docked_Sleep_Cubie_WoL_v1_3 (1).md",
      "Piccolo_AX_Marine_Broadcast_Wake_Spec (14).md",
      "Piccolo_AX_Marine_Node_Adaptive_GPU_Design_v4_3 (1).md",
      "Capsule_Gemini_AX_Marine_Mode4_Detailed_Design_v4_2 (1).md",
      "Capsule_Gemini_AX_Marine_MSI_Spec_v3_8 (1).md",
      "Capsule_Gemini_AX_Marine_OpenPlotter_Audit_v3_6 (1).md",
      "gemini-ax-core-reference-v5_68 (10).md / 4-mode-topology-and-memory (11).md / State_IO_And_Apps_Guide_v3_4",
    ],
    guardrail: "USB Target: /documents/PartB_Watchkeeping/ · StandbyAtBoot · Enforce per-feed staleness",
    sampleMarkdown:
      "# Mode 4 & Watchkeeping Guardrails\n" +
      "- Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE · StandbyAtBoot\n" +
      "- Freshness: GNSS <=5000ms, nav/depth/wind/IMU <=2000ms, AIS >600000ms stale, MSI 14400s (4h)",
  },
  {
    id: "tweaks-kindle",
    part: "tweaks",
    badge: "KND-TWEAK-00",
    title: "6. Kindle USB Root, WIFI_NO_NET_PROBE & ~ds",
    summary:
      "No native Navionics/iNavX/Aqua Map on Kindle; static/snapshot-first browser (no live chart pan); WIFI_NO_NET_PROBE on USB root; ~ds awake.",
    files: [
      "Empty file WIFI_NO_NET_PROBE (no extension) in Kindle USB root",
      "Search ~ds on Kindle home screen to disable screensaver sleep",
    ],
    guardrail: "Repo Index: docs/marine/kindle-offline-pack-index-v5_68.md",
    sampleMarkdown:
      "# Kindle E-Ink Practical Boat Tweaks\n" +
      "- Add empty file WIFI_NO_NET_PROBE (no extension) to Kindle USB root for offline boat LAN Wi-Fi\n" +
      "- Search ~ds on Kindle home screen to prevent screensaver sleep",
  },
];

export function computeKindleWaterSchedule(
  crewInput: number,
  daysInput: number,
  bufferPctInput: number,
  rateLInput: number,
  startWaterL = 60.0,
  roBatchCapL = 60.0,
): WaterScheduleResult {
  const crew = Math.max(1, Math.min(12, Math.floor(Number(crewInput) || 1)));
  const days = Math.max(1, Math.min(60, Math.floor(Number(daysInput) || 1)));
  const bufferPct = bufferPctInput === 25 ? 25 : 30;
  const rateL = rateLInput === 3.5 ? 3.5 : 3.0;
  const triggerWaterL = startWaterL * 0.5;
  const bufferedCrewDays = Math.ceil(crew * days * (1 + bufferPct / 100));
  const totalRequiredL = bufferedCrewDays * rateL;
  const dailyUseL = crew * rateL;

  let currentL = startWaterL;
  let cumulativeDeliveredL = startWaterL;
  let roKickInDay: number | null = null;
  const rows: WaterDayRow[] = [];

  for (let d = 1; d <= days; d++) {
    const dayStartL = currentL;
    const afterUseL = dayStartL - dailyUseL;
    let roAddL = 0;
    let roTriggered = false;

    if (afterUseL < triggerWaterL) {
      roTriggered = true;
      if (roKickInDay === null) roKickInDay = d;
      const remainingNeedL = Math.max(0, totalRequiredL - cumulativeDeliveredL);
      const targetEndL = Math.min(roBatchCapL, Math.max(triggerWaterL, afterUseL + remainingNeedL));
      roAddL = Math.max(0, Math.round((targetEndL - afterUseL) * 10) / 10);
      cumulativeDeliveredL += roAddL;
      currentL = Math.round((afterUseL + roAddL) * 10) / 10;
    } else {
      currentL = Math.round(afterUseL * 10) / 10;
    }

    rows.push({
      day: d,
      startL: dayStartL.toFixed(1),
      useL: (-dailyUseL).toFixed(1),
      roAddL: roAddL > 0 ? `+${roAddL.toFixed(1)}` : "0.0",
      endL: currentL.toFixed(1),
      roTriggered,
    });
  }

  return {
    crew,
    days,
    bufferPct,
    rateL,
    startWaterL,
    roBatchCapL,
    triggerWaterL,
    bufferedCrewDays,
    totalRequiredL,
    dailyUseL,
    roKickInDay,
    rows,
  };
}

export const KindleWorkspaceView: React.FC<KindleWorkspaceViewProps> = ({
  initialView = "docs",
  compact = false,
}) => {
  const [subView, setSubView] = useState<KindleSubView>(initialView);
  const [docFilter, setDocFilter] = useState<KindleDocFilter>("all");
  const [selectedDocId, setSelectedDocId] = useState<string>(KINDLE_DOC_SECTIONS[0].id);
  const [checkMode, setCheckMode] = useState<KindleCheckMode>("pre");
  const [preDone, setPreDone] = useState<boolean[]>(() => PRE_SAIL_CHECKLIST.map(() => false));
  const [postDone, setPostDone] = useState<boolean[]>(() => POST_SAIL_CHECKLIST.map(() => false));
  const [crew, setCrew] = useState<number>(4);
  const [days, setDays] = useState<number>(4);
  const [bufferPct, setBufferPct] = useState<number>(30);
  const [rateL, setRateL] = useState<number>(3.0);
  const [zoom, setZoom] = useState<10 | 8>(10);
  const [fontStyle, setFontStyle] = useState<"serif" | "sans">("serif");

  const water = useMemo(
    () => computeKindleWaterSchedule(crew, days, bufferPct, rateL, 60.0, 60.0),
    [crew, days, bufferPct, rateL],
  );

  const visibleSections = useMemo(
    () => KINDLE_DOC_SECTIONS.filter((s) => docFilter === "all" || s.part === docFilter),
    [docFilter],
  );

  const activeDoc = useMemo(
    () => KINDLE_DOC_SECTIONS.find((s) => s.id === selectedDocId) || visibleSections[0] || KINDLE_DOC_SECTIONS[0],
    [selectedDocId, visibleSections],
  );

  const checklistItems = checkMode === "pre" ? PRE_SAIL_CHECKLIST : POST_SAIL_CHECKLIST;
  const checklistDone = checkMode === "pre" ? preDone : postDone;

  const toggleCheckAt = (idx: number) => {
    if (checkMode === "pre") {
      setPreDone((prev) => prev.map((v, i) => (i === idx ? !v : v)));
    } else {
      setPostDone((prev) => prev.map((v, i) => (i === idx ? !v : v)));
    }
  };

  return (
    <section aria-label="Kindle PW3 Workspace" className="space-y-4">
      <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">
              Kindle PW3 Workspace · 6" (1448×1072 · 300 PPI)
            </div>
            <div className="mt-1 text-base font-bold text-white">A clear view. A quieter passage.</div>
            <div className="mt-0.5 text-xs text-slate-300">
              Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater. One optional Kindle display.
            </div>
          </div>
          <div className="font-mono text-[11px] text-amber-300">
            WIFI_NO_NET_PROBE (USB root) · ~ds awake · No live pan
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["docs", "Doc Hub (Part A & B)"],
              ["checklist", "Checklist & Water"],
              ["route", "Route & Map"],
              ["meals", "Meal Plan"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubView(id)}
              className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                subView === id
                  ? "border-sky-400 bg-sky-400 text-slate-950"
                  : "border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-4 items-start ${compact ? "grid-cols-1" : "lg:grid-cols-[310px_minmax(0,1fr)]"}`}>
        <aside className="rounded-lg border border-slate-700 bg-slate-900 p-3.5 space-y-3 text-xs">
          <div className="font-semibold uppercase tracking-wider text-sky-400">
            Passage Water &amp; Display Settings
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-slate-300">
              Crew
              <input
                type="number"
                min={1}
                max={12}
                value={crew}
                onChange={(e) => setCrew(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
              />
            </label>
            <label className="text-slate-300">
              Days
              <input
                type="number"
                min={1}
                max={60}
                value={days}
                onChange={(e) => setDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
              />
            </label>
            <label className="text-slate-300">
              Buffer (%)
              <select
                value={bufferPct}
                onChange={(e) => setBufferPct(parseInt(e.target.value, 10) || 30)}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
              >
                <option value={25}>25%</option>
                <option value={30}>30%</option>
              </select>
            </label>
            <label className="text-slate-300">
              Rate (L/p/d)
              <select
                value={rateL}
                onChange={(e) => setRateL(parseFloat(e.target.value) || 3.0)}
                className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
              >
                <option value={3.0}>3.0 L/p/d</option>
                <option value={3.5}>3.5 L/p/d</option>
              </select>
            </label>
          </div>

          <label className="block text-slate-300">
            Kindle Font
            <select
              value={fontStyle}
              onChange={(e) => setFontStyle(e.target.value === "sans" ? "sans" : "serif")}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
            >
              <option value="serif">Serif (Bookerly / Georgia)</option>
              <option value="sans">Sans (High-Legibility UI)</option>
            </select>
          </label>

          <div className="rounded border border-slate-800 bg-slate-950 p-2 font-mono text-[10.5px] text-slate-300 space-y-1">
            <div>WORST-CASE 0L CREW · RO TRIGGER: &lt;50% (30.0L)</div>
            <div>
              {water.roKickInDay !== null
                ? `RO KICKS IN: DAY ${water.roKickInDay}`
                : "RO NOT TRIGGERED (<30.0L not hit)"}
            </div>
            <div>Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE</div>
          </div>
        </aside>

        <div className="mx-auto w-full max-w-[510px] rounded-[22px] border-2 border-slate-600 bg-zinc-900 p-4 shadow-xl">
          <div className="mb-2 flex justify-between font-mono text-[10px] text-slate-400">
            <span>KINDLE PW3 · 6" (1448×1072)</span>
            <span>STANDBYATBOOT · NO_AUTOPILOT_WRITE</span>
          </div>

          <div
            className={`border-2 border-black bg-white p-3 text-black ${
              fontStyle === "sans" ? "font-sans" : "font-serif"
            }`}
          >
            <div className="mb-2.5 border-2 border-black p-2">
              <div className="font-mono text-xs font-extrabold uppercase">
                {subView === "docs"
                  ? "Offline Kindle Doc Hub (Part A & B)"
                  : subView === "checklist"
                    ? "Pre-Departure Checklist & <50% RO Water"
                    : subView === "route"
                      ? "Solent -> Isle of Wight (Cowes)"
                      : "Meal Plan · 65L Freezer + 0W Coolbox"}
              </div>
              <div className="mt-1 font-mono text-[10px] font-bold">
                WIFI_NO_NET_PROBE (USB root) · ~ds AWAKE · STATIC SNAPSHOT
              </div>
            </div>

            {subView === "docs" && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] font-bold">
                  {(
                    [
                      ["all", "ALL CURATED (26 .md)"],
                      ["partA", "PART A: BUILD (16 .md)"],
                      ["partB", "PART B: WATCH (10 .md)"],
                      ["tweaks", "USB & ~DS TWEAKS"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDocFilter(key)}
                      className={`border-2 border-black px-2 py-1 text-left ${
                        docFilter === key ? "bg-black text-white" : "bg-white text-black"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {visibleSections.map((sec) => (
                  <div key={sec.id} className="border-2 border-black bg-white">
                    <div className="flex items-center justify-between border-b border-black bg-zinc-100 px-2 py-1 font-mono text-[10px] font-extrabold">
                      <button
                        type="button"
                        onClick={() => setSelectedDocId(sec.id)}
                        className="text-left underline"
                      >
                        {sec.title}
                      </button>
                      <span className="bg-black px-1.5 py-0.5 text-[9px] text-white">{sec.badge}</span>
                    </div>
                    <div className="p-2 text-xs leading-snug">
                      <div>{sec.summary}</div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 font-mono text-[10px]">
                        {sec.files.map((fileName) => (
                          <li key={fileName}>{fileName}</li>
                        ))}
                      </ul>
                      <div className="mt-2 border-l-2 border-black bg-zinc-100 px-2 py-1 font-mono text-[9.5px]">
                        {sec.guardrail}
                      </div>
                    </div>
                  </div>
                ))}

                <div className="border-2 border-black bg-zinc-100 p-2">
                  <div className="font-mono text-[10px] font-extrabold uppercase">
                    Selected Section Notes: {activeDoc.title}
                  </div>
                  <pre className="mt-1.5 whitespace-pre-wrap border border-black bg-white p-2 font-mono text-[9.5px] leading-snug text-black">
                    {activeDoc.sampleMarkdown}
                  </pre>
                </div>
              </div>
            )}

            {subView === "checklist" && (
              <div className="space-y-2.5">
                <div className="flex gap-1.5 font-mono text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setCheckMode("pre")}
                    className={`border-2 border-black px-2 py-1 ${
                      checkMode === "pre" ? "bg-black text-white" : "bg-white text-black"
                    }`}
                  >
                    Pre-Sail (9)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckMode("post")}
                    className={`border-2 border-black px-2 py-1 ${
                      checkMode === "post" ? "bg-black text-white" : "bg-white text-black"
                    }`}
                  >
                    Post-Sail (7)
                  </button>
                </div>

                <div className="divide-y divide-black border border-black">
                  {checklistItems.map((item, idx) => {
                    const checked = Boolean(checklistDone[idx]);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleCheckAt(idx)}
                        className={`flex w-full items-start gap-2 p-1.5 text-left text-xs ${
                          checked ? "bg-zinc-100" : "bg-white"
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border-2 border-black font-mono text-[10px] font-black ${
                            checked ? "bg-black text-white" : "bg-white text-black"
                          }`}
                        >
                          {checked ? "X" : ""}
                        </span>
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between bg-black px-2 py-1 font-mono text-[10px] font-extrabold text-white">
                  <span>Water vs. Stored (&lt;50% RO Trigger)</span>
                  <span>
                    {water.days}D·{water.crew}C · {water.totalRequiredL.toFixed(1)}L
                  </span>
                </div>

                <div className="border border-black bg-zinc-100 px-2 py-1 font-mono text-[10px] font-bold">
                  0L CREW BASE · {water.bufferedCrewDays} BUF DAYS ({water.bufferPct}%) · USE{" "}
                  {water.dailyUseL.toFixed(1)}L/D
                </div>

                <table className="w-full border-collapse font-mono text-[10px]">
                  <thead>
                    <tr className="bg-black text-white">
                      <th className="border border-black px-1.5 py-1 text-left">Day</th>
                      <th className="border border-black px-1.5 py-1 text-left">Start</th>
                      <th className="border border-black px-1.5 py-1 text-left">Use</th>
                      <th className="border border-black px-1.5 py-1 text-left">RO+</th>
                      <th className="border border-black px-1.5 py-1 text-left">End</th>
                      <th className="border border-black px-1.5 py-1 text-left">RO &lt;50%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {water.rows.map((row) => (
                      <tr key={row.day}>
                        <td className="border border-black px-1.5 py-1">D{row.day}</td>
                        <td className="border border-black px-1.5 py-1">{row.startL}</td>
                        <td className="border border-black px-1.5 py-1">{row.useL}</td>
                        <td className="border border-black px-1.5 py-1">{row.roAddL}</td>
                        <td className="border border-black px-1.5 py-1">{row.endL}</td>
                        <td className="border border-black px-1.5 py-1">
                          {row.roTriggered ? (
                            <span className="bg-black px-1 font-bold text-white">RO &lt;50%</span>
                          ) : (
                            "OK"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {subView === "route" && (
              <div className="space-y-2">
                <div className="flex gap-1.5 font-mono text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setZoom(10)}
                    className={`border-2 border-black px-2 py-1 ${
                      zoom === 10 ? "bg-black text-white" : "bg-white text-black"
                    }`}
                  >
                    Zoom 10 (~0.8 NM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(8)}
                    className={`border-2 border-black px-2 py-1 ${
                      zoom === 8 ? "bg-black text-white" : "bg-white text-black"
                    }`}
                  >
                    Zoom 8 (~3.2 NM)
                  </button>
                </div>

                <svg
                  viewBox="0 0 420 200"
                  className="h-48 w-full border-2 border-black"
                  style={{ backgroundColor: "#e6e9ee" }}
                >
                  <polygon
                    points={
                      zoom === 10
                        ? "0,0 420,0 420,34 260,42 120,28 0,44"
                        : "0,0 420,0 420,56 260,64 120,52 0,68"
                    }
                    fill="#b8c2d1"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points={
                      zoom === 10
                        ? "0,158 105,148 190,165 420,182 420,200 0,200"
                        : "0,140 115,132 200,150 420,168 420,200 0,200"
                    }
                    fill="#b8c2d1"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <polyline
                    fill="none"
                    stroke="#000000"
                    strokeWidth="3.5"
                    points={
                      zoom === 10
                        ? "360,56 250,92 170,112 122,84 134,122"
                        : "310,74 235,98 182,114 148,92 158,118"
                    }
                  />
                </svg>

                <div className="border border-black bg-zinc-100 p-1.5 font-mono text-[10px] font-bold">
                  DEP Solent -&gt; WP01 Bramble -&gt; WP02 Egypt Pt -&gt; WP03 -&gt; ARR Cowes (~10.0 NM @ 5.5 kn)
                </div>
              </div>
            )}

            {subView === "meals" && (
              <div className="space-y-2 font-mono text-[10px]">
                <div className="border border-black bg-zinc-100 p-2 font-bold">
                  65L FREEZER (-18.0°C, Eco 45W, &gt;=10–15cm vent, RO hold) + 0W 36QT COOLBOX
                </div>
                <div className="border border-black p-2">
                  Day 1: 0W coolbox pre-chilled ashore · Day 2+: evening thaw to 0W coolbox · Bananas apart ·
                  Cardboard stripped ashore
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default KindleWorkspaceView;
