import React, { useMemo, useState } from "react";

export type KindleSubView = "docs" | "checklist" | "route" | "meals";
export type KindleDocFilter = "all" | "partA" | "partB" | "tweaks";
export type KindleCheckMode = "pre" | "post";

export interface KindleWorkspaceViewProps {
  initialView?: KindleSubView;
  compact?: boolean;
  onNotify?: (message: string) => void;
}

interface KindleDocSection {
  id: string;
  part: Exclude<KindleDocFilter, "all">;
  badge: string;
  title: string;
  summary: string;
  files: string[];
  guardrail: string;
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

const KINDLE_MD_SAMPLES: Record<string, string> = {
  "Piccolo_AX_Marine_Canonical_Master_Spec_v5_68 (8).md":
    "# Piccolo-AX Marine (v5.68) — Canonical Master Spec\n" +
    "- Target: 26–40 ft cruising yachts (including hulls 8+ years old)\n" +
    "- Cubie A5E: headless watchkeeping (~9–11.5W), IP65/IP67 box, 100–150mm drip loops, empty microSD, Wi-Fi 6 rfkill offshore\n" +
    "- GPU Policy: RTX 3050 6GB (70W) marine default; GTX 980 Ti & GTX 1660-series preserved\n" +
    "- Power: Fogstar 12V 280Ah (~2,867Wh @ 80% DoD) + 250–300W solar + SmartSolar MPPT 100/30\n" +
    "- Cold & Water: 65L freezer (-18.0°C, Eco 45W, >=10–15cm vent, RO hold) + 0W coolbox; 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2",

  "MANUAL_Piccolo-AX_Marine-Lite.md":
    "# Piccolo-AX Marine-Lite Manual\n" +
    "- A clear view. A quieter passage.\n" +
    "- Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater. One optional Kindle display.\n" +
    "- Power Rails: 3x synchronous 12.8V -> 5.0V 5A buck rails (16 AWG, 3–5A fuses); Zero acts strictly as downstream display/media consumer.",

  "README (6).md":
    "# Marine_AX (v5.68 Child Layer of Gemini_AX)\n" +
    '- Indoor-only rule: 15.6" touch monitors, SmartSolar MPPT 100/30 & IP20 boards strictly inside dry cabin\n' +
    "- Steering: 0W 316L Hebridean windvane (+2 spares) mutually exclusive with Pypilot (StandbyAtBoot)",

  "navigation-cold-water-steering-reference-v5_68.md":
    "# Navigation, Cold Chain, Water & Steering (v5.68)\n" +
    "- Steering: 0W 316L Hebridean windvane (Qty 2 spares) vs. Pypilot (StandbyAtBoot)\n" +
    "- Freshness: GNSS <=5000ms, nav/depth/wind/IMU <=2000ms, AIS >600000ms stale, MSI 14400s (4h), WGS84 datum check\n" +
    "- Hydraulics: 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2 + post-tank taste filter",

  "Piccolo_AX_Marine_Watermaker_Purifier_Spec_v1_4 (17).md":
    "# 12V Direct RO Watermaker Spec (v1.4)\n" +
    "- Pump Train: SEAFLO 51 boost + Pumptec 107SS (800–850 psi) + Dow FilmTec SW30-2521 membrane\n" +
    '- Storage: 2x Chubby Apollo 30L (60L total) recommended vs. 1x 30L; post-tank 10" carbon taste filter\n' +
    "- Rationing: 3.0 L/person/day temperate (3.5 L tropical) + 25–30% buffer; RO kicks in <50% stored",

  "manual-foot-pump-chubby1-v5_62.md":
    "# 0W Manual Foot-Pump Seawater Fill to Chubby 1 (v5.62)\n" +
    "- Zero-watt manual seawater lift from seacock/strainer to Chubby 1 raw-water reservoir\n" +
    "- Anti-syphon loop >= 300–450 mm above max heeled waterline with vented check valve\n" +
    "- Overflow/vent bottle prevents bilge spills during heeled filling",

  "chubby1-warm-feed-chubby2-fresh-v5_60.md":
    "# Two-Chubby Thermal-Prewarmed Desalination (v5.60)\n" +
    "- Stage 1: Fill Chubby 1 (30L) with seawater to pre-warm toward cabin ambient temperature\n" +
    "- Stage 2: Pump Chubby 1 -> 12V RO -> Chubby 2 (30L potable) for higher permeate flux and lower specific energy",

  "freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md":
    "# 65L Portable Freezer, 0W Coolbox & 250W–300W Solar (v5.67)\n" +
    "- 65L Freezer: Pre-cool 12–24h on 240V AC to -18.0°C; Eco 45W mode; >=10–15cm compressor vent clearance\n" +
    "- Interlock: freezer_inhibit_during_ro pauses compressor during 12V RO runs\n" +
    "- 0W 36QT Coolbox: Day 1 shore-packed; Day 2+ evening transfer from freezer to thaw by midday\n" +
    "- Solar: 250W–300W UK solar array via Victron SmartSolar MPPT 100/30",

  "Bungee_Cord_fishing.md":
    "# 0W Supplementary Bungee-Cord Handline Fishing\n" +
    "- Zero-watt passive trailing handline with heavy marine bungee shock absorber and strike telltale\n" +
    "- Safety: Clear of prop/rudder/windvane oar when maneuvering, reversing, or in traffic lanes; clean catch outside cockpit",

  "cubie_a5e_watchkeeping.md":
    "# Radxa Cubie A5E Watchkeeping Rules\n" +
    "- Hardware: A5E 2GB-A527, Piccolo-2go Marine (<140MB SquashFS zstd, 1024MB LZ4 ZRAM, /dev/watchdog)\n" +
    "- Storage & Box: Screwed-down 256GB SK hynix BC711 M.2 2230 NVMe in IP65/IP67 box; bottom glands + 100–150mm drip loops; microSD empty\n" +
    "- I/O & Net: 3.3V GPIO (3.63V max); eth0 (10.42.0.2 <-> 10.42.0.1); Wi-Fi 6 rfkill-blocked offshore",

  "Piccolo2go_Marine_Supporting_Files (13).md":
    "# Piccolo-2go Marine Supporting Buildroot & C++ Files\n" +
    "- Defconfig: configs/piccolo_cubie_a5e_marine_defconfig (1:2:1 Cortex-A55 core isolation)\n" +
    "- Init script: S01piccolo-cubie-isolate (IRQ affinity, ZRAM, /dev/watchdog)\n" +
    "- Wake helper: ax-marine-wake-prep.cpp (102B WoL & 40B WakeSync framing)",

  "piccolo2go-and-cpp20-schemas.md":
    "# Piccolo-2go Marine & C++20 Reference Schema Summary\n" +
    "- Summarizes deterministic Buildroot image boundaries (<140MB read-only SquashFS) and C++20 MarineModeConfig structures",

  "cpp20-marine-schema-v5_68.md":
    "# C++20 Marine Schema (v5.68) — capsule_marine_final_spec.hpp\n" +
    "- 512-byte packed MarineModeConfig struct with static_assert size/alignment checks\n" +
    "- Defines GPU profiles (RTX 3050 6GB 70W default, GTX 980 Ti & GTX 1660-series optional) and SteeringState::Armed guardrails",

  "power-and-watchkeeping-reference-v5_68.md":
    "# Power, Electrical & Watchkeeping Reference (v5.68)\n" +
    "- Bank: Fogstar Drift 12V 280Ah (~2,867Wh usable @ 80% DoD) with busbar fusing & >0°C LiFePO4 charge guard\n" +
    '- Compute & GPU: 70W RTX 3050 6GB marine default; indoor-only rule for 15.6" touch monitors & IP20 boards',

  "rtx3050-70w-and-v5_66-spec.md":
    "# 70W RTX 3050 6GB Marine GPU Policy\n" +
    "- Sets low-profile 70W RTX 3050 6GB as default marine GPU profile (no PCIe auxiliary cable required)\n" +
    "- Preserves GTX 980 Ti (bench/high-power) and GTX 1660-series compatibility",

  "Capsule_Gemini_AX_Marine_GNSS_Spec_v3_9 (1).md":
    "# Marine GNSS Hardware & Bus Spec (v3.9)\n" +
    "- Primary Puck: TOPGNSS GN-803G (u-blox M8030, persistent udev alias /dev/ttyGNSS_PRIMARY)\n" +
    "- Testing Only: VK-172 USB dongle excluded from offshore watchkeeping duty\n" +
    "- Guardrails: WGS84 datum enforcement and <=5000ms fix freshness window",

  "Capsule_Gemini_AX_Unified_4Mode_Design_v2_2_PeripheralProfiles (12).md":
    "# Unified 4-Mode Peripheral Profiles & Tier 0–3 Storage (v2.2)\n" +
    "- Profiles: BASIC, BASIC_PLUS_ZIGBEE, BASIC_PLUS_SDR, BASIC_PLUS_ZIGBEE_SDR\n" +
    "- Storage Tiers: Tier 0 volatile tmpfs, Tier 1 NVMe WAL/tiles, Tier 2/3 archive/vault boundaries",

  "pre-sail-commissioning-checklist-v5_68.md":
    "# Pre-Sail Commissioning Checklist (v5.68)\n" +
    '- [ ] Indoor-only 15.6" monitors, SmartSolar MPPT 100/30 & IP20 boards verified\n' +
    "- [ ] Cubie IP65/IP67 box, drip loops, empty microSD & >0°C LiFePO4 charge guard verified\n" +
    "- [ ] 0W foot-pump -> Chubby 1 -> 12V RO -> Chubby 2 & freezer_inhibit_during_ro verified\n" +
    "- [ ] GNSS/AIS/MSI/WGS84 freshness, windvane vs. Pypilot (StandbyAtBoot) & Core 0 alert audio verified",

  "README (9).md":
    "# Piccolo-AX Marine Documentation Index (v5.68)\n" +
    "- Master cross-reference map linking the Canonical Spec, Pre-Sail Checklist, Hydraulics/Cold Chain, Cubie/C++20, and Watchkeeping specs",

  "cubie-audio-gate-and-crew-alerts-v5_64.md":
    "# Cubie Audio Gate & Crew Alert Preemption (v5.64)\n" +
    "- Off-dock: Cubie A5E stays strictly headless with audio disabled\n" +
    "- Docked-only: Permits media/AI audio offload, muting/yielding immediately on watch alerts, RO runs, or departure",

  "Piccolo_AX_Marine_Docked_Sleep_Cubie_WoL_v1_3 (1).md":
    "# Docked S3 Sleep & Cubie 102B Wake-on-LAN (v1.3)\n" +
    "- Main Intel node suspends to S3 (~2.5W) when Docked; Cubie A5E sends 102B WoL magic packet over eth0 on scheduled or alert wake",

  "Piccolo_AX_Marine_Broadcast_Wake_Spec (14).md":
    "# Schedule-Aligned Marine Broadcast Wake Spec\n" +
    "- Wakes main node at next_broadcast_epoch - 90 s for MSI/weather capture, with RTC fallback (CoastalUk vs. Offshore >25 nm)",

  "Piccolo_AX_Marine_Node_Adaptive_GPU_Design_v4_3 (1).md":
    "# Adaptive Chartplotting GPU Design (v4.3)\n" +
    "- P0 interactive chartplotting gated to Docked + external power; P05/P8 low-power cap for automated off-grid watchkeeping",

  "Capsule_Gemini_AX_Marine_Mode4_Detailed_Design_v4_2 (1).md":
    "# Mode 4 (ax.mode=marine) Detailed Design (v4.2)\n" +
    "- Outbound steering/control flags default OFF until SteeringState::Armed\n" +
    "- Tracks per-feed staleness across GNSS, IMU/wind/depth, AIS, and MSI",

  "Capsule_Gemini_AX_Marine_MSI_Spec_v3_8 (1).md":
    "# Marine Safety Information (MSI) Spec (v3.8)\n" +
    "- Covers NAVTEX (518/490 kHz), VHF/DSC forecasts, navigational warnings, and distress/urgency/safety traffic handling",

  "Capsule_Gemini_AX_Marine_OpenPlotter_Audit_v3_6 (1).md":
    "# OpenPlotter v4 Documentation & Security Audit (v3.6)\n" +
    "- Flags stub chapters, avoids discontinued CAN-USB sticks, blocks unencrypted remote MQTT port 1883, and documents Pypilot switch pitfalls",

  "gemini-ax-core-reference-v5_68 (10).md, 4-mode-topology-and-memory (11).md, Capsule_Gemini_AX_State_IO_And_Apps_Guide_v3_4_OpenOptions (1).md":
    "# Gemini_AX / Capsule 4-Mode Core & Memory Reference (v5.68)\n" +
    "- Defines Mode 1–4 isolation, Tier 0–3 memory/vault encryption (HKDF-SHA256), and pre-session/telemetry state transitions",

  "WIFI_NO_NET_PROBE & ~ds":
    "# Kindle E-Ink Practical Boat Tweaks\n" +
    "- 1. Stage all 26 deduplicated Part A (16) + Part B (10) .md files into Kindle USB /documents/\n" +
    "- 2. Add empty file WIFI_NO_NET_PROBE (no extension) to Kindle USB root so offline boat LAN Wi-Fi stays connected\n" +
    "- 3. Search ~ds in the Kindle home search bar to disable screensaver sleep while referencing docs",
};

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
  },
  {
    id: "partB-commissioning",
    part: "partB",
    badge: "PART B · 2 FILES",
    title: "4. Commissioning Checklist & Master Doc Index",
    summary: "Dockside and sea-trial sign-off checks plus cross-reference index across v5.68 documents.",
    files: ["pre-sail-commissioning-checklist-v5_68.md", "README (9).md"],
    guardrail: "USB Target: /documents/PartB_Commissioning/ · Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE",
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
      "gemini-ax-core-reference-v5_68 (10).md, 4-mode-topology-and-memory (11).md, Capsule_Gemini_AX_State_IO_And_Apps_Guide_v3_4_OpenOptions (1).md",
    ],
    guardrail: "USB Target: /documents/PartB_Watchkeeping/ · StandbyAtBoot · Enforce per-feed staleness",
  },
  {
    id: "tweaks-kindle",
    part: "tweaks",
    badge: "KND-TWEAK-00",
    title: "6. Kindle USB Root, WIFI_NO_NET_PROBE & ~ds",
    summary:
      "No native Navionics/iNavX/Aqua Map on Kindle; static/snapshot-first browser (no live chart pan); WIFI_NO_NET_PROBE on USB root; ~ds awake.",
    files: ["WIFI_NO_NET_PROBE & ~ds"],
    guardrail: "Repo Index: docs/marine/kindle-offline-pack-index-v5_68.md",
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
  onNotify,
}) => {
  const [subView, setSubView] = useState<KindleSubView>(initialView);
  const [docFilter, setDocFilter] = useState<KindleDocFilter>("all");
  const [selectedFile, setSelectedFile] = useState<string>(
    "Piccolo_AX_Marine_Canonical_Master_Spec_v5_68 (8).md",
  );
  const [mdViewerOpen, setMdViewerOpen] = useState<boolean>(true);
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
    <section aria-label="Kindle PW3 Workspace" className="space-y-3">
      <div className="rounded-2xl border border-[#F59E0B]/50 bg-[#090A0D] p-4 text-[#F59E0B]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
              Kindle PW3 Workspace · 6" (1448×1072 · 300 PPI · Snapshot Safe)
            </div>
            <h2 className="mt-1 text-base font-bold text-[#F8FAFC]">
              A clear view. A quieter passage.
            </h2>
            <p className="mt-0.5 text-[11px] text-[#38BDF8]">
              Two 1920×1280 (15:10) cabin monitors. One 792×272 1-bit exterior repeater. One optional Kindle display.
            </p>
          </div>
          <div className="rounded-lg border border-[#F59E0B]/40 bg-[#0D0E12] px-2.5 py-1.5 font-mono text-[10px] text-[#FBBF24]">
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
              onClick={() => {
                setSubView(id);
                onNotify?.(`Kindle view switched: ${label}`);
              }}
              className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                subView === id
                  ? "border-[#38BDF8] bg-[#0B1926] text-[#38BDF8]"
                  : "border-[#F59E0B]/40 bg-[#090A0D] text-[#F59E0B] hover:bg-[#0D0E12]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid gap-4 items-start ${
          compact ? "grid-cols-1" : "lg:grid-cols-[310px_minmax(0,1fr)]"
        }`}
      >
        <aside className="rounded-2xl border border-[#F59E0B]/50 bg-[#090A0D] p-3.5 space-y-3 text-xs text-[#F59E0B]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
            Passage Water &amp; Kindle Guardrails
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-[#CBD5E1]">
              Crew
              <input
                type="number"
                min={1}
                max={12}
                value={crew}
                onChange={(e) => setCrew(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="mt-1 w-full rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-2 py-1 font-mono text-[#F8FAFC]"
              />
            </label>
            <label className="text-[11px] text-[#CBD5E1]">
              Days
              <input
                type="number"
                min={1}
                max={60}
                value={days}
                onChange={(e) => setDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="mt-1 w-full rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-2 py-1 font-mono text-[#F8FAFC]"
              />
            </label>
            <label className="text-[11px] text-[#CBD5E1]">
              Buffer (%)
              <select
                value={bufferPct}
                onChange={(e) => setBufferPct(parseInt(e.target.value, 10) || 30)}
                className="mt-1 w-full rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-2 py-1 font-mono text-[#F8FAFC]"
              >
                <option value={25}>25%</option>
                <option value={30}>30%</option>
              </select>
            </label>
            <label className="text-[11px] text-[#CBD5E1]">
              Rate (L/p/d)
              <select
                value={rateL}
                onChange={(e) => setRateL(parseFloat(e.target.value) || 3.0)}
                className="mt-1 w-full rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-2 py-1 font-mono text-[#F8FAFC]"
              >
                <option value={3.0}>3.0 L/p/d</option>
                <option value={3.5}>3.5 L/p/d</option>
              </select>
            </label>
          </div>

          <label className="block text-[11px] text-[#CBD5E1]">
            Kindle Font
            <select
              value={fontStyle}
              onChange={(e) => setFontStyle(e.target.value === "sans" ? "sans" : "serif")}
              className="mt-1 w-full rounded border border-[#F59E0B]/40 bg-[#0D0E12] px-2 py-1 font-mono text-[#F8FAFC]"
            >
              <option value="serif">Serif (Bookerly / Georgia)</option>
              <option value="sans">Sans (High-Legibility UI)</option>
            </select>
          </label>

          <div className="rounded-xl border border-[#22C55E]/50 bg-[#09150E] p-2.5 font-mono text-[10.5px] text-[#22C55E] space-y-1">
            <div>WORST-CASE 0L CREW · RO TRIGGER: &lt;50% (30.0L)</div>
            <div>
              {water.roKickInDay !== null
                ? `RO KICKS IN: DAY ${water.roKickInDay}`
                : "RO NOT TRIGGERED (<30.0L not hit)"}
            </div>
            <div>Backup Aid · Listen-Only · NO_AUTOPILOT_WRITE</div>
          </div>
        </aside>

        {/* High-contrast 6" E-Ink frame */}
        <div className="mx-auto w-full max-w-[515px] rounded-[22px] border-2 border-slate-600 bg-zinc-900 p-4 shadow-xl">
          <div className="mb-2 flex justify-between font-mono text-[10px] text-slate-400">
            <span>KINDLE PW3 · 6" (1448×1072)</span>
            <span>STANDBYATBOOT · NO_AUTOPILOT_WRITE</span>
          </div>

          <div
            className={`border-2 border-black bg-[#f8f9fa] p-3 text-black ${
              fontStyle === "sans" ? "font-sans" : "font-serif"
            }`}
          >
            <div className="mb-2.5 flex items-start justify-between gap-2 border-2 border-black bg-white p-2">
              <div>
                <div className="font-mono text-xs font-extrabold uppercase">
                  {subView === "docs"
                    ? "Offline Kindle Doc Hub (Part A & B)"
                    : subView === "checklist"
                      ? "Pre-Departure Checklist & <50% RO Water"
                      : subView === "route"
                        ? "SOLENT -> ISLE OF WIGHT (COWES)"
                        : "Meal Plan · 65L Freezer + 0W Coolbox"}
                </div>
                <div className="mt-1 font-mono text-[9.5px] font-bold text-zinc-700">
                  {subView === "route"
                    ? "WIFI_NO_NET_PROBE (USB root) · ~ds AWAKE · STATIC SNAPSHOT · SNAP 14:32 UTC"
                    : "WIFI_NO_NET_PROBE (USB root) · ~ds AWAKE · STATIC SNAPSHOT"}
                </div>
              </div>
              {subView === "route" && (
                <span className="shrink-0 bg-black px-2 py-1 font-mono text-[9.5px] font-extrabold text-white">
                  BAT 94% · USB RO
                </span>
              )}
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
                      <span>{sec.title}</span>
                      <span className="bg-black px-1.5 py-0.5 text-[9px] text-white">{sec.badge}</span>
                    </div>
                    <div className="p-2 text-xs leading-snug">
                      <div>{sec.summary}</div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 font-mono text-[10px]">
                        {sec.files.map((fileName) => {
                          const isSelected = mdViewerOpen && selectedFile === fileName;
                          return (
                            <li key={fileName}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedFile(fileName);
                                  setMdViewerOpen(true);
                                }}
                                className={`text-left font-bold ${
                                  isSelected
                                    ? "bg-black text-white px-1"
                                    : "underline text-black"
                                }`}
                              >
                                {fileName}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="mt-2 border-l-2 border-black bg-zinc-100 px-2 py-1 font-mono text-[9.5px]">
                        {sec.guardrail}
                      </div>
                    </div>
                  </div>
                ))}

                {mdViewerOpen && (
                  <div className="border-2 border-black bg-zinc-100 p-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-extrabold">
                      <span className="truncate">MD: {selectedFile}</span>
                      <button
                        type="button"
                        onClick={() => setMdViewerOpen(false)}
                        className="border border-black bg-white px-1.5 py-0.5 text-[9px]"
                      >
                        Close
                      </button>
                    </div>
                    <pre className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap border border-black bg-white p-2 font-mono text-[9.5px] leading-snug text-black">
                      {KINDLE_MD_SAMPLES[selectedFile] ||
                        `# ${selectedFile}\nStaged in /documents/ for offline Kindle reference.`}
                    </pre>
                  </div>
                )}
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
                <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] font-bold">
                  <div className="flex gap-1.5">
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
                  <span className="border border-black bg-white px-2 py-1 text-[9px] font-bold">
                    DATUM: WGS84 · DEPTHS: METRES (LAT)
                  </span>
                </div>

                <svg
                  viewBox="0 0 460 255"
                  className="h-64 w-full border-2 border-black bg-white"
                >
                  <defs>
                    <pattern
                      id="kindle-land-dots"
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect width="6" height="6" fill="#d4d4d8" />
                      <circle cx="1.5" cy="1.5" r="0.85" fill="#27272a" />
                      <circle cx="4.5" cy="4.5" r="0.85" fill="#27272a" />
                    </pattern>
                    <pattern
                      id="kindle-shoal-stripes"
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(35)"
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="6"
                        stroke="#18181b"
                        strokeWidth="1.2"
                      />
                    </pattern>
                  </defs>

                  <rect width="460" height="255" fill="#f4f4f5" />

                  <line
                    x1="115"
                    y1="0"
                    x2="115"
                    y2="255"
                    stroke="#a1a1aa"
                    strokeWidth="0.8"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="230"
                    y1="0"
                    x2="230"
                    y2="255"
                    stroke="#a1a1aa"
                    strokeWidth="0.8"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="345"
                    y1="0"
                    x2="345"
                    y2="255"
                    stroke="#a1a1aa"
                    strokeWidth="0.8"
                    strokeDasharray="3 3"
                  />

                  <path
                    d="M 0,34 L 85,40 L 175,28 L 285,36 L 375,26 L 460,34 L 460,0 L 0,0 Z"
                    fill="url(#kindle-land-dots)"
                    stroke="#000000"
                    strokeWidth="1.6"
                  />
                  <text
                    x="14"
                    y="17"
                    fontFamily="monospace"
                    fontSize="9"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    NORTH SHORE (HAMPSHIRE / SOLENT)
                  </text>

                  <path
                    d="M 0,52 Q 150,44 300,50 T 460,46"
                    fill="none"
                    stroke="#27272a"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="282"
                    y="46"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fill="#18181b"
                  >
                    5m contour
                  </text>

                  <text x="4" y="57" fontFamily="monospace" fontSize="7.5" fill="#18181b">
                    50°48.0&apos;N
                  </text>
                  <text x="4" y="124" fontFamily="monospace" fontSize="7.5" fill="#18181b">
                    50°47.0&apos;N
                  </text>
                  <text x="4" y="196" fontFamily="monospace" fontSize="7.5" fill="#18181b">
                    50°46.0&apos;N
                  </text>

                  <ellipse
                    cx="154"
                    cy="80"
                    rx="44"
                    ry="17"
                    fill="url(#kindle-shoal-stripes)"
                    stroke="#000000"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx="154"
                    cy="80"
                    rx="30"
                    ry="10"
                    fill="none"
                    stroke="#000000"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                  />
                  <text
                    x="154"
                    y="82"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    BRAMBLE BANK (0.6m)
                  </text>

                  <line x1="102" y1="70" x2="102" y2="91" stroke="#000000" strokeWidth="1.3" />
                  <polygon points="102,70 111,73 102,77" fill="#000000" />
                  <circle cx="102" cy="92" r="3.5" fill="#000000" />
                  <text
                    x="102"
                    y="104"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    W.Bramble
                  </text>

                  <path
                    d="M 0,144 Q 165,136 315,144 T 460,140"
                    fill="none"
                    stroke="#27272a"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                  />
                  <text x="366" y="142" fontFamily="monospace" fontSize="7.5" fill="#18181b">
                    10m channel
                  </text>

                  <text x="74" y="128" fontFamily="monospace" fontSize="8" fill="#18181b">
                    14.2
                  </text>
                  <text x="192" y="106" fontFamily="monospace" fontSize="8" fill="#18181b">
                    11.8
                  </text>
                  <text x="276" y="102" fontFamily="monospace" fontSize="8" fill="#18181b">
                    18.4
                  </text>
                  <text x="342" y="112" fontFamily="monospace" fontSize="8" fill="#18181b">
                    15.1
                  </text>
                  <text x="320" y="166" fontFamily="monospace" fontSize="8" fill="#18181b">
                    6.4
                  </text>

                  <line
                    x1="344"
                    y1="84"
                    x2="394"
                    y2="96"
                    stroke="#000000"
                    strokeWidth="1.6"
                  />
                  <polygon points="344,84 353,82 351,89" fill="#000000" />
                  <text
                    x="366"
                    y="76"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    EBB 1.4 kn (258°)
                  </text>

                  <g transform="translate(418, 78)">
                    <circle cx="0" cy="0" r="14" fill="#ffffff" stroke="#000000" strokeWidth="1.3" />
                    <line x1="0" y1="10" x2="0" y2="-10" stroke="#000000" strokeWidth="1.5" />
                    <polygon points="0,-12 -3.5,-5 3.5,-5" fill="#000000" />
                    <text
                      x="0"
                      y="-15"
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="8"
                      fontWeight="bold"
                      fill="#000000"
                    >
                      N
                    </text>
                  </g>

                  <polygon
                    points="96,176 282,156 276,166 96,186"
                    fill="url(#kindle-shoal-stripes)"
                    stroke="#000000"
                    strokeWidth="1.2"
                  />
                  <text
                    x="188"
                    y="175"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    EGYPT PT
                  </text>

                  <path
                    d="M 0,198 L 95,186 L 284,168 L 296,210 L 318,210 L 326,176 L 460,188 L 460,255 L 0,255 Z"
                    fill="url(#kindle-land-dots)"
                    stroke="#000000"
                    strokeWidth="1.6"
                  />
                  <text
                    x="14"
                    y="243"
                    fontFamily="monospace"
                    fontSize="9"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    ISLE OF WIGHT (N SHORE)
                  </text>
                  <text
                    x="390"
                    y="204"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="8.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    COWES / R. MEDINA
                  </text>

                  <polyline
                    fill="none"
                    stroke="#000000"
                    strokeWidth="2.6"
                    strokeDasharray="6 3"
                    points={
                      zoom === 10
                        ? "54,96 104,124 236,118 326,136 306,196"
                        : "74,104 118,128 240,122 322,138 306,194"
                    }
                  />

                  <circle
                    cx={zoom === 10 ? 54 : 74}
                    cy={zoom === 10 ? 96 : 104}
                    r="5"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="2"
                  />
                  <text
                    x={zoom === 10 ? 54 : 74}
                    y={zoom === 10 ? 85 : 93}
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    DEP SOLENT
                  </text>

                  <rect
                    x={zoom === 10 ? 99 : 113}
                    y={zoom === 10 ? 119 : 123}
                    width="10"
                    height="10"
                    fill="#000000"
                  />
                  <text
                    x={zoom === 10 ? 104 : 118}
                    y={zoom === 10 ? 140 : 144}
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    WP01 BRAMBLE
                  </text>

                  <rect
                    x="130"
                    y="104"
                    width="82"
                    height="12"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="0.9"
                  />
                  <text
                    x="171"
                    y="113"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    086° · 3.8 NM
                  </text>

                  <rect
                    x={zoom === 10 ? 231 : 235}
                    y={zoom === 10 ? 113 : 117}
                    width="10"
                    height="10"
                    fill="#000000"
                  />
                  <rect
                    x="224"
                    y="87"
                    width="74"
                    height="12"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="0.9"
                  />
                  <text
                    x="261"
                    y="96"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    WP02 EGYPT PT
                  </text>

                  <rect
                    x="248"
                    y="147"
                    width="82"
                    height="12"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="0.9"
                  />
                  <text
                    x="289"
                    y="156"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    108° · 2.1 NM
                  </text>

                  <circle
                    cx={zoom === 10 ? 326 : 322}
                    cy={zoom === 10 ? 136 : 138}
                    r="4.5"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="2"
                  />
                  <text
                    x={zoom === 10 ? 334 : 330}
                    y={zoom === 10 ? 131 : 133}
                    fontFamily="monospace"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    WP03-FAIRWAY
                  </text>

                  <polygon points="306,190 300,201 312,201" fill="#000000" />
                  <rect
                    x="212"
                    y="192"
                    width="78"
                    height="12"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="0.9"
                  />
                  <text
                    x="251"
                    y="201"
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontSize="7.5"
                    fontWeight="bold"
                    fill="#000000"
                  >
                    ARR COWES
                  </text>

                  <g transform="translate(358, 217)">
                    <rect
                      x="0"
                      y="0"
                      width="92"
                      height="24"
                      fill="#ffffff"
                      stroke="#000000"
                      strokeWidth="1.2"
                    />
                    <rect x="8" y="6" width="38" height="4" fill="#000000" />
                    <rect
                      x="46"
                      y="6"
                      width="38"
                      height="4"
                      fill="#ffffff"
                      stroke="#000000"
                      strokeWidth="0.8"
                    />
                    <text x="8" y="19" fontFamily="monospace" fontSize="7" fontWeight="bold" fill="#000000">
                      0
                    </text>
                    <text
                      x="46"
                      y="19"
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="7"
                      fontWeight="bold"
                      fill="#000000"
                    >
                      {zoom === 10 ? "0.4" : "1.6"}
                    </text>
                    <text
                      x="84"
                      y="19"
                      textAnchor="end"
                      fontFamily="monospace"
                      fontSize="7"
                      fontWeight="bold"
                      fill="#000000"
                    >
                      {zoom === 10 ? "0.8 NM" : "3.2 NM"}
                    </text>
                  </g>
                </svg>

                <div className="space-y-1 border-2 border-black bg-zinc-100 p-2 font-mono text-[10px]">
                  <div className="font-bold text-black">
                    DEP Solent -&gt; WP01 Bramble -&gt; WP02 Egypt Pt -&gt; WP03 Fairway -&gt; ARR Cowes (~10.0 NM @ 5.5 kn)
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 border-t border-zinc-400 pt-1 text-[9px] text-zinc-800">
                    <span>ETA: ~1h 49m (16:21 UTC)</span>
                    <span>MIN UKC: +4.2m (DRAFT 2.0m + 0.8m SAF)</span>
                    <span>TIDAL GATE: HW PORTSMOUTH -01:15</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-black pt-1.5 font-mono text-[9px] text-zinc-700">
                  <span>Loc 142 of 618 · Packet: solent_cowes_v4.img</span>
                  <span>300 PPI · 1-BIT / 4-GREY SAFE</span>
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
