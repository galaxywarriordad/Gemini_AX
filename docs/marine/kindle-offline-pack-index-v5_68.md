# Piccolo-AX Kindle Offline Pack Index (v5.68)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Device:** Kindle Paperwhite 3 (`6"`, `1448×1072`, `300 PPI`) — Offline Build, Commissioning & Watchkeeping Reference  
**Display Topology:** *"A clear view. A quieter passage."* — Two `1920×1280` (`15:10`) cabin monitors. One `792×272` 1-bit exterior repeater. One optional Kindle display.  
**Safety & E-Ink Guardrails:** Backup Aid · Listen-Only · `NO_AUTOPILOT_WRITE` · `StandbyAtBoot` · Empty `WIFI_NO_NET_PROBE` (no extension) on Kindle USB root · Search `~ds` on Kindle home screen to prevent screensaver sleep · Static/snapshot-first browser (no live chart panning; no native Navionics/iNavX/Aqua Map on Kindle).

---

## Part A: Infrastructure & Node Build (16 Files — Load on Day One)

### 1. Master Architecture & Marine-Lite Baseline (3 Files)
1. `Piccolo_AX_Marine_Canonical_Master_Spec_v5_68 (8).md` — Canonical v5.68 spec covering 26–40 ft yachts (8+ yr hulls), power/solar/GPU rules, electrical/fuse schedule, cold chain, 12V RO / Chubby hydraulics, provisioning, windvane/steering, and UK costs.
2. `MANUAL_Piccolo-AX_Marine-Lite.md` — Marine-Lite manual covering bounded watchkeeping vs. display/compute roles, `12.8V -> 5.0V` buck rails, and on-demand connectivity.
3. `README (6).md` — `Marine_AX` (`v5.68` child layer of `Gemini_AX`) overview across watchkeeping, cabin displays, indoor-only rules, power/solar, cooling, and watermaker.

### 2. Windvane, Watermaker Hydraulics & Cold Chain Build (6 Files)
4. `navigation-cold-water-steering-reference-v5_68.md` — `0W` 316L Hebridean windvane (Qty 2 spares) vs. Pypilot (`StandbyAtBoot`), `65L` freezer + `0W` coolbox, and `Chubby 1 -> 12V RO -> Chubby 2` hydraulics.
5. `Piccolo_AX_Marine_Watermaker_Purifier_Spec_v1_4 (17).md` — Direct `12V` RO (`Pumptec 107SS` + `SEAFLO 51` + `SW30-2521`), `2 × Chubby Apollo 30L` (`60L`) vs. `1 × 30L`, taste filter, and `3.0 L/person/day` (`3.5 L` tropical) + `25–30%` buffer (`<50%` RO kick-in).
6. `manual-foot-pump-chubby1-v5_62.md` — `0W` manual foot-pump seawater fill to Chubby 1 (`>300–450 mm` anti-syphon loop, check valve, overflow/vent bottle).
7. `chubby1-warm-feed-chubby2-fresh-v5_60.md` — Two-Chubby thermal-prewarmed desalination (`Chubby 1 -> RO -> Chubby 2`).
8. `freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md` — `65L` portable freezer (`-18.0°C`, `Eco 45W`, `>=10–15 cm` vent clearance, `freezer_inhibit_during_ro`) + `0W` coolbox + `250W–300W` UK solar.
9. `Bungee_Cord_fishing.md` — `0W` supplementary bungee-cord handline fishing rigging and safety guardrails.

### 3. Radxa Cubie A5E, Intel Node, Monitors & Zero Reference Assembly (7 Files)
10. `cubie_a5e_watchkeeping.md` — Radxa Cubie A5E (`A5E 2GB-A527`, `Piccolo-2go` Marine `<140 MB` SquashFS zstd, `1024 MB` LZ4 ZRAM, `/dev/watchdog`, `256 GB` SK hynix BC711 NVMe, IP65/IP67 box, `100–150 mm` drip loops, empty microSD, `3.3V` GPIO, `eth0`/`eth1`, offshore `Wi-Fi 6` `rfkill`).
11. `Piccolo2go_Marine_Supporting_Files (13).md` — `Piccolo-2go` Marine buildroot defconfig, `S01piccolo-cubie-isolate`, and `ax-marine-wake-prep.cpp`.
12. `piccolo2go-and-cpp20-schemas.md` — `Piccolo-2go` Marine buildroot and C++20 schema reference summary.
13. `cpp20-marine-schema-v5_68.md` — `include/capsule_marine_final_spec.hpp` (`512`-byte `MarineModeConfig`) and marine GPU profiles (`RTX 3050 6GB` `70W` default; `GTX 980 Ti` and `GTX 1660-series` supported).
14. `power-and-watchkeeping-reference-v5_68.md` — Hardware, `70W` `RTX 3050 6GB` default marine GPU policy, indoor-only rule for `15.6"` monitors and IP20 boards, wiring/fuses, `250W–300W` solar + `SmartSolar MPPT 100/30`, and `Fogstar Drift 12V 280Ah`.
15. `rtx3050-70w-and-v5_66-spec.md` — `70W` `RTX 3050 6GB` marine GPU profile policy and preserved GPU compatibility.
16. `Capsule_Gemini_AX_Marine_GNSS_Spec_v3_9 (1).md` — `TOPGNSS GN-803G` primary GNSS puck vs. `VK-172` testing-only dongle, persistent udev aliases, and Mode 4 bus/steering/storage rules.

---

## Part B: Commissioning & Watchkeeping (10 Files — Sea Trials & Ongoing Reference)

### 4. Commissioning & Doc Index (2 Files)
17. `pre-sail-commissioning-checklist-v5_68.md` — Dockside and sea-trial sign-off checks across indoor-only mounting, IP65/IP67 Cubie box, busbar fusing, `>0°C` LiFePO4 charge guard, RO/freezer interlocks, GNSS/AIS/MSI/WGS84, windvane vs. Pypilot, and alert audio.
18. `README (9).md` — `Piccolo-AX` Marine Documentation Index (`v5.68`) cross-reference map.

### 5. Watchkeeping, Wake, Radio/MSI, Steering & Mode Guardrails (8 Files)
19. `cubie-audio-gate-and-crew-alerts-v5_64.md` — Strict headless off-dock rule and Docked-only audio offload gate with crew alert preemption.
20. `Piccolo_AX_Marine_Docked_Sleep_Cubie_WoL_v1_3 (1).md` — Docked S3 sleep (`~2.5W`) and Radxa Cubie A5E `102B` Wake-on-LAN over `eth0`.
21. `Piccolo_AX_Marine_Broadcast_Wake_Spec (14).md` — Schedule-aligned broadcast wake (`next_broadcast_epoch - 90 s`) and RTC fallback (`CoastalUk` vs. `Offshore >25 nm`).
22. `Piccolo_AX_Marine_Node_Adaptive_GPU_Design_v4_3 (1).md` — Adaptive chartplotting GPU states (`P0` interactive vs. `P05`/`P8` watchkeeping) and steering/storage guardrails.
23. `Capsule_Gemini_AX_Marine_Mode4_Detailed_Design_v4_2 (1).md` — Mode 4 (`ax.mode=marine`) detailed design, default-off outbound flags until `SteeringState::Armed`, and per-feed staleness tracking.
24. `Capsule_Gemini_AX_Marine_MSI_Spec_v3_8 (1).md` — Marine Safety Information (`MSI`), forecasts, navigational warnings, and distress/urgency/safety traffic.
25. `Capsule_Gemini_AX_Marine_OpenPlotter_Audit_v3_6 (1).md` — OpenPlotter v4 audit (stub chapters, avoiding discontinued CAN sticks, blocking unencrypted MQTT port `1883`, Pypilot switch pitfalls).
26. `Capsule_Gemini_AX_Unified_4Mode_Design_v2_2_PeripheralProfiles (12).md` / `gemini-ax-core-reference-v5_68 (10).md` / `4-mode-topology-and-memory (11).md` / `Capsule_Gemini_AX_State_IO_And_Apps_Guide_v3_4_OpenOptions (1).md` — 4-mode topology, Tier 0–3 memory/vault rules, and pre-session/telemetry states.
