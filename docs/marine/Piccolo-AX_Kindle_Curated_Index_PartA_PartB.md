# Piccolo-AX Kindle Curated Markdown Index (Part A & Part B)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Device:** Kindle Paperwhite 3 (`6"`, `1448×1072`, `300 PPI`) — Offline Build, Commissioning & Watchkeeping Reference  
**Guardrails:** Backup Aid · Listen-Only · `NO_AUTOPILOT_WRITE` · `StandbyAtBoot` · `WIFI_NO_NET_PROBE` on USB root · `~ds` screensaver awake

---

## Part A: Infrastructure & Node Build (Load on Day One)

Use these deduplicated primary files early while building vessel hardware, plumbing, enclosures, compute nodes, displays, and reference interfaces:

* **Master Architecture & Marine-Lite Baseline**  
  * `Piccolo_AX_Marine_Canonical_Master_Spec_v5_68 (8).md` — Canonical `v5.68` specification covering system architecture, hardware/solar/GPU rules, electrical/fuse schedule, cold chain, `12V` RO / Chubby hydraulics, provisioning, windvane/steering, and UK costs.  
  * `MANUAL_Piccolo-AX_Marine-Lite.md` — `Piccolo-AX Marine-Lite` manual for `26–40 ft` cruising yachts (`8+` year old hulls), covering bounded roles across watchkeeping, cabin displays (`1920×1280` `15:10`), `792×272` repeater, `Zero` reference consumer, `12.8V -> 5.0V` buck rails, and on-demand connectivity.  
  * `README (6).md` — `Marine_AX (v5.68 Child Layer of Gemini_AX)` architecture summary across watchkeeping, workstation, indoor-only rules, power/solar, cooling, and watermaker.  
* **Windvane, Watermaker Hydraulics & Cold Chain Build**  
  * `navigation-cold-water-steering-reference-v5_68.md` — Reference for `0 W` `316L` Hebridean windvane (`Qty 2` spares) vs. `Pypilot` (`StandbyAtBoot`), `65 L` freezer \+ `0 W` coolbox, and `Chubby 1 -> 12V RO -> Chubby 2` hydraulics and provisioning.  
  * `Piccolo_AX_Marine_Watermaker_Purifier_Spec_v1_4 (17).md` — Direct `12V` RO watermaker (`Pumptec 107SS` \+ `SEAFLO 51` \+ `SW30-2521`), `2 × Chubby Apollo 30L` (`60 L`) vs. `1 × Chubby Apollo 30L`, post-tank taste filter, and `3.0 L/person/day` (`3.5 L` tropical) \+ `25–30%` buffer math.  
  * `manual-foot-pump-chubby1-v5_62.md` — `0 W` manual foot-pump seawater fill to `Chubby 1` (`> 300–450 mm` anti-syphon loop, check valve, overflow/vent control).  
  * `chubby1-warm-feed-chubby2-fresh-v5_60.md` — Two-Chubby thermal-prewarmed desalination (`Chubby 1 -> RO -> Chubby 2`).  
  * `freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md` — `65 L` portable freezer (`-18.0 °C`, `Eco 45W`, `>= 10–15 cm` vent clearance, `freezer_inhibit_during_ro`) paired with `0 W` unpowered coolbox and `250W–300W` UK solar sizing.  
  * `Bungee_Cord_fishing.md` — `0 W` supplementary bungee-cord fishing handline rigging and safety notes.  
* **Radxa Cubie A5E, Intel Node, Monitors & Zero Reference Assembly**  
  * `cubie_a5e_watchkeeping.md` — `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` SquashFS zstd, `1024 MB` LZ4 ZRAM, `/dev/watchdog`, `256 GB` `SK hynix BC711` NVMe, `IP65/IP67` enclosure, `100–150 mm` drip loops, empty `microSD`, `3.3V` GPIO, `eth0`/`eth1`, offshore `Wi-Fi 6` `rfkill`).  
  * `Piccolo2go_Marine_Supporting_Files (13).md` — `Piccolo-2go Marine` buildroot defconfig, `S01piccolo-cubie-isolate`, and `ax-marine-wake-prep.cpp`.  
  * `piccolo2go-and-cpp20-schemas.md` — `Piccolo-2go Marine` buildroot and `C++20` reference summary.  
  * `cpp20-marine-schema-v5_68.md` — `include/capsule_marine_final_spec.hpp` (`512`\-byte `MarineModeConfig`) and GPU profile definitions.  
  * `power-and-watchkeeping-reference-v5_68.md` — Hardware, `70W` `RTX 3050 6GB` default marine GPU policy (with `GTX 980 Ti` and `GTX 1660-series` supported), indoor-only rule for `15.6"` monitors and `IP20` boards, electrical wiring/fuses, `250W–300W` solar \+ `Victron SmartSolar MPPT 100/30`, and `Fogstar Drift 12V 280Ah` endurance.  
  * `rtx3050-70w-and-v5_66-spec.md` — `70W` `RTX 3050 6GB` marine GPU profile policy and preserved stack GPU compatibility.  
  * `Capsule_Gemini_AX_Marine_GNSS_Spec_v3_9 (1).md` — Marine GNSS hardware (`TOPGNSS GN-803G` primary vs. `VK-172` testing-only) and `Mode 4` bus/steering/storage rules.  
  * `Capsule_Gemini_AX_Unified_4Mode_Design_v2_2_PeripheralProfiles (12).md` — `BASIC` / `BASIC_PLUS_ZIGBEE` / `BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR` hardware profiles and `Tier 0–3` storage rules.

---

## Part B: Commissioning & Watchkeeping (Sea Trials & Ongoing Reference)

Use these files during dockside bring-up, sea trials, and active watchkeeping:

* **Commissioning & Doc Index**  
  * `pre-sail-commissioning-checklist-v5_68.md` — Step-by-step pre-departure and sea-trial sign-off checks across enclosures, fusing, cold-charge protection (`> 0 °C`), RO/freezer interlocks, GNSS/AIS/MSI/WGS84, windvane vs. `Pypilot`, and alert audio.  
  * `README (9).md` — `Piccolo-AX Marine Documentation Index (v5.68)` quick cross-reference map.  
* **Watchkeeping, Wake, Radio/MSI, Steering & Mode Guardrails**  
  * `cubie-audio-gate-and-crew-alerts-v5_64.md` — Strict headless off-dock rule and `Docked`\-only audio offload gate with crew alert preemption.  
  * `Piccolo_AX_Marine_Docked_Sleep_Cubie_WoL_v1_3 (1).md` — Docked `S3` sleep and `Radxa Cubie A5E` `102B` Wake-on-LAN workflow.  
  * `Piccolo_AX_Marine_Broadcast_Wake_Spec (14).md` — Schedule-aligned broadcast wake (`next_broadcast_epoch - 90 s`) and RTC fallback (`CoastalUk` vs. `Offshore` `> 25 nm`).  
  * `Piccolo_AX_Marine_Node_Adaptive_GPU_Design_v4_3 (1).md` — Adaptive chartplotting GPU states (`P0` interactive vs. `P8` automated watchkeeping) and steering/storage guardrails.  
  * `Capsule_Gemini_AX_Marine_Mode4_Detailed_Design_v4_2 (1).md` — `Mode 4` (`ax.mode=marine`) detailed design, default-off outbound flags until `SteeringState::Armed`, and per-feed staleness tracking.  
  * `Capsule_Gemini_AX_Marine_MSI_Spec_v3_8 (1).md` — Marine MSI, forecasts, navigational warnings, distress/urgency/safety traffic, and bearer channels.  
  * `Capsule_Gemini_AX_Marine_OpenPlotter_Audit_v3_6 (1).md` — OpenPlotter v4 documentation audit (stub chapters, avoiding discontinued CAN sticks, blocking unencrypted remote MQTT `port 1883`, and `Pypilot` switch pitfalls).  
  * `gemini-ax-core-reference-v5_68 (10).md`, `4-mode-topology-and-memory (11).md`, and `Capsule_Gemini_AX_State_IO_And_Apps_Guide_v3_4_OpenOptions (1).md` — Core `Gemini_AX` / Capsule 4-mode topology, `Tier 0–3` memory/vault rules, and pre-session/telemetry states.

---

## Pre-Departure / Build Sync Workflow for Kindle

1. Stage the deduplicated `.md` files from **Part A** and **Part B** in a local folder before build/departure.  
2. Copy them over USB into your Kindle's `documents/` folder (`USBSTOR\DiskKindle___Internal_Storage0100`).  
3. Place an empty file named `WIFI_NO_NET_PROBE` (with no file extension) in the Kindle's USB root when using a no-internet boat Wi-Fi network, and search `~ds` on the Kindle home screen when you need to prevent screensaver sleep.