# Marine_AX (`v5.68` Child Layer of `Gemini_AX`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Version:** `v5.68`

* **Canonical Master Specification:** `docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md`
* **Pre-Sail Commissioning Checklist:** `docs/marine/pre-sail-commissioning-checklist-v5_68.md`
* **Focused Reference Summaries:** `docs/architecture/`, `docs/hardware/`, `docs/marine/`, and `docs/software/`
* **Watchkeeping Rules:** `watchkeeping/cubie_a5e_watchkeeping.md`
* **C++20 Header:** `include/capsule_marine_final_spec.hpp` (`512`-byte `MarineModeConfig`)

## Architecture Overview

This repository consolidates the deterministic marine command, watchkeeping, power, watermaker, cold-chain, steering, and safety architecture for **26–40 ft cruising yachts** (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`, including `+8` year old hulls):

* **Always-On Watchkeeping Node (`Radxa Cubie A5E`, `A5E 2GB-A527`):** Runs headless `Piccolo-2go` Marine (`< 140 MB` read-only `SquashFS zstd` + `1024 MB` `LZ4 ZRAM` + `/dev/watchdog`) inside a **Custom `IP65/IP67` Marine Container** (`~£12–£22` total; bottom glands + `100–150 mm` drip loops; avoiding open-port `Radxa Metal Case 7264`), with a screwed-down **`256 GB` `SK hynix BC711` `M.2 2230` `NVMe` SSD** (`/mnt/charts/active` `ro` underway + `/mnt/charts/archive` + rescue slot + periodic batched `/mnt/telemetry-log`), `microSD` slot kept empty (`microSD > NVMe > eMMC` boot priority), `Wi-Fi 6` `rfkill`-blocked offshore, `eth0` (`10.42.0.2 <-> 10.42.0.1`) for `102B` WoL + `40B` `WakeSync` + `AX_READY` handshake, `eth1` segregated on its own local subnet, and `40-pin` GPIO strictly at `3.3V` logic (`3.63V` max).
* **Main Workstation (`ASRock Z370 Killer SLI` + `Intel Core i5-9600K` `6C/6T` + `32 GB` DDR4-3600):** Defaults to the **70W `RTX 3050 6GB`** (`GpuProfile::Rtx3050_6Gb_70W_Rec`, Ampere `SM 8.6`, `6 GB` GDDR6, slot-powered on standard `70W` models) for best marine power and heat efficiency, while preserving full build/runtime support across the `[AX]` stack for **GTX 980 Ti** (primary build/bench workstation) and **GTX 1660-series** (`GTX 1660 Ti` / `GTX 1660 Super` / `GTX 1660`). Uses `2:3:1` core isolation (`Core 0` `0x01` `SCHED_FIFO` prio `80` + `/run/lock/ax-dac.lock` via `JCALLY JM6 Pro` -> `3.5 mm` AUX to cabin speakers; `Core 1` `0x02` `UHD 630` KMS/DRM + `QSV` video; `Cores 2–4` `0x1C` `Signal K`, NMEA/AIS/MSI/GNSS/IMU, `Pypilot`, docked provisioning/meal planner, and freezer RO hold logic; `Core 5` `0x20` VBUS-isolated touch HID, persistent `udev` aliases, and `AX_STM` WAL flushed with `sync` pre-`S3`), with off-grid mapplotting capped to `P05` and `P0` consolidation blocked unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.
* **Indoor-Only Mounting Rule:** `15.6"` touch displays (`HTNZIR HD156`) and conformal-coated `IP20` PCBs are designed for **in-cabin use only** and are **not designed for outside**.
* **Power & `250W–300W` Solar (`Fogstar Drift 12V 280Ah`, `3,584 Wh` nominal / `~2,867 Wh` usable @ 80% DoD):** Pairs a **`250W–300W`** solar array with a **Victron Energy SmartSolar MPPT 100/30 (`30A`, `100V` PV max, `12/24V`, built-in Bluetooth)** mounted indoors in a dry, ventilated cabin locker, plus `RCNUN 9–40V -> 24V 20A` + dual `VIN1`/`VIN2` `PICO-BOX X7-ATX-500` + dedicated `12.8V -> 5.0V 5A` buck rails.
* **Cooling (`65 L` Portable Freezer + Unpowered `0 W` Coolbox):** Uses a **65 L portable freezer** (`-18.0 °C` target, `1` opening/day, pre-cooled on `240V` AC ashore for `12–24h` before boat transfer, wrapped with non-vented thermal insulation, `>= 10–15 cm` vent clearance, `Eco 45W` mode once pulled down, and compressor inhibit during active `12V` RO runs) paired with an **unpowered (`0 W`) coolbox** (packed onshore with pre-chilled Day 1 goods/cold packs, then used from Day 2 onward to defrost frozen items transferred earlier in the evening for midday readiness the next day).
* **Watermaker (`Chubby 1` Warm Feed -> `12V` RO -> `Chubby 2` Fresh Batch):** `0W` manual foot pump (through dedicated seacock, strainer, anti-syphon loop, and check valve) fills `Chubby 1` (`30 L`) to warm toward cabin ambient; when `Chubby 1` is warm-ready **or** `Chubby 2` (`30 L` fresh batch vessel) is `<= 50%` remaining (`<= 15 L` left), the dedicated `10 mm² (8 AWG)` `35A–40A` `12.8V` RO circuit (`~225–265W` / `~17.6–20.7A` @ `12.8V`, `21"` `SW30-2521`) purifies into `Chubby 2` (`0.3–1.0 bar` floating dip tube + post-tank `10"` carbon taste filter), yielding **`~560–800 Wh/day`** (**`~675 Wh/day` typical**, `~3.6–5.1 days` standalone / `~4.25 days` typical) quiet offshore consumption with `2-crew` `15 L` / `2.5-day` warm-feed amortization.
* **Steering & Audio/Alerts:** `0W` DIY laser-cut `316L` Hebridean Wind Vane (`Qty 2` wear/break spares ordered up front) out at sea + `Pypilot` (`StandbyAtBoot`, mutually exclusive with `windvane_active != 0`) for motoring/maneuvering/stowed windvane; `Cubie A5E` stays strictly headless when `Anchored` or `Underway` (optional audio offload gated strictly to `Docked` with immediate mute/yield on alerts/RO/departure) with crew alert audio notifications.

## Repository Layout

* `README.md` — Repository overview and architecture summary.
* `docs/README.md` — Documentation index and version notes.
* `docs/architecture/4-mode-topology-and-memory.md` — 4-mode topology, memory hierarchy, hardware profiles, and state-by-state workflows.
* `docs/hardware/power-and-watchkeeping-node.md` — Active BOM/wiring table (`Victron SmartSolar MPPT 100/30`), `70W` `RTX 3050 6GB` default marine GPU with `GTX 980 Ti` and `GTX 1660-series` compatibility, `A5E V1.2` schematic validation, indoor-only display/IP20 rules, and `26–40 ft` yacht plans.
* `docs/hardware/power-budget-v5_67.md` — Reassessed battery & endurance breakdown (`65 L` freezer + `0 W` coolbox + amortized `Chubby 1 -> RO -> Chubby 2` cycle + `250W–300W` solar via `Victron SmartSolar MPPT 100/30`).
* `docs/hardware/rtx3050-70w-and-v5_66-spec.md` — GPU profile policy & transition note (`70W` `RTX 3050 6GB` default marine GPU with `GTX 980 Ti` and `GTX 1660-series` support).
* `docs/marine/navigation-radio-steering-watermaker.md` — `Mode 4` radio/MSI/GNSS/AIS/IMU/OpenPlotter audit, windvane (`Qty 2` spares) & `Pypilot`, watermaker, and docked provisioning/meal planning.
* `docs/marine/freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md` — `65 L` portable freezer + unpowered (`0 W`) Day 1 / Day 2+ defrost coolbox workflow and `250W–300W` solar comparison with `Victron SmartSolar MPPT 100/30`.
* `docs/marine/chubby1-warm-feed-chubby2-fresh-v5_60.md` — `Chubby 1` warm seawater staging -> `Chubby 2` purified water cycle.
* `docs/marine/manual-foot-pump-chubby1-v5_62.md` — `0W` manual foot-pump spill-safe fill workflow.
* `docs/marine/cubie-audio-gate-and-crew-alerts-v5_64.md` — Strict headless `Cubie` watchkeeping off-dock, `Docked
