# Piccolo-AX Marine-Lite & Marine Ecosystem

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Fleet:** 26–40 ft cruising yachts (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`, including hulls `8+` years old)  
**Design Posture:** Deterministic, one-way-first forwarding and low-power watchkeeping where each key compute/display node has a clearly bounded role, step-up and buck power efficiency are 100% built into the design, Starlink Standard (Gen 3 / V4) on a marine-grade Mobility Mount is **strictly on-demand only** (never always-on; energized only when `Marine AI` or the operator requests internet connectivity), and every detail across the Google Drive archive and our ongoing revisions is preserved in full without dropping earlier specifications.

---

## Introduction

This manual defines the **Piccolo-AX Marine-Lite** and broader **`[AX]` Marine Ecosystem** architecture (`galaxywarriordad` / The Silicon Preservation Society), engineered specifically for **26–40 ft cruising yachts** (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`), including hulls that are **eight years or older** (`8+` years).

Rather than relying on expensive proprietary marine multifunction display (MFD) ecosystems, recurring chart or cloud subscriptions, or power-hungry always-on compute, this design is built around deterministic engineering, hardware preservation, and strict physical/electrical separation:

* **Bounded Compute & Watchkeeping Roles:**  
  * **Marine / Appliance Compute (`Intel Core i5-7500` Primary; `i5-8600K` & `i5-9600K` Alternatives on `ASRock H370M-ITX/ac`):** Uses an `LGA1151` `Intel Core i5-7500` primary CPU (with `i5-8600K` and `i5-9600K` supported as alternatives) on an `ASRock H370M-ITX/ac` Mini-ITX board (`170 × 170 mm`, `LGA1151`, `DDR4-2666`, dual Intel GbE `I219V` `eth0` with WoL \+ `I211AT` `eth1`, dual xHCI USB via H370 PCH \+ `ASMedia ASM3142`, `2A/24W` water-pump PWM header, `45W` PL1 / `65W` PL2 EFI power caps, low-profile cooler `<= 47 mm` such as `Thermalright AXP90-X47` or `Noctua NH-L9i`, `1 TB` PCIe 3.0 x4 NVMe in Ultra M.2 for OS \+ `AX_STM`), while keeping your personal `ASRock Z370 / i5-9600K` (`32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`) strictly as the ashore development/bench workstation.  
  * **Continuous Headless Watchkeeper (`Radxa Cubie A5E` / `A5E 2GB-A527` / `Piccolo-2go` Marine):** Runs headless (`~9–11.5 W`, `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM) inside a custom gasketed `IP65/IP67` marine container (`~£12–£22` total) with bottom cable glands, `100–150 mm` drip loops, a screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`, `£19.99`), an **empty `microSD` slot in active duty** (`microSD > NVMe > eMMC`), and **`Wi-Fi 6` `rfkill`\-blocked offshore**.  
  * **Downstream Consumer (`Zero`):** Acts strictly as a downstream display, media, and docked-leisure consumer—never an upstream sensor source or handshake bottleneck—driving `2× ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin monitors in `TRANSIT` and booting clean `Piccolo-2go` (`zero marine daemons`) in `Docked Mode 3` under the **Un-Tiled Single-Focus Rule**, alongside an exterior junction-box **CrowPanel 5.79"** (`792 × 272` B/W e-paper, `ESP32-S3`).  
* **Deterministic Forwarding, Step-Up Efficiency & On-Demand Starlink:**  
  * Uses stateless, atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512 bytes`, no return handshake) from `Cubie A5E` into `AIS-catcher -x` on `Zero` with per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`) and local-only `-N` binding.  
  * Enforces **three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck rails** (`16 AWG` / `1.5 mm²`, `3A–5A` blade fuses at `12.8V` busbar, `100–150 mm` drip loops, `230V` AC separation) off the `12.8V` `Fogstar Drift 12V 280Ah` LiFePO4 bank (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt) and `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`) \+ `30A` alternator DC-DC.  
  * Keeps **Starlink Standard (Gen 3 / V4)** on a marine-grade Mobility Mount **strictly on-demand only** (never always-on; energized only when `Marine AI` or you request internet) via a switched synchronous `12.8V -> 57V` step-up rail rather than an always-on AC inverter.  
* **Real-World Hull & Cruising Constraints (`8+` Year Old Yachts):** Accounts for shared locker volumes, older deck/transom layouts, condensation and spray protection, strict `3.3V` (`3.63V` max) logic boundaries, indoor-only placement for `IP20` boards / `15.6"` touch displays / `MPPT 100/30`, and disciplined off-grid energy budgeting.

---

## Executive Summary

### Introduction & System Overview

`Piccolo-AX Marine-Lite` is an open, deterministic marine command, watchkeeping, electrical, desalination, cold-chain, and self-steering architecture engineered for **26–40 ft cruising yachts** (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`), with explicit accommodation for hulls that are **eight years or older** (`8+` years). Rather than locking a cruising yacht into costly closed multifunction display (MFD) ecosystems, recurring chart/cloud subscriptions, or power-hungry always-on compute, the architecture separates continuous low-wattage watchkeeping from downstream display, media, and docked leisure, and from heavy workstation or AI tasks.

### Critical Analysis of Architecture & Topology

* **Strengths:**  
  * **Role & Power Isolation:** Splitting continuous watchkeeping (`Radxa Cubie A5E`, `A5E 2GB-A527`, `Piccolo-2go` Marine, `~9–11.5 W` inside a custom gasketed `IP65/IP67` container with a screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD, empty `microSD` slot in active duty, and `Wi-Fi 6` `rfkill`\-blocked offshore) from downstream consumer duty (`Zero` driving `2× ZSUS 10.5"` `1920×1280` `15:10` dry-cabin displays \+ exterior junction-box `CrowPanel 5.79"` B/W e-paper) and marine/docked/AI compute (`Intel Core i5-7500` primary CPU, with `i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2; ashore `ASRock Z370 / i5-9600K + GTX 980 Ti` dev/bench rig) prevents downstream display/media/leisure loads from destabilizing watchkeeping or navigation.  
  * **One-Way Forwarding & Mode Lock:** Stateless, atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512 bytes`, no return handshake) into `AIS-catcher -x` with per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`), local-only `-N` binding, `TRANSIT` dual-monitor command (`Monitor 1` `OpenCPN` \+ **mandatory `o-charts` `oeSENC`**; `Monitor 2` `AIS-catcher -x` / `Mode 2` / single-app `mpv` or `flac_ax`, games/desktop locked), and `Docked Mode 3` (`3A/3B/3C`) clean `Piccolo-2go` boot (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule** remove handshake bottlenecks and state bleed.  
  * **On-Demand Starlink & Step-Up Efficiency:** Keeping Starlink Standard (Gen 3 / V4) on a marine mobility mount **strictly on-demand only** (never always-on; energized only when `Marine AI` or the operator requests internet) over a switched synchronous `12.8V -> 57V` step-up circuit rather than an always-on `12V -> 230V` AC inverter protects the `Fogstar Drift 12V 280Ah` LiFePO4 bank (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt) from heavy continuous SATCOM draw (`~75–100 W` active / `~20 W` idle).  
* **Trade-Offs & Watchpoints:**  
  * **Dry-Cabin & Enclosure Constraints:** Both `10.5"` displays and `IP20` boards / `MPPT 100/30` remain strictly in-cabin, requiring disciplined `100–150 mm` drip loops, `230V` AC separation, strict `3.3V` (`3.63V` max) logic limits on `ESP32-S3` / `40-pin` GPIO, and gasketed `IP65/IP67` enclosures rather than open-port metal cases (`Radxa Metal Case 7264`).  
  * **Deferred Heavy Passage GPU Inference:** Keeping `Marine-Lite` lean on power and heat defers heavy local AI inference, computer vision, and GRIB crunching to docked/shore windows (`VesselMotionState::Docked && external_power_receiving == 1`) or the ashore `Z370 / i5-9600K + GTX 980 Ti` rig rather than running high-wattage GPUs continuously on passage.

### Critical Analysis of Engineering Design

* **Strengths:**  
  * **Three Separate `5V 5A` (`25W`) Buck Rails:** Isolating **Buck Rail 1 (`Cubie A5E` \+ sensors)**, **Buck Rail 2 (`Zero`)**, and **Buck Rail 3 (`2× ZSUS 10.5"` displays \+ `5V` USB speaker power/charging)** on `16 AWG` (`1.5 mm²`) wire with `3A–5A` blade fuses at the `12.8V` busbar prevents display backlight bursts or speaker charging surges from sagging watchkeeping or host rails.  
  * **Explicit Mechanical, Thermal & Hydraulic Safeguards:** Enforces `100–150 mm` drip loops, `35 mm²` (`100A–150A` `MRBF`) main bank fusing, `10 mm²` / `6 mm²`\+ (`40A` `MIDI`/`ANL`) solar (`250W–300W` into `Victron SmartSolar MPPT 100/30`), `16 mm²` (`40A`) `30A` alternator DC-DC, `10 AWG` (`40A–45A`) into `RCNUN 9–40V -> 24V 20A IP67` with `14 AWG` split to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500`, `10 mm²` (`8 AWG`, `35A–40A`) direct RO feed, `4 mm²` (`10A–15A`) cold-chain feed (`65 L` freezer at `-18.0 °C` in `Eco 45W` with `>= 10–15 cm` vent clearance \+ `0 W` `36QT` coolbox \+ RO compressor hold `ge50_inhibit_during_ro` / `freezer_inhibit_during_ro`), and `316` stainless / `1,000 psi` FRP / `PTFE` hydraulic discipline with non-isolated vs. isolated `12V->24V` step-up converter rules.  
* **Trade-Offs & Watchpoints:**  
  * **Audio & Speaker Mounting Nuances:** Every cabin speaker tier requires `5V` USB power/charging from **Buck Rail 3** and carries specific physical caveats: `JBL Charge 6` needs forward/central space; `Sony ULT Field 3` will fall over unless secured; `Sony Pair of XPs` (`~£25` each used) can be tied in tight spaces but produce **no sound once the battery dies even on the `3.5 mm` jack** if USB charging is neglected; and `Creative Pebble V2` (`~£22–£26`) is cheap with an inline volume control but eventually succumbs to marine dampness and must be glued/bonded down.  
  * **Older-Hull Retrofits (`8+` Years):** Tight lockers and legacy wiring on older boats demand careful layout planning (`Plan 1` vs. `Plan 2`), physical `V1.2`/`V1.20` board/standoff checks, and manual valves/TDS checks for field serviceability.

### Critical Analysis of Quality

* **Strengths:**  
  * **Fail-Safe Defaults & Verification Discipline:** Outbound steering/bus flags default off (`Pypilot` in `StandbyAtBoot`, mutually exclusive with the `0 W` `316L` Hebridean windvane carrying **Qty 2** wear/break spares), `Signal K` binds locally (`127.0.0.1` \+ auth) with unauthenticated remote `MQTT` (`port 1883` / `SSL: No`) and `Mode 1` REM actuation blocked, `o-charts` (`oeSENC`) provides permanent non-expiring official vector charts (`~£20–£35`/region, 1 year of updates included), and watchkeeping uses read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ batched `/mnt/telemetry-log` writes to protect `NVMe` endurance.  
  * **Defensive Telemetry & Alert Integrity:** Per-stream staleness timers, `WGS84` datum checks, incoming string sanitization on `CrowPanel 5.79"`, `3–5 min` carbon-filtered RO membrane flushes \+ sodium metabisulfite pickling when idle `> ~7` days, and `25%–30%` docked provisioning buffers (`3.0 L/person/day` temperate / `3.5 L` tropical) build high operational reliability.  
* **Trade-Offs & Watchpoints:**  
  * **Self-Maintained Offshore Fieldability:** Because there is no commercial yard warranty on DIY/open components, stocking spares (`Qty 2` windvane spares, RO filters/seals/bisulfite, spare step-up/buck reliability) and performing pre-departure bench/sea-trial checks are essential to maintaining high quality over long passages.

### Critical Analysis of Innovation

* **Strengths:**  
  * **Deterministic Asymmetric Compute & Zero-Waste Conversion:** Combines bare-metal/real-time systems engineering (`Piccolo-2go` Marine, `Piccolo-AX`, `/run/lock/ax-dac.lock` audio arbitration, boot-enforced `TRANSIT` vs. `Docked Mode 3` isolation, and **Un-Tiled Single-Focus Rule** on `10.5"` `15:10` screens) with practical cruising hardware—eliminating always-on AC inverter overhead for DC loads, gating Starlink strictly to on-demand `Marine AI` or operator requests, and pairing `0 W` windvane steering with coordinated RO desalination and freezer compressor hold.  
  * **Anti-Obsolescence Value:** Extends proven `LGA1151` / `x86_64` / `ARM` hardware and off-the-shelf industrial water/power parts into a cohesive offshore marine system rather than discarding functional hardware for proprietary replacements.  
* **Trade-Offs & Watchpoints:**  
  * **Higher Initial Integration Effort:** Requires deliberate wiring, gland/drip-loop workmanship, and configuration discipline upfront compared to buying an off-the-shelf commercial MFD/autopilot/watermaker bundle.

### Pound-for-Pound Comparison vs. Commercial Marine Systems (2026 UK Pricing)

| Subsystem / Capability | Commercial Marine Equivalent (2026 UK Retail) | `Piccolo-AX Marine-Lite` / `[AX]` Build | Pound-for-Pound Verdict |
| :---- | :---- | :---- | :---- |
| **Dual Cabin Chart/AIS Displays, `o-charts` & Exterior E-Paper** | Dual `9"–12"` commercial MFDs (`£3,500–£5,200+`) \+ Navionics+/LightHouse charts (`£198–£270` \+ renewals) \+ cockpit repeater (`£450–£800`) | `2× ZSUS 10.5"` (`1920×1280`, `15:10`) \+ `Zero` (`OpenCPN` \+ **mandatory `o-charts` `oeSENC` lifetime charts `~£20–£35`/region**, 1 yr updates included, never expire \+ `AIS-catcher -x` \+ `flac_ax` \+ `mpv` \+ `Docked Mode 3`) \+ **Buck Rails 2 & 3 (`~£20`)** \+ exterior junction-box `CrowPanel 5.79"` (`~£32`) (`~£300–£420` stack) | **`~10×–14×` cheaper** with permanent non-expiring `oeSENC` vector charts, isolated `5V 5A` rails, and clean `Docked Mode 3` separation. |
| **Licensed VHF/DSC, `Cubie A5E` Watchkeeper, MF/HF SDR & Cabin Audio** | Class D DSC VHF (`~£220–£350`) \+ `Actisense NGT-1` (`~£133–£196`) \+ NAVTEX (`~£350–£550`) \+ marine audio (`~£1,000–£1,500`) | `GX1400GPS/E` (`£148–£180`) \+ opto RS-422 (`~£10`) \+ `Cubie A5E` (`£51.63`) \+ `256 GB` `BC711` `NVMe` (`£19.99`) \+ `IP65/IP67` box (`~£12–£22`) \+ `Buck Rail 1` (`~£10`) \+ `RTL-SDR V4L` (`~£30–£35`) \+ `GN-803G` (`£24.25`) \+ `JM6 Pro` (`~£15–£22`) \+ selected **4-Tier Speaker** (`Charge 6` `~£130–£170`, `ULT Field 3` `~£130–£160`, `Sony XPs` `~£50` pair used, or `Pebble V2` `~£22–£26`) \+ `SEN0599` \+ `24 GHz` radar | **`~3×–4.5×` cheaper** with `~9–11.5 W` (`~10.4–13.3 days` @ `80%` DoD on `2,867 Wh`) headless watchkeeping, atomic one-way UDP, and full `518/490 kHz` NAVTEX \+ HF Weatherfax. |
| **Passage Self-Steering \+ Electronic Autopilot** | Commercial Hydrovane (`~£5,000–£7,000` new UK) or Neptune (`£1,999–£2,977` \+ mounts) \+ electronic pilot (`£2,000–£3,500`) | DIY Laser-Cut `316L` Hebridean Wind Vane (`~£420–£580` total, `0 W` draw, **Qty 2** wear/break spares) \+ `Pypilot` (`~£150–£300` DIY, `StandbyAtBoot`, mutually exclusive with `windvane_active`) | **`~6×–10×` cheaper than commercial windvane \+ autopilot pairings** while combining `0 W` offshore wind steering with motoring/harbor autopilot backup. |
| **Direct `12V`/`24V` RO Watermaker (`2-Cubby 60L`) \+ Taste Filter** | Commercial `12V`/`230V` watermaker \+ installation (`£3,500–£12,000+`) | Recommended `2-Cubby Apollo (60 L)` direct RO build \+ `0 W` manual foot-pump stage \+ `10"` carbon taste filter \+ spares (`~£1,558–£1,609`; or `~£1,482–£1,533` for `1-Cubby 30 L` / `~£1,440–£1,490` with `14"` `SW30-2514`) | **`~2.5×–8×` cheaper** with two-tank failover redundancy, low-and-central locker fit, and `GE50` / `65 L` freezer RO compressor hold. |

### Verdict: Is this close to being a World-Class Project?

Yes—within its domain of open, off-grid, pound-for-pound cruising engineering for `26–40 ft` yachts (`8+` year old hulls), `Piccolo-AX Marine-Lite` is **world-class in architectural discipline, fault isolation, power/step-up efficiency, and cost-to-capability value**. Rather than chasing bloated commercial complexity or burning battery power on always-on gadgets and continuous SATCOM, it treats every watt, every byte, every locker, and every safety boundary with real-world offshore rigor while keeping the system modular, maintainable, and subscription-free.

### Key Specification Summary

* **Compute Triad:** `Intel Core i5-7500` primary (`i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2, `1 TB` PCIe 3.0 x4 NVMe); ashore `ASRock Z370 / i5-9600K + GTX 980 Ti` dev/bench rig (`S3` `~2.5 W`, `102B` WoL \+ `40B` `WakeSync` \+ `AX_READY`, `P05` mapplot cap, `P0` consolidation gated on `Docked + external_power_receiving == 1`); headless `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` RAM, `~9–11.5 W`, screwed-down `256 GB` `BC711` `M.2 2230` `NVMe`, empty `microSD`, `Wi-Fi 6` `rfkill`\-blocked offshore) in a custom gasketed `IP65/IP67` box (`~£12–£22`); and downstream `Zero` driving `2× ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin displays plus exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, `ESP32-S3`).  
* **Modes & One-Way UDP:** Atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512 bytes`, no return handshake) into `AIS-catcher -x` with per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`) and local-only `-N` binding; `TRANSIT` dual `10.5"` displays (`Monitor 1` `OpenCPN` \+ **mandatory `o-charts` `oeSENC`**; `Monitor 2` `AIS-catcher -x` default / `Mode 2` / single-app `mpv` or `flac_ax`, games/desktop locked); `Docked Mode 3` (`3A/3B/3C`) clean `Piccolo-2go` boot (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule**.  
* **Power, Step-Up & On-Demand Starlink:** `Fogstar Drift 12V 280Ah` (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt) \+ `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`) \+ `30A` alternator DC-DC; **three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck rails** (`16 AWG`, `3A–5A` blade fuses, `100–150 mm` drip loops) for `Cubie` (`Rail 1`), `Zero` (`Rail 2`), and `10.5"` panels \+ `5V` USB speaker power/charging (`Rail 3`); `10 AWG` / `14 AWG` `VIN1+VIN2` `24V` DC-ATX (`RCNUN` \+ `PICO-BOX X7-ATX-500`); and **on-demand-only Starlink Standard (Gen 3 / V4)** on a marine mobility mount via switched synchronous `12.8V -> 57V` step-up (`0 W` when off; energized only when `Marine AI` or operator requests internet).  
* **Subsystems:** Mandatory `o-charts` (`oeSENC` vector charts, `~£20–£35`/region lifetime one-off license, 1 yr updates included, never expire); `GX1400GPS/E` (`$CDDSC`/`$CDDSE` via optocoupled RS-422) \+ `1 × RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX & HF Weatherfax/RTTY on separate MF/HF whip/loop `>= 2 m` from VHF TX); `JCALLY JM6 Pro` \+ **4-Tier Cabin Speakers** (`1. Charge 6`, `2. ULT Field 3` secured, `3. Sony XPs` `~£25` ea used tied in tight space with no sound once battery dies even on `3.5 mm` jack, `4. Pebble V2` glued down); `5 m` `12V` `IP65/IP67` `RGB+CCT` circadian cabin strip; `0 W` `316L` Hebridean windvane (`Qty 2` spares) mutually exclusive with `Pypilot` (`StandbyAtBoot`); `2-Cubby Apollo 60L` (`1-Cubby 30L` option; Option 3 not recommended) RO watermaker \+ `0 W` manual foot-pump \+ post-tank `10"` carbon taste filter \+ isolated vs. non-isolated `12V->24V` step-up converter rules; and `65 L` freezer (`-18.0 °C`, `Eco 45W`, `10–15 cm` clearance) / `Alpicool GE50` \+ `0 W` `36QT` coolbox \+ RO compressor hold.

---

## Chapter 1: System Design Posture, Compute Triad & Commercial Value

### 1.1 System Design Posture & Bounded Compute Roles

Rather than forcing a single computer to juggle high-wattage AI/workstation loads, continuous watchkeeping, dual-screen display/media playback, and docked leisure at the same time, `Piccolo-AX Marine-Lite` assigns each compute node a strict, deterministic boundary with clear hardware and power guardrails:

* **Marine / Appliance Compute Node (`Intel Core i5-7500` Primary; `i5-8600K` & `i5-9600K` Supported Alternatives on `ASRock H370M-ITX/ac`):**  
  * **Primary Spec CPU:** **Intel Core i5-7500** (`LGA1151`, `4C/4T`), with **Intel Core i5-8600K** and **Intel Core i5-9600K** (`6C/6T`, HT disabled) supported as alternatives so builders can deploy available `LGA1151` chips without placing personal development hardware on the boat.  
  * **Motherboard & Power Envelope:** Mounted on an **ASRock H370M-ITX/ac** Mini-ITX motherboard (`170 × 170 mm`, `LGA1151`, `DDR4-2666`, dual Intel GbE `I219V` `eth0` with WoL \+ `I211AT` `eth1`, dual xHCI USB controllers via Intel H370 PCH \+ `ASMedia ASM3142`, and a `2A/24W` water-pump 4-pin PWM header) with CPU power capped at **`45W` PL1 / `65W` PL2** in EFI, cooled by a low-profile cooler (`<= 47 mm` clearance such as `Thermalright AXP90-X47` or `Noctua NH-L9i`), and paired with a **`1 TB` PCIe 3.0 x4 NVMe SSD** in the Ultra M.2 slot for OS and `AX_STM` state persistence.  
  * **Operational & Off-Grid Rules:** Handles marine/docked/AI compute in `Mode 4` (`ax.mode=marine`, `2:3:1`) and `Mode 1` (`ax.mode=ai`, `1:1:4`), caps off-grid mapplotting (`P05` / `AutomatedP8` \+ `UHD 630` KMS/DRM \+ `QSV`), blocks off-grid `P0` sleep consolidation unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`, and flushes `CRC32C` WAL (`sync`) before sleep. Where a `24V` DC-ATX stage is paired, it runs via `10 AWG` (`6 mm²`, `40A–45A` `ANL`/`MIDI` fuse) into `RCNUN 9–40V -> 24V 20A (480W) IP67` (`£46.18` shipped) with `14 AWG` (`2.5 mm²`) split to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500` (`£61.59`, `S3` sleep `~2.5 W`, `ErP` disabled).  
* **Ashore Development & Bench Workstation (`ASRock Z370 / Intel Core i5-9600K + 32 GB DDR4-3600 + Samsung 970 PRO NVMe + 128 GB USB + GTX 980 Ti`):**  
  * Kept strictly ashore as your development, compilation, and bench/AI workstation (`250W` TDP `GTX 980 Ti`, Maxwell `SM 5.2`, `580.196.11` legacy driver, `P8` `135 MHz` idle ↔ `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only with `FP16` disabled; `AX_STM` on `Samsung 970 PRO` NVMe, `AX_LTM` on `128 GB` USB drive), rather than placing your personal development motherboard on the boat. Supports `S3` sleep (`~2.5 W`), `102B` WoL \+ `40B` `WakeSync` \+ `AX_READY`, `P05` off-grid mapplotting caps, and `P0` consolidation gated on `Docked + external_power_receiving == 1`.  
* **Always-On Headless Watchkeeper (`Radxa Cubie A5E` / `A5E 2GB-A527` / `Piccolo-2go` Marine):**  
  * Runs headless at **`~9–11.5 W`** (`< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM) inside a custom gasketed `IP65/IP67` marine container (`~£12–£22` total) with bottom cable glands, `100–150 mm` drip loops, a screwed-down **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD** (`HFM256GD3GX013N BC`, `£19.99` ordered), **empty `microSD` slot in active duty** (`microSD > NVMe > eMMC`), and **`Wi-Fi 6` `rfkill`\-blocked offshore**.  
  * Ingests `TOPGNSS GN-803G` GNSS, optocoupled `Standard Horizon GX1400GPS/E` (`$CDDSC`/`$CDDSE` via RS-422 `4800` baud), a single `RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX and HF Weatherfax/RTTY on a separate MF/HF receive whip/loop `>= 2 m` from VHF TX), `DFRobot SEN0599` `IP68` wet sonar, outdoor `24 GHz` air radar, and top-6 boat IoT telemetry—emitting atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512 bytes`) without waiting on return handshakes.  
* **Downstream Display, Media & Docked-Leisure Consumer (`Zero`):**  
  * Operates strictly as a downstream consumer—never an upstream sensor source or handshake bottleneck—driving `2× ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin monitors in `TRANSIT` (`Monitor 1` primary chartplotter with **mandatory regional `o-charts` `oeSENC` vector charts**; `Monitor 2` `AIS-catcher -x` by default, switchable to `Mode 2` shared instruments/AIS/`24 GHz` radar/weather routing or single-app `mpv` / `flac_ax`, with games and desktop locked out) and booting clean `Piccolo-2go` (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule** across `Docked 3A`, `3B`, and `3C`, alongside the exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, `ESP32-S3`).

### 1.2 Target Fleet (`26–40 ft`, Hulls `8+` Years Old) & Physical Constraints

This architecture is specifically sized and hardened for **26–40 ft cruising yachts** (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`), including hulls that are **eight years or older** (`8+` years):

* **Existing Locker & Joinery Realities:** Older cruising hulls typically have settee/berth lockers, nav-station compartments, and deck/transom spaces already shared with cruising gear, plumbing, or older wiring. Enclosures, `10.5"` `15:10` displays, `30 L` Chubby Apollo batch vessels (`~30 kg` full, stowed low and central), and the `65 L` freezer (`-18.0 °C`, `Eco 45W`, `>= 10–15 cm` vent clearance) / `36QT` `0 W` coolbox are planned around realistic locker volumes and heat escape rather than assuming empty yacht-factory bays.  
* **Deck, Spray, Condensation & Thermal Discipline:** Older hatches, portlights, chainplates, and cockpit lockers on `8+` year old hulls can see condensation or spray. Every wire run uses `100–150 mm` drip loops and separation from `230V` AC, `IP20` boards and `15.6"` touch displays stay strictly in-cabin, `Cubie A5E` sits in a gasketed `IP65/IP67` box rather than an open-port metal case (`Radxa Metal Case 7264`), and `3.3V` (`3.63V` max) logic limits are enforced across `ESP32-S3` and `40-pin` GPIO lines.  
* **Energy Budget Proportionality:** Anchored by a `Fogstar Drift 12V 280Ah` LiFePO4 bank (`3,584 Wh` nominal / `~2,867 Wh` usable @ `80%` DoD, `500A` shunt) paired with a realistic `250W–300W` UK solar array (`Victron SmartSolar MPPT 100/30`), `30A` alternator DC-DC charging, three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck rails, `0 W` windvane self-steering (`Qty 2` spares), and **on-demand-only Starlink** (`0 W` when off; energized only when `Marine AI` or you request internet).

### 1.3 2026 UK Commercial Cost Comparison vs. `Marine-Lite` / `[AX]`

| System Domain | Commercial Marine Equivalent (2026 UK Retail) | `Piccolo-AX Marine-Lite` / `[AX]` Build | Pound-for-Pound Advantage |
| :---- | :---- | :---- | :---- |
| **Chartplotting, Dual Cabin Displays, Charts & Exterior Readout** | Dual `9"–12"` commercial marine MFDs (`£3,500–£5,200+`) \+ Navionics+/LightHouse charts (`£198–£270` \+ annual renewals/lock-out) \+ cockpit repeater (`£450–£800`) | `2× ZSUS 10.5"` (`1920×1280`, `15:10`) \+ `Zero` (`OpenCPN` \+ **mandatory `o-charts` `oeSENC` lifetime charts `~£20–£35`/region**, 1 yr updates included, never expire \+ `AIS-catcher -x` \+ `flac_ax` \+ `mpv` \+ `Docked Mode 3`) \+ **Buck Rails 2 & 3 (`~£20`)** \+ exterior junction-box `CrowPanel 5.79"` (`~£32`) (`~£300–£420` stack) | **`~10×–14×` cheaper** with permanent non-expiring `oeSENC` vector charts, three isolated `5V 5A` buck rails, and clean `Docked Mode 3` separation. |
| **VHF/DSC, Watchkeeper, MF/HF Weather & Cabin Audio** | Class D DSC VHF (`~£220–£350`) \+ `Actisense NGT-1` (`~£133–£196`) \+ NAVTEX (`~£350–£550`) \+ marine audio (`~£1,000–£1,500`) | `GX1400GPS/E` (`£148–£180`) \+ opto RS-422 (`~£10`) \+ `Cubie A5E` (`£51.63`) \+ `256 GB` `BC711` `NVMe` (`£19.99`) \+ `IP65/IP67` box (`~£12–£22`) \+ `Buck Rail 1` (`~£10`) \+ `RTL-SDR V4L` (`~£30–£35`) \+ `GN-803G` (`£24.25`) \+ `JM6 Pro` (`~£15–£22`) \+ selected **4-Tier Speaker** (`Charge 6` `~£130–£170`, `ULT Field 3` `~£130–£160`, `Sony XPs` `~£50` pair used, or `Pebble V2` `~£22–£26`) \+ `SEN0599` \+ `24 GHz` radar | **`~3×–4.5×` cheaper** with `~9–11.5 W` (`~10.4–13.3 days` @ `80%` DoD on `2,867 Wh`) headless watchkeeping, atomic one-way UDP, and full `518/490 kHz` NAVTEX \+ HF Weatherfax. |
| **Offshore Self-Steering & Electronic Autopilot** | Commercial Hydrovane (`~£5,000–£7,000` new UK) or Neptune (`£1,999–£2,977` \+ mounts) \+ electronic pilot (`£2,000–£3,500`) | DIY Laser-Cut `316L` Hebridean Wind Vane (`~£420–£580` total, `0 W` draw, **Qty 2** wear/break spares) \+ `Pypilot` (`~£150–£300` DIY, `StandbyAtBoot`, mutually exclusive with `windvane_active`) | **`~6×–10×` cheaper than commercial windvane \+ autopilot pairings** while combining `0 W` offshore wind steering with motoring/harbor autopilot backup. |
| **Offshore Desalination (`2-Cubby 60L` RO) & Taste Filter** | Commercial `12V`/`230V` watermaker \+ installation (`£3,500–£12,000+`) | Recommended `2-Cubby Apollo (60 L)` direct RO build \+ `0 W` manual foot-pump stage \+ `10"` carbon taste filter \+ spares (`~£1,558–£1,609`; or `~£1,482–£1,533` for `1-Cubby 30 L` / `~£1,440–£1,490` with `14"` `SW30-2514`) | **`~2.5×–8×` cheaper** with two-tank failover redundancy, low-and-central locker fit, and `GE50` / `65 L` freezer RO compressor hold. |

---

## Chapter 2: `TRANSIT` Dual-Monitor Command vs. `Docked Mode 3` (`3A`, `3B`, `3C`)

### Plain-English Walkthrough: Why `TRANSIT` and `Docked Mode 3` Are Kept Apart on the Boat

Think about how life on a cruising yacht actually divides between sailing and sitting alongside a pontoon or quay. Out on passage or swinging on a hook away from the dock, your screens are there to help you keep a proper lookout, read your charts, check traffic, monitor depth, wind, and weather, and spot any urgent warning without digging through menus or fighting cluttered windows. When you are tied up safely in port or spending a quiet evening aboard with shore power or healthy battery reserve, the mood changes completely. At that point you might want to listen to music, watch a film, play a classic game from years ago, or tidy up notes and logs.

On a smaller screen—especially a 10.5-inch panel—trying to show everything at once is a recipe for frustration. Tiny text, crowded sidebars, overlapping windows, and accidental clicks happen fast when the boat is rolling or pitching. Even worse, if games, desktop tools, or noisy background tasks stay mixed into the same underway setup as your chartplotter and traffic display, two problems creep in: visual distraction during watchkeeping, and unnecessary work for the computer and power supply.

This design solves that by splitting what happens on the boat cleanly across roles and modes, with plain, sensible rules that respect how a cruising boat is actually used.

First, a small, low-power watchkeeper board (`Radxa Cubie A5E`) stays on duty quietly in its sealed waterproof container, drawing roughly 9 to 11.5 watts while keeping track of sensors and radio/weather feeds and sending clean, one-way updates onward. It does not sit around waiting for acknowledgment replies from the cabin display computer before doing its job. If the cabin display computer goes to sleep or switches modes, the watchkeeper keeps watching without getting held up.

Second, inside the dry cabin, two 10.5-inch monitors (`ZSUS 10.5"`, 15:10 widescreen-ish aspect ratio) give you two clear, uncrowded views side by side when you are underway or off-dock (`TRANSIT`). The first monitor is dedicated to your chartplotter (`OpenCPN` or `AvNav`) running official `o-charts` vector charts, alongside core numbers like course over ground, speed over ground, UTC time, and any high-priority alerts so nothing important gets buried. You buy `o-charts` per region as a one-off lifetime license with a year of updates included, and your charts do not expire or lock you out if you skip an annual renewal—though keeping updates current for your home waters and any new cruising area is strongly recommended.

The second 10.5-inch monitor acts as a focused secondary screen rather than a cluttered dashboard. By default when underway, it shows your traffic/AIS receiver view (`AIS-catcher`) fed by that one-way stream from the watchkeeper. When you need something else during a passage, you can switch that second screen cleanly to shared boat instruments, radar, and weather/safety broadcasts (such as NAVTEX, weatherfax, shipping forecasts, and coastguard messages), or to a single full-screen media player for a film or music. What you cannot do while underway is open games or desktop workspaces—those are locked out so the boat stays focused on navigation and watchkeeping.

Third, when you are docked and ready to unwind, the display computer (`Zero`) boots into a clean `Piccolo-2go` setup tailored for docked leisure instead of loading marine watchkeeping services onto that display node. Even when docked, the rule stays **one focused thing at a time on a 10.5-inch screen** rather than tiling lots of small windows on top of one another. You can switch cleanly between classic and retro games (including `Piccolo-2go` and six selected game engines, while leaving `Hatari` out of that game mix), single-app music or video playback, or a lightweight desktop workspace for simple notes, documents, spreadsheets, or image/file tasks with your saved data kept safe in `/userdata`. Meanwhile, the watchkeeper board continues its quiet watch in its sealed box, and a black-and-white e-paper screen mounted on the outside of a waterproof junction box lets you check key status and alerts at a glance without wasting power on bright screens.

Finally, lighting and alerts work together across the cabin and outside e-paper display. In the evening and at night, display brightness can dim down to protect night vision and save power, while a serious warning—such as a close traffic approach, a distress alert, or a critical boat alarm—can wake display brightness back up and cut across media audio so a quiet film or track never hides an urgent alert. Combined with three separate 5-volt step-down power feeds—one for the watchkeeper and its sensors, one for the display computer, and one for the two 10.5-inch monitors plus 5-volt USB power or charging for your chosen cabin speakers—one part of the system cannot easily drag down another.

---

### Full Technical Specification: `TRANSIT` Dual-Monitor Command vs. `Docked Mode 3` (`3A`, `3B`, `3C`)

#### 2.1 Architectural Role Split (`Cubie A5E` Watchkeeper vs. `Zero` Downstream Consumer vs. `CrowPanel 5.79"`)

* **Downstream-Only Role of `Zero`:** `Zero` acts strictly as a downstream display, media, and docked-leisure consumer—never an upstream sensor source or handshake bottleneck. It never blocks or gates upstream sensor ingestion, radio/SDR capture, or watchkeeping on the `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine, `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` watchkeeping inside a custom gasketed `IP65/IP67` marine container `~£12–£22` total with bottom glands, `100–150 mm` drip loops, a screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD `HFM256GD3GX013N BC` at `£19.99`, an empty `microSD` slot in active duty per `microSD > NVMe > eMMC`, and `Wi-Fi 6` `rfkill`\-blocked offshore).  
* **Dedicated Power Isolation Across Nodes:** `Cubie A5E` and its sensors run on **Buck Rail 1** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG` / `1.5 mm²`, `3A–5A` blade fuse at the `12.8V` busbar, `< 0.5–1.0 m` to the `IP65/IP67` enclosure with `100–150 mm` drip loop); `Zero` runs on **Buck Rail 2** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG`, `3A–5A` blade fuse); and the two `ZSUS 10.5"` displays plus `5V` USB speaker power/charging run on **Buck Rail 3** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG`, `3A–5A` blade fuse, `100–150 mm` drip loops, `230V` AC separation). Heavy marine/docked/AI compute (`Intel Core i5-7500` primary CPU, with `i5-8600K` and `i5-9600K` supported as alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2; ashore `ASRock Z370 / i5-9600K + GTX 980 Ti` dev/bench rig) remains strictly bounded to its designated compute role and never forces heavy workstation loads onto `Zero` or `Cubie A5E`.

#### 2.2 `TRANSIT` Dual-Monitor Operation (`2× ZSUS 10.5"`, `1920×1280`, `15:10`, Dry Cabin)

When not in dock (`TRANSIT` / underway / off-dock), both `ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin monitors operate simultaneously as an un-tiled dual-screen command pair (`dual_monitor_active_transit = 1`, `use_both_monitors_marine_ui() == true`), with both displays kept strictly inside the dry cabin (never exposed to cockpit spray/rain or bilge dampness):

* **Monitor 1 (`ZSUS 10.5"`, `1920×1280`, `15:10`) — Primary Chartplotter:**  
  * Dedicated exclusively to the primary chartplotter (`OpenCPN` / `AvNav`) running **mandatory regional `o-charts` (`oeSENC`) vector charts** (`~£20–£35` per region permanent one-off lifetime license with 1 year of updates included; charts never expire if annual NtM renewals are skipped; **mandatory** for your home sailing region and **strongly recommended** for all sailing regions).  
  * Displays core `COG`, `SOG`, `UTC`, active route/waypoint data, and pinned priority alerts (`AIS CPA`, `DSC`, `MSI`, stale-chart/sensor/datum warnings) on a clean un-tiled `15:10` view without cramped multi-pane tiling.  
* **Monitor 2 (`ZSUS 10.5"`, `1920×1280`, `15:10`) — Single-Focus Operational Switcher:**  
  * **Mode 1 (Default on Boot / `TRANSIT`):** Exclusive `AIS-catcher` (`jvde-github/AIS-catcher`) receiver view fed via stateless, atomic one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512 bytes`, `\r\n`\-terminated, XOR-checksummed, never splitting multi-part `!AIVDM` fragments, no return handshake) from the `Radxa Cubie A5E`, with any `AIS-catcher` web viewer (`-N`) bound strictly to the local boat subnet and treated as a supplemental visual aid rather than a sole navigation or safety-of-life authority.  
  * **Mode 2 (Operational Secondary):** Switches to shared vessel instruments, AIS targets, outdoor `24 GHz` air-side radar (debounced in air only; never underwater), and weather/MSI routing (`518/490 kHz` NAVTEX, `HF Weatherfax & RTTY`, `BBC Shipping / Inshore`, `HM Coastguard MSI`).  
  * **Single-App `TRANSIT` A/V Option:** Allows switching `Monitor 2` to a single full-focus media application—lightweight hardware-decoded movies (`mpv`, excluding heavy `2K` real-time software/shader upscaling) or bit-perfect music (`flac_ax` via `/run/lock/ax-dac.lock` `ScopedDacLock` and `JCALLY JM6 Pro` USB-C DAC into your selected **4-Tier Cabin Speaker** powered/charged on `Buck Rail 3`).  
* **Strict Game & Desktop Lockout in `TRANSIT`:** All games (`can_launch_games() == false`) and desktop workspaces (`can_launch_clean_desktop() == false`) are locked out while in `TRANSIT` (`games_locked_in_transit = 1`).

#### 2.3 `Docked Mode 3` (`3A`, `3B`, `3C`) — Clean `Piccolo-2go` Boot & Un-Tiled Single-Focus Rule

When docked (`VesselMotionState::Docked`, `zero_boot_mode = ZeroBootMode::DockedMode3CleanP2Go`), `Zero` boots into a **clean `Piccolo-2go` (`galaxywarriordad/Piccolo-2go/tree/main`)** environment with **zero marine daemons, SDR/NMEA/AIS/chart services, or marine overlays loaded on `Zero`**, while the headless `Radxa Cubie A5E` (`~9–11.5 W` on `Buck Rail 1`) and exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, dual `SSD1683`, `ESP32-S3` 8M/8M, strict `3.3V` / `3.63V` max logic) continue standalone watchkeeping:

* **Un-Tiled Single-Focus Rule (`untiled_single_focus_docked = 1`):** Every docked view enforces an un-tiled single-focus workspace across the `10.5"` (`1920×1280`, `15:10`) display(s)—never tiling multiple heavy windows onto a `10.5"` screen—using a curated, SBC-appropriate subset of the `[AX]` stack.  
* **Docked `3A` — Clean Retro & Classic Games (`Piccolo-2go` \+ 6 Curated `Generation-X-AX` Engines; `Hatari` Removed):**  
  * Runs clean `Piccolo-2go` (`main` tree, including `FBNeo`) plus six curated `Generation-X-AX` engine targets (`kDefaultDocked3AEngineMask`):  
    * `Piccolo-2go` (`main` tree, including `FBNeo` arcade/classic cores with `LockFreeStereoRing` audio)  
    * `engines/rmg/` (Nintendo 64 — `mupen64plus` \+ `ParaLLEl-RDP`, using SBC-appropriate renderer/RDP profiles on `Zero` where Vulkan compute `ParaLLEl-RDP` exceeds `Zero` GPU headroom)  
    * `engines/blastem/` (Sega Mega Drive — `68000`/`Z80` \+ `YM2612` into `LockFreeStereoRing` on Core 0\)  
    * `engines/cannonball/` (Sega OutRun Arcade — locked `60/120 FPS` Super Scaler pacing \+ `YM2151`/PCM)  
    * `engines/eduke32/` (Build engine FPS — `Polymost`/Software rendering \+ `SHM` telemetry)  
    * `engines/frontier/` (`Frontier: Elite II` — `ax_frontier_bridge` with `Akai MPK Mini MK3` ALSA RawMIDI listener and SPSC cockpit control queue)  
    * `engines/flycast/` (Sega Dreamcast / `NAOMI` / `Atomiswave` — `SH-4` dynarec \+ `AICA` `LockFreeStereoRing` audio)  
  * **Excluded from Docked `3A` / `Zero`:** `engines/hatari/` is explicitly removed from `3A`, and heavy desktop/Switch/Wii U targets (`Eden`, `Cemu`) are not run on `Zero`.  
* **Docked `3B` — Clean A/V Playback:**  
  * Single-focus bit-perfect music (`flac_ax` through `/run/lock/ax-dac.lock` `ScopedDacLock` / `JCALLY JM6 Pro` to your selected **4-Tier Cabin Speaker** powered/charged on `Buck Rail 3`: `1. JBL Charge 6` if forward/central space permits; `2. Sony ULT Field 3` secured against tipping; `3. Sony Pair of XPs` `~£25` each used tied in tight space with `5V` USB charging kept connected because they produce **no sound once the battery dies even on the `3.5 mm` jack**; or `4. Creative Pebble V2` glued/bonded securely down with `5V` USB power on `Buck Rail 3` and inline volume control) or lightweight hardware-decoded video (`mpv`, without heavy `2K` upscaling).  
* **Docked `3C` — Clean Light Desktop:**  
  * Single-focus light subset of `piccolo-ax-desktop` (`< 42 MB` Tier A workbench profile—such as `Falkon`, lightweight notes/docs/sheets, `mtPaint`/`GrafX2`, or `GHex`) with `/userdata` persistence and zero background desktop bloat.

#### 2.4 Boot/Init Mode Enforcement & Unified Alert / Night-Dimming Arbitration

* **Bootloader / Init Mode Locking (`ax.marine_mode=transit` vs. `ax.marine_mode=docked3_clean_p2go`):** Mode selection is locked at the bootloader/init level rather than relying on UI menu hiding alone—ensuring `Docked Mode 3` omits marine services from memory on `Zero` and `TRANSIT` locks out games and desktop workspaces.  
* **Unified Cross-Display Alert Arbitration, Audio Preemption & Night-Vision Sync:** A single deterministic alert-priority hierarchy (`AlertPriorityTier::None` `0` → `AdvisoryWeatherMsi` `1` → `WatchZoneCaution` `2` `[o ◎ ...]` → `CollisionCpaOrIoT` `3` `## ... ##` → `DistressDscMayday` `4`) synchronizes evening/night auto-dimming (`~6–8 W` dimmed cabin display state) with immediate full-brightness alert wake (`~16–18 W` alert override; `should_force_full_brightness_and_duck_media()`) and `SCHED_FIFO` audio preemption across `Monitor 1`, `Monitor 2`, and the exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, `ESP32-S3`, `10–12 px` / `20–24 px` bilevel typography, `< 20` custom glyphs `° ↑ ↓ → ~`, string sanitization, and physical `Menu` / `Dial` / `Exit` controls across Screens `0–4`), ensuring urgent alerts are never masked during `mpv` or `flac_ax` playback.

#### 2.5 C++20 Mode & Alert State Reference (`MarineLiteConfig` Fields)

```c
enum class ZeroBootMode : uint8_t {
  MarineTransitDualMonitor = 0,
  DockedMode3CleanP2Go     = 1
};

enum class Monitor2TransitView : uint8_t {
  Mode1ExclusiveAisCatcher = 0,
  Mode2InstAisRadarWeather = 1,
  TransitSingleAppMovies   = 2,
  TransitSingleAppMusic    = 3
};

enum class DockedMode3SubView : uint8_t {
  Docked3AP2GoAndGenXEngines = 0,
  Docked3BCleanAudioVideo    = 1,
  Docked3CCleanLightDesktop  = 2
};

inline bool can_launch_games(const MarineLiteConfig& cfg) noexcept {
  return (cfg.motion_state == VesselMotionState::Docked) &&
         (cfg.zero_boot_mode == ZeroBootMode::DockedMode3CleanP2Go);
}

inline bool can_launch_clean_desktop(const MarineLiteConfig& cfg) noexcept {
  return (cfg.motion_state == VesselMotionState::Docked) &&
         (cfg.zero_boot_mode == ZeroBootMode::DockedMode3CleanP2Go);
}

inline bool use_both_monitors_marine_ui(const MarineLiteConfig& cfg) noexcept {
  return (cfg.motion_state != VesselMotionState::Docked) &&
         (cfg.dual_monitor_active_transit != 0);
}

inline bool should_force_full_brightness_and_duck_media(const MarineLiteConfig& cfg) noexcept {
  return static_cast<uint8_t>(cfg.active_alert_tier) >=
         static_cast<uint8_t>(AlertPriorityTier::CollisionCpaOrIoT);
}
```

---

## Chapter 3: Atomic One-Way UDP Forwarding, `AIS-catcher` & Staleness Watchdogs

### Plain-English Walkthrough: Why One-Way Updates and Freshness Timers Keep Watchkeeping Honest

On a boat, every connection between two computers or programs is a place where a small hiccup can snowball into a bigger problem. Two-way chatter works well when both sides are awake, nearby, and waiting for a reply, but on a cruising boat at sea or tied up alongside, that is not always how things behave. The display computer in the cabin might be asleep to save power, switching modes between underway traffic and docked leisure, or restarting an app. Meanwhile, the watchkeeper board tucked inside its sealed waterproof box needs to keep gathering position, traffic, radio/weather, and boat sensor updates continuously without getting stuck waiting on an acknowledgment from a screen that is busy or asleep.

That is why traffic and telemetry updates from the watchkeeper to the display side use **one-way UDP** rather than a two-way back-and-forth handshake. In plain terms, the watchkeeper prepares complete, self-checking sentences and sends them out cleanly onto the local boat network. If the display side is awake and listening, it uses them right away; if the display side is asleep, rebooting, or switched into a docked mode, the watchkeeper does not pause or back up waiting for a receipt.

Sending one-way packets also comes with a classic networking trap if you do it carelessly: splitting a long message or a multi-part AIS report across packet boundaries, or letting old, frozen numbers sit on a screen as if they were live. On a boat, a half-sent multi-part AIS message or a stale position/radar reading is worse than no reading at all if someone mistakes old data for right now.

So the system enforces two simple, disciplined rules. First, messages are sent as **complete, line-ended, checksum-verified datagrams** within a safe packet size (`<= 512` bytes), keeping multi-part AIS reports together rather than chopping a multi-part report in half across packets. Second, the display and watchkeeping side checks **how old each stream is** using clear staleness timers: position/GNSS must stay fresh within 5 seconds, navigation/radar within 2 seconds, and AIS within 600 seconds (10 minutes). If a stream goes quiet past its limit, a clear `STALE FEED` warning tells you the data is old instead of letting you treat frozen numbers as live.

Just as importantly, `AIS-catcher` on the second 10.5-inch monitor is a **helpful extra pair of eyes**, never your only lookout or safety authority. Its local web view stays bound to the internal boat network rather than exposed broadly, and you still rely on proper visual lookout, your primary chartplotter with `o-charts` vector charts on the first monitor, dedicated VHF/DSC and MF/HF weather/NAVTEX watchkeeping, and the exterior black-and-white e-paper screen for urgent alerts.

---

### Full Technical Specification: Atomic One-Way UDP Forwarding, `AIS-catcher` & Staleness Watchdogs

#### 3.1 One-Way-First Forwarding Posture & Bounded Downstream Role

* **Zero as Pure Downstream Consumer:** Because `Zero` acts strictly as a downstream display, media, and docked-leisure consumer—never an upstream sensor source or handshake bottleneck—and sends nothing back into the upstream watchkeeper loop, forwarding from the `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine, `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` inside a custom gasketed `IP65/IP67` marine container `~£12–£22` total with bottom glands, `100–150 mm` drip loops, screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD `HFM256GD3GX013N BC` at `£19.99`, empty `microSD` in active duty per `microSD > NVMe > eMMC`, and `Wi-Fi 6` `rfkill`\-blocked offshore) uses stateless, connectionless UDP (`AIS-catcher -x`) rather than waiting on a two-way application handshake.  
* **Independence From Downstream State:** `Cubie A5E` continues headless sensor ingestion, VHF/DSC (`Standard Horizon GX1400GPS/E` `$CDDSC`/`$CDDSE` via optocoupled RS-422 `4800` baud), single `RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX and HF Weatherfax/RTTY on a separate MF/HF receive whip/loop `>= 2 m` from VHF TX), `TOPGNSS GN-803G` GNSS, `DFRobot SEN0599` `IP68` wet sonar, outdoor `24 GHz` air radar, and top-6 boat IoT watchkeeping regardless of whether `Zero` is in `TRANSIT`, in `S3` sleep, or booted into clean `Piccolo-2go` (`Docked Mode 3`).

#### 3.2 Atomic Datagram Framing & Multi-Part `!AIVDM` Integrity

* **Complete Line-Delimited, Checksum-Verified Sentences:** The `Cubie A5E` forwarder validates NMEA sentence framing (`$` or `!` lead), verifies the XOR checksum (`*HH`), and emits complete `\r\n`\-terminated NMEA sentences (`!AIVDM` / `!AIVDO` and NMEA telemetry lines) over the segregated local link (`10.42.0.1` → `10.42.0.2:10110` / local boat subnet).  
* **Packet Cap & Multi-Part Fragment Handling:** Each UDP datagram is kept `<= 512` bytes, and multi-part `!AIVDM` sentences are grouped/assembled or never split mid-fragment across datagrams so downstream parsers do not receive orphaned or half-split multi-part payloads.

#### 3.3 `AIS-catcher` (`-x`) Startup & Local-Only `-N` Web Viewer Binding

* **Underway Default (`TRANSIT` / `Monitor 2` `Mode 1`):** In `TRANSIT`, `Monitor 2` (`ZSUS 10.5"`, `1920×1280`, `15:10`, powered via `Buck Rail 3` `12.8V -> 5.0V 5A` `25W` `16 AWG` `3A–5A` blade fuse with `100–150 mm` drip loops and `230V` AC separation) defaults to `AIS-catcher` (`jvde-github/AIS-catcher`) receiving stateless one-way UDP (`-x` / UDP input) from `Cubie A5E`.  
* **Local-Only `-N` Binding & Authority Boundary:** Any `AIS-catcher` web viewer (`-N`) is bound strictly to the local boat subnet (`10.42.0.2` / `127.0.0.1`—never exposed on untrusted or external interfaces). `AIS-catcher` is strictly a **supplemental visual aid** on `Monitor 2`—never a sole navigation or safety-of-life authority. Authoritative navigation and alerting remain with visual lookout, primary chart/CPA/TCPA/datum/MSI checks on `Monitor 1` (`OpenCPN` \+ **mandatory regional `o-charts` `oeSENC` vector charts**, `~£20–£35`/region lifetime one-off license with 1 year of updates included and no expiration), `GX1400GPS/E` / `RTL-SDR V4L` watchkeeping, and `## ... ##` / `[o ◎ ...]` alerts on the exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, `ESP32-S3`, strict `3.3V` / `3.63V` max logic).

#### 3.4 Per-Stream Staleness Watchdogs & Reference Implementation

Explicit per-stream staleness timers track each feed independently (`udp_stream_stale_flag` and `udp_ais_max_age_sec = 600` in `MarineLiteConfig`) so a healthy GNSS fix cannot mask a dead AIS or navigation/radar stream:

* **`GNSS <= 5 s` (`<= 5000 ms`):** Flags GNSS/position/COG/SOG/UTC stale if no valid fix arrives within `5 s`.  
* **`Nav/Radar <= 2 s` (`<= 2000 ms`):** Flags depth/wind/heading/IMU/radar telemetry stale if no valid update arrives within `2 s`.  
* **`AIS <= 600 s` (`<= 600000 ms`):** Flags AIS target/traffic data stale (`UDP_AIS_STALE=1`) if no valid AIS frame arrives within `600 s`, surfacing a visible `STALE FEED` status indicator.

##### A. Radxa Cubie A5E Atomic One-Way UDP NMEA Forwarder (`/usr/local/bin/ax_nmea_udp_fwd.py`)

```py
#!/usr/bin/env python3
"""Atomic, stateless one-way UDP NMEA forwarder for Radxa Cubie A5E -> Zero."""

import argparse
import socket
import sys
import time
from typing import List, Optional

MAX_DATAGRAM_BYTES = 512


def verify_nmea_checksum(line: str) -> bool:
  star = line.rfind("*")
  if star < 1 or star + 3 > len(line):
    return False
  body = line[1:star] if line[0] in ("$", "!") else line[:star]
  expected_hex = line[star + 1 : star + 3]
  try:
    expected = int(expected_hex, 16)
  except ValueError:
    return False
  acc = 0
  for ch in body.encode("ascii", errors="strict"):
    acc ^= ch
  return acc == expected


def parse_aivdm_header(sentence: str) -> Optional[tuple]:
  if not sentence.startswith("!AIVDM"):
    return None
  core = sentence.split("*", 1)[0]
  parts = core.split(",")
  if len(parts) < 7:
    return None
  try:
    total_frag = int(parts[1])
    frag_num = int(parts[2])
    seq_id = parts[3]
  except ValueError:
    return None
  return (total_frag, frag_num, seq_id)


def flush_datagrams(
    sock: socket.socket, dest: tuple, sentences: List[str]
) -> None:
  batch: List[str] = []
  batch_len = 0
  for s in sentences:
    framed = s + "\r\n"
    enc = framed.encode("ascii", errors="strict")
    if len(enc) > MAX_DATAGRAM_BYTES:
      continue
    if batch and (batch_len + len(enc) > MAX_DATAGRAM_BYTES):
      sock.sendto("".join(batch).encode("ascii"), dest)
      batch = [framed]
      batch_len = len(enc)
    else:
      batch.append(framed)
      batch_len += len(enc)
  if batch:
    sock.sendto("".join(batch).encode("ascii"), dest)


def run_forwarder(
    dest_ip: str, dest_port: int, bind_ip: str, source_path: str
) -> None:
  sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
  if bind_ip:
    sock.bind((bind_ip, 0))
  dest = (dest_ip, dest_port)

  pending_multi: dict[str, dict[int, str]] = {}
  pending_totals: dict[str, int] = {}
  pending_age: dict[str, float] = {}

  src = open(source_path, "r", encoding="ascii", errors="replace")
  try:
    while True:
      raw = src.readline()
      if not raw:
        time.sleep(0.02)
        now = time.monotonic()
        expired = [k for k, t0 in pending_age.items() if now - t0 > 3.0]
        for k in expired:
          pending_multi.pop(k, None)
          pending_totals.pop(k, None)
          pending_age.pop(k, None)
        continue

      line = raw.strip()
      if not line or len(line) > 120:
        continue
      if not line.startswith(("$", "!")):
        continue
      if not verify_nmea_checksum(line):
        continue

      meta = parse_aivdm_header(line)
      if meta is None:
        flush_datagrams(sock, dest, [line])
        continue

      total_frag, frag_num, seq_id = meta
      if total_frag <= 1:
        flush_datagrams(sock, dest, [line])
        continue

      key = f"{seq_id}:{total_frag}"
      now = time.monotonic()
      if key not in pending_multi:
        pending_multi[key] = {}
        pending_totals[key] = total_frag
      pending_multi[key][frag_num] = line
      pending_age[key] = now

      if len(pending_multi[key]) == pending_totals[key]:
        ordered = [
            pending_multi[key][i]
            for i in sorted(pending_multi[key].keys())
        ]
        pending_multi.pop(key, None)
        pending_totals.pop(key, None)
        pending_age.pop(key, None)
        flush_datagrams(sock, dest, ordered)
  finally:
    src.close()
    sock.close()


def main() -> int:
  ap = argparse.ArgumentParser()
  ap.add_argument("--dest-ip", default="10.42.0.2")
  ap.add_argument("--dest-port", type=int, default=10110)
  ap.add_argument("--bind-ip", default="10.42.0.1")
  ap.add_argument("--source", default="/run/ax-marine/nmea_out.fifo")
  args = ap.parse_args()
  run_forwarder(args.dest_ip, args.dest_port, args.bind_ip, args.source)
  return 0


if __name__ == "__main__":
  sys.exit(main())
```

##### B. `Zero` `AIS-catcher -x` Startup & Per-Stream Staleness Watchdog (`/usr/local/bin/ax_udp_staleness_watchdog.sh`)

```sh
#!/usr/bin/env bash
set -euo pipefail

UDP_BIND_IP="${1:-10.42.0.2}"
UDP_PORT="${2:-10110}"
OUT_FILE="/run/ax-marine/stream_health.env"

GNSS_MAX_AGE=5
NAV_RADAR_MAX_AGE=2
AIS_MAX_AGE=600

mkdir -p /run/ax-marine

python3 - "$UDP_BIND_IP" "$UDP_PORT" "$OUT_FILE" "$GNSS_MAX_AGE" "$NAV_RADAR_MAX_AGE" "$AIS_MAX_AGE" <<'PY'
import os
import socket
import sys
import time

bind_ip, port_s, out_file, gnss_max_s, nav_max_s, ais_max_s = sys.argv[1:]
port = int(port_s)
gnss_max = float(gnss_max_s)
nav_max = float(nav_max_s)
ais_max = float(ais_max_s)

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind((bind_ip, port))
sock.settimeout(0.5)

now = time.monotonic()
last_gnss = 0.0
last_nav = 0.0
last_ais = 0.0
last_write = 0.0

while True:
    try:
        data, _ = sock.recvfrom(1024)
        t = time.monotonic()
        for raw_line in data.decode("ascii", errors="ignore").splitlines():
            s = raw_line.strip()
            if not s:
                continue
            if s.startswith(("!AIVDM", "!AIVDO")):
                last_ais = t
            elif s.startswith(("$GPGGA", "$GNRMC", "$GPRMC", "$GNGGA")):
                last_gnss = t
            elif s.startswith(("$IIDBT", "$SDDBT", "$IIVHW", "$WIMWV", "$IIHDT", "$RA")):
                last_nav = t
    except socket.timeout:
        pass

    t = time.monotonic()
    if t - last_write >= 0.5:
        gnss_stale = 1 if (t - last_gnss) > gnss_max else 0
        nav_stale = 1 if (t - last_nav) > nav_max else 0
        ais_stale = 1 if (t - last_ais) > ais_max else 0
        any_stale = 1 if (gnss_stale or nav_stale or ais_stale) else 0
        tmp_path = out_file + ".tmp"
        with open(tmp_path, "w", encoding="ascii") as f:
            f.write(f"UDP_GNSS_STALE={gnss_stale}\n")
            f.write(f"UDP_NAV_RADAR_STALE={nav_stale}\n")
            f.write(f"UDP_AIS_STALE={ais_stale}\n")
            f.write(f"UDP_STREAM_STALE_FLAG={any_stale}\n")
            f.write(f"UDP_UPDATED_MONO_SEC={int(t)}\n")
        os.replace(tmp_path, out_file)
        last_write = t
PY
```

---

## Chapter 4: `Radxa Cubie A5E` (`V1.2`/`V1.20`), `Piccolo-2go` Marine OS & `256 GB` `NVMe` Layout

### Plain-English Walkthrough: Why the Watchkeeper Board Is Built Like a Marine Black Box

On a cruising boat, the quietest, most dependable piece of gear is often the one you rarely look at. When you are anchored in a quiet bay, beating into a brisk breeze, or settled into an offshore watch at night, you need a steady watchkeeper tracking position, traffic, radio/weather alerts, and boat sensors around the clock without burning through your battery bank or wearing out storage with constant background writes.

That job belongs to the **Radxa Cubie A5E** (`A5E 2GB-A527`), running a stripped-down **Piccolo-2go Marine** system inside its own sealed, gasketed waterproof container. Instead of running a full desktop with heavy graphics and dozens of background services, the board stays focused on low-power watchkeeping—drawing roughly 9 to 11.5 watts while keeping its root system compact (`< 140 MB` compressed) and handling temporary working memory in RAM (`1024 MB` `LZ4 ZRAM`) rather than hammering flash storage with constant small writes.

Storage and wiring discipline matter just as much on a boat as processor speed. Every flash chip has a finite write life, and a loose memory card or damp connector can cause trouble at the worst moment. That is why the `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`) is screwed down securely inside the sealed container, telemetry logs are written in batched blocks rather than dripping continuously onto the drive, the `microSD` card slot is left empty during active duty so a stray card cannot hijack boot order, and `Wi-Fi 6` is turned off via `rfkill` offshore to save power and avoid interference with local 2.4 GHz wireless gear.

Before bolting anything down permanently on an eight-year-old-or-older hull, you also check the physical board in hand against the schematic and placement map. Hardware revisions and unpopulated factory pads (`NC/` parts) can vary slightly between drawings and physical boards, and logic pins on the 40-pin header (`CON1`) are strictly 3.3-volt parts (with a 3.63-volt ceiling)—never 5-volt or 12-volt power lines. Checking those details on the bench first, feeding the unit cleanly from **Buck Rail 1** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG`, `3A–5A` blade fuse) with a `100–150 mm` drip loop and bottom cable glands, and keeping it separate from `230V` AC wiring gives you a rugged, low-draw marine watchkeeper you can trust.

---

### Full Technical Specification: `Radxa Cubie A5E` (`V1.2`/`V1.20`), `Piccolo-2go` Marine OS & `256 GB` `NVMe` Layout

#### 4.1 Role Boundaries & Dedicated Power Isolation (`Buck Rail 1`)

* **Dedicated Upstream Watchkeeper & Sensor Hub:** The `Radxa Cubie A5E` (`A5E 2GB-A527`, Allwinner `A527/T527` 8-core Arm Cortex-A55, `2 GB` LPDDR4x, `£51.63` shipped) operates as the always-on headless upstream marine watchkeeper and sensor hub (`~9–11.5 W` watchkeeping draw; `< 350 MB` active RAM), never acting as a docked entertainment or desktop display node on `Zero`.  
* **Buck Rail 1 (`12.8V -> 5.0V 5A`, `25W`):** Powered exclusively from **Buck Rail 1** fed off the `12.8V` `Fogstar Drift 12V 280Ah` house bank (`~2,867 Wh` usable at `80%` DoD, `500A` shunt) via `16 AWG` (`1.5 mm²`) wire with a `3A–5A` blade fuse at the `12.8V` busbar, mounted `< 0.5–1.0 m` from the `IP65/IP67` marine container and routed through **Bottom Gland 1** (`PG7`/`M12`) with a `100–150 mm` external drip loop and clear separation from `230V` AC and heavy `12V` runs.

#### 4.2 `V1.2` Schematic Validation & Physical `V1.20` / Placement-Map Bring-Up Checks

Cross-checking `radxa_cubie_a5e_schematic_v1.2_20250113.pdf` (`Sheet 02`–`Sheet 19`) and `radxa_cubie_a5e_components_placement_map_v1.2_20250113.pdf` against `Piccolo-2go Marine` establishes exact electrical and physical verification items:

* **Dual-PMIC Power Tree (`AXP717C` \+ `AXP323`) & `5V` Input (`Sheet 03`, `Sheet 17`, `Sheet 18`, `Sheet 19`):** `TYPEC 5V IN` feeds `DCIN_5V` (via `R17` `60R 5A` ferrite bead and `UP2` `BCT72901` path to `VBUS_5V`), `AXP717C` (`VIN1`/`VIN2`/`VIN3` \+ `AXP323` at `TWI` `0x68`/`0x6C`), and `40-pin` `CON1` pins `2 & 4` (`5V1` / `5V2` from `DCIN_5V`), while `3.3V` domains (`VCC_3V3`, `VCC-IO`, `VCC-PL`/`VCC-PM`) supply logic/GPIO lines (`CON1` pins `1, 17, 19`). All external GPIO/UART/SPI/control logic signals must remain strictly within `3.3V` (`3.63V` max—never apply `5V` or `12V` onto `3.3V` logic pins).  
* **Dual Gigabit Ethernet (`ETHERNET_1_POE` & `ETHERNET_0`, `Sheet 03`, `Sheet 12`, `Sheet 13`):** Confirms two independent `YT8531C_CA` Gigabit Ethernet PHY channels (`RGMII1` on `U13` and `RGMII0` on `U14`), supporting `eth0` (local link to `Zero` for atomic one-way UDP NMEA `!AIVDM`/`!AIVDO` and docked WoL/`WakeSync`/`AX_READY` where applicable) and `eth1` (segregated local telemetry/management/sensor subnet).  
* **Shared `PCIe 2.0 x1` \+ `USB 3.0` Switch (`UU4` `GMA340`), Storage & Boot Selection (`Sheet 03`, `Sheet 07`, `Sheet 09`, `Sheet 11`, `Sheet 14`):** `UU4` (`GMA340`) multiplexes `PCIe 2.0 x1` (`M.2` M-Key `2230` NVMe slot) and `USB 3.0` (`USB1` via `U17` `SY6280AAC`, `USB0` Type-C OTG/5V, and `USB2` on `CON1`/`USB2-DM/DP`), alongside `BOOT-SEL-ADC` (`R5`/`R8`), `eMMC` (`U8`/`UM1` `KLM8G1GETF-B041`, optional/SKU-dependent), `SPI NOR` (`U2` `NC/25Q64DWZPIG`, optional/unpopulated on some builds), and `TF Card` (`SD0` on `J3`).  
* **Mandatory Physical Hand-Inspection Before Drilling Standoffs:** Measure the physical `A5E 2GB-A527` PCB and `M2` NVMe retention/standoff in hand against `V1.20` hardware notes (`85.0 × 56.0 mm` vs. `56.04 × 65.00 mm` notes in prior drafts), check which `NC/` or optional parts (`U2`, `U11`, `OSC-32K`, `eMMC`, `R108`/`R109`) are populated on your board, and confirm `CON1` pinmuxing (`GPIO1–GPIO4`, `UART` pins `8/10`, `I2C7` pins `3/5`, `ADC_IN0` pin `28`) before attaching sensors.

#### 4.3 `Piccolo-2go` Marine OS, Watchdog, ZRAM & Offshore `rfkill` Rules

* **Lean Read-Only Rootfs & ZRAM:** Runs `< 140 MB` read-only `SquashFS zstd` root filesystem paired with `1024 MB` `LZ4 ZRAM` (`swapon -p 100 /dev/zram0`) and `< 350 MB` active RAM so watchkeeping stays fast and low-memory without flash thrashing.  
* **Hardware Watchdog & Offshore Wireless Hygiene:** Arms `/dev/watchdog` (`S01piccolo-cubie-isolate`) so a userspace hang recovers deterministically, and executes `rfkill block wifi` offshore to save `~0.5–1.0 W` and prevent `2.4 GHz` interference with local wireless/e-paper links.  
* **Strict Headless Off-Dock Rule:** Remains strictly headless during `Anchored` and `Underway` watchkeeping (`~9–11.5 W`), with any optional Cubie audio offload restricted strictly to `Docked` mode (`watermaker_active == 0 && crew_alert_active == 0`) and muting/yielding immediately on watch alerts, RO runs, or departure from `Docked`.

#### 4.4 Screwed-Down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` Layout & Empty `microSD` Rule

* **Screwed-Down `256 GB` `BC711` `NVMe` (`HFM256GD3GX013N BC`, `£19.99` Ordered):** Fastened mechanically with an `M2` screw (never relying on friction or tape alone) inside the custom gasketed `IP65/IP67` marine container (`~£12–£22` total; rejecting open-port `Radxa Metal Case 7264` at `£19.33` landed), partitioned across:  
  * Active `Piccolo-2go` Marine OS image & local rescue slot  
  * `/mnt/charts/active` (mounted read-only `ro` underway for active passage chart/route reference)  
  * `/mnt/charts/archive` (regional chart/backup repository)  
  * Batched `/mnt/telemetry-log` flight-recorder blocks (coalesced/batched writes to minimize flash wear)  
* **Empty `microSD` Slot in Active Duty (`microSD > NVMe > eMMC`):** Keep the `microSD` card slot (`J3`) **empty** during active marine duty so a forgotten or worn card cannot alter boot priority (`microSD > NVMe > eMMC`) or introduce card-slot wear/faults.

#### 4.5 Reference `Piccolo-2go` Marine Buildroot & Isolation Snippets

```
# configs/piccolo_cubie_a5e_marine_defconfig
BR2_aarch64=y
BR2_cortex_a55=y
BR2_TOOLCHAIN_BUILDROOT_GLIBC=y
BR2_KERNEL_LATEST_VERSION=n
BR2_LINUX_KERNEL=y
BR2_LINUX_KERNEL_CUSTOM_VERSION=y
BR2_LINUX_KERNEL_CUSTOM_VERSION_VALUE="6.16.12"
BR2_LINUX_KERNEL_USE_CUSTOM_CONFIG=y
BR2_LINUX_KERNEL_CUSTOM_CONFIG_FILE="board/piccolo-cubie-a5e/linux-sun55i-marine.config"
BR2_LINUX_KERNEL_DTS_SUPPORT=y
BR2_LINUX_KERNEL_INTREE_DTS_NAME="allwinner/sun55i-t527-cubie-a5e"

# Stripped headless appliance (< 140 MB SquashFS zstd, no X11/Wayland/Mesa/FBNeo)
BR2_PACKAGE_XORG7=n
BR2_PACKAGE_WAYLAND=n
BR2_PACKAGE_MESA3D=n
BR2_PACKAGE_LIBDRM=y
BR2_PACKAGE_ALSA_UTILS=y
BR2_PACKAGE_LIBUSB=y
BR2_PACKAGE_RTL_SDR=y
BR2_PACKAGE_BLUEZ5_UTILS=y
BR2_PACKAGE_ETHERWAKE=y
BR2_PACKAGE_FLAC_AX=y
BR2_PACKAGE_PICCOLO_2GO_MARINE_WAKE=y

# Read-only SquashFS rootfs + FAT32 boot + persistent ext4 storage
BR2_TARGET_ROOTFS_SQUASHFS=y
BR2_TARGET_ROOTFS_SQUASHFS4_ZSTD=y
BR2_TARGET_ROOTFS_EXT2=n
BR2_ROOTFS_OVERLAY="board/piccolo-cubie-a5e/overlay"
BR2_ROOTFS_POST_IMAGE_SCRIPT="board/piccolo-cubie-a5e/post-image.sh"
```

```sh
#!/bin/sh
# board/piccolo-cubie-a5e/overlay/etc/init.d/S01piccolo-cubie-isolate
set -eu

case "$1" in
  start)
    if [ -d /proc/irq ]; then
      for irq_dir in /proc/irq/[0-9]*; do
        [ -f "$irq_dir/smp_affinity" ] || continue
        printf "01\n" > "$irq_dir/smp_affinity" 2>/dev/null || true
      done
    fi

    for gov in /sys/devices/system/cpu/cpu[0-7]/cpufreq/scaling_governor; do
      [ -w "$gov" ] && printf "schedutil\n" > "$gov" 2>/dev/null || true
    done

    if [ -e /dev/zram0 ] && [ ! -s /sys/block/zram0/disksize ]; then
      modprobe zram 2>/dev/null || true
      if [ -w /sys/block/zram0/comp_algorithm ]; then
        printf "lz4\n" > /sys/block/zram0/comp_algorithm 2>/dev/null || true
      fi
      if [ -w /sys/block/zram0/disksize ]; then
        printf "%d\n" "$((1024 * 1024 * 1024))" > /sys/block/zram0/disksize
        mkswap /dev/zram0 >/dev/null 2>&1 || true
        swapon -p 100 /dev/zram0 2>/dev/null || true
      fi
    fi

    if command -v rfkill >/dev/null 2>&1; then
      rfkill block wifi 2>/dev/null || true
    fi

    mkdir -p /run/ax-marine
    chmod 0755 /run/ax-marine

    if [ -c /dev/watchdog ]; then
      exec 9>/dev/watchdog
    fi
    ;;

  stop)
    if [ -e /proc/self/fd/9 ]; then
      printf "V" >&9 2>/dev/null || true
      exec 9>&-
    fi
    ;;

  restart|reload)
    "$0" stop
    "$0" start
    ;;
esac
```

---

## Chapter 5: Power Architecture, Separate Buck Rails, Step-Up Efficiency & On-Demand Starlink

### Plain-English Walkthrough: Managing Every Watt and Amp-Hour on a Cruising Boat

Electricity on a cruising yacht is precious, finite, and earned the hard way. Even with a generous `12.8V` `Fogstar Drift 12V 280Ah` lithium iron phosphate battery bank (`3,584 Wh` nominal, or roughly `2,867 Wh` of practical usable energy at an `80%` depth of discharge) backed by a `250W–300W` UK solar array and a `30A` alternator charger, a boat can burn through its reserve fast if power is wasted on bad habits or inefficient conversions.

One of the easiest traps on a boat is running a `12V` to `230V` AC inverter continuously just to power small low-voltage gear. A mains inverter sits there drawing idle or tare power even when nothing heavy is plugged into it, and converting `12V` DC up to `230V` AC only to step it back down to `5V` or `57V` DC wastes energy at every stage. Instead, this design keeps DC loads on DC conversion—using high-efficiency step-down buck converters for `5V` electronics and a switched high-efficiency `12.8V -> 57V` step-up circuit only when needed.

Just as important as conversion efficiency is **keeping circuits separated so one load cannot pull another down**. A display backlight brightening for an alarm, a cabin speaker charging on a passage, or a `24V` power stage waking up should not cause voltage sag or brownouts on your watchkeeper board (`Radxa Cubie A5E`) or your display node (`Zero`). That is why the `5V` side uses **three separate `12.8V -> 5.0V 5A` (`25W`) buck rails**: one dedicated to the watchkeeper and its sensors, one dedicated to `Zero`, and one dedicated to the two `10.5"` cabin displays plus `5V` USB power or charging for your chosen cabin speaker.

The same discipline applies to **Starlink**. Leaving a Starlink Standard dish powered up continuously when you do not need internet connectivity can draw roughly `20 W` even when idle and `75–100 W` on average when active (with peaks higher in cold/snow-melt duty)—easily consuming `1,800–2,400 Wh` a day and chewing through most of a `2,867 Wh` usable battery bank before you even account for navigation, steering, or refrigeration. In this design, Starlink on its marine Mobility Mount is **strictly on-demand only**: it stays off by default and is switched on only when `Marine AI` or you explicitly request an internet session (such as pulling weather/GRIB files, checking updates, or sending/receiving messages), then powered down again once finished.

Finally, sensible marine wiring practices tie it all together: proper wire gauges and fuses right at the battery or busbar, `100–150 mm` downward drip loops so condensation or stray moisture cannot run along cables into terminals or enclosures, physical separation from `230V` AC wiring, indoor-only placement for indoor gear like the `Victron SmartSolar MPPT 100/30` solar controller and `IP20` boards, and strict `3.3V` (`3.63V` max) limits on logic pins.

---

### Full Technical Specification: Power Architecture, Separate Buck Rails, Step-Up Efficiency & On-Demand Starlink

#### 5.1 House Battery Bank, Solar, Alternator & Busbar Fusing (`12.8V` DC)

* **House Battery Bank (`Fogstar Drift 12V 280Ah` LiFePO4):** `12.8V` nominal (`3,584 Wh` nominal / `~2,867 Wh` usable at `80%` DoD; `380 × 190 × 245 mm`, `~26 kg`, M8 terminals, built-in Bluetooth BMS \+ `5 °C` heating assist; `~£549.99–£699.95` UK range), paired with a `500A` shunt and `35 mm²` main busbar feeder protected by a `100A–150A` `MRBF` fuse near the battery positive terminal. Charge strictly above `0 °C` (`32 °F`) via built-in heater/BMS controls.  
* **Solar Charging (`250W–300W` UK Array \+ `Victron SmartSolar MPPT 100/30`):** `250W–300W` UK solar array wired via `10 mm²` (`6 mm²`\+) cable with a `40A` `MIDI`/`ANL` fuse into a `Victron Energy SmartSolar MPPT 100/30` (`30A`, `100V` PV max, `12/24V`, Bluetooth; `~£87–£106` UK range; `186 × 132 × 71 mm`), respecting cold-adjusted `Voc < 100V`, `Isc <= 35A`, `>= 30–50 mm` wire bend clearance below PV/BAT terminals, `>= 25 mm` heatsink margin, and **indoor-only** mounting away from spray, bilge moisture, and heat pockets.  
* **Alternator Charging (`30A` DC-to-DC):** `30A` DC-to-DC alternator charger wired with `16 mm²` cable and a `40A` `MIDI`/`ANL` fuse to charge the `12.8V` LiFePO4 bank safely while motoring.

#### 5.2 Three Separate Synchronous `12.8V -> 5.0V 5A` (`25W`) Buck Rails

To prevent cross-load voltage sag, ground loops, or power-rail contention across watchkeeping, downstream display compute, and displays/speakers, the `5V` subsystem uses **three physically separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck converters** (`~£9.50–£10` each), each fed from the `12.8V` busbar via `16 AWG` (`1.5 mm²`) wire with a `3A–5A` blade fuse at the busbar, `100–150 mm` external drip loops, and physical separation from `230V` AC and heavy `12V` runs:

1. **Buck Rail 1 (`12.8V -> 5.0V 5A`, `25W`) — Dedicated to `Radxa Cubie A5E` \+ Watchkeeping Sensors:** Mounted `< 0.5–1.0 m` from the custom gasketed `IP65/IP67` marine container (`~£12–£22` total; rejecting open-port `Radxa Metal Case 7264` at `£19.33` landed) and routed through **Bottom Gland 1** (`PG7`/`M12`) with a `100–150 mm` drip loop to power the `Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` watchkeeping, screwed-down `256 GB` `BC711` `M.2 2230` `NVMe`, empty `microSD` in active duty, `Wi-Fi 6` `rfkill`\-blocked offshore) and watchkeeping sensors (`TOPGNSS GN-803G`, optocoupled `GX1400GPS/E` RS-422 interface, single `RTL-SDR Blog V4L`, `DFRobot SEN0599`, and `24 GHz` air radar).  
2. **Buck Rail 2 (`12.8V -> 5.0V 5A`, `25W`) — Dedicated to `Zero` Compute Node:** Isolated `5V 5A` rail (`16 AWG`, `3A–5A` blade fuse at `12.8V` busbar, `100–150 mm` drip loop) feeding `Zero` in the dry cabin so `Zero`'s runtime and `Docked Mode 3` (`3A/3B/3C`) clean `Piccolo-2go` transitions remain independent of `Cubie A5E` and display/speaker power.  
3. **Buck Rail 3 (`12.8V -> 5.0V 5A`, `25W`) — Dedicated to `2× ZSUS 10.5"` Displays \+ `5V` USB Speaker Power/Charging:** Isolated `5V 5A` rail (`16 AWG`, `3A–5A` blade fuse at `12.8V` busbar, `100–150 mm` drip loops) feeding both dry-cabin `ZSUS 10.5"` (`1920×1280`, `15:10`) monitors (`~6–8 W` night dim / `~16–18 W` alert wake) plus the `5V` USB power/charging feed for your selected **4-Tier Cabin Speaker** (`1. JBL Charge 6` if forward/central space permits; `2. Sony ULT Field 3` secured against tipping; `3. Sony Pair of XPs` `~£25` each used tied in tight space, keeping USB charging connected because they produce **no sound once the battery dies even on the `3.5 mm` jack**; or `4. Creative Pebble V2` glued/bonded securely down with inline volume control)—never drawing speaker power from `Zero` motherboard USB ports.

#### 5.3 Step-Up Power Efficiency & `24V` DC-ATX / `12.8V -> 57V` Conversion Rules

* **100% Focus on High-Efficiency Step-Up & Zero Double-Inversion Waste:** Avoid running an always-on `12V -> 230V` AC inverter for DC loads (`5V` electronics, `24V` DC-ATX/pump stages, or `57V` Starlink PoE) to eliminate inverter idle/no-load overhead and `DC -> AC -> DC` conversion losses. Select high-efficiency synchronous DC-DC step-up and buck converters with clean thermal mounting and short, properly gauged leads.  
* **`24V` Boost-Buck to Dual-Input `DC-ATX` (`RCNUN` \+ `PICO-BOX X7-ATX-500`):** Where a `24V` DC-ATX compute rail is used, feed `RCNUN 9–40V -> 24V 20A (480W) IP67` (`£46.18` shipped) via `10 AWG` (`6 mm²`) cable with a `40A–45A` `ANL`/`MIDI` fuse at the busbar, and split `14 AWG` (`2.5 mm²`) equal-length leads with verified center-positive `+24.0V` polarity (and rigid strain relief / vibration-proof termination) to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500` (`500W` DC-ATX, `£61.59`, `S3` sleep `~2.5 W`, `ErP` disabled).  
* **Dedicated Heavy/Aux Circuits:** Direct `12V` RO desalination runs on a dedicated `10 mm²` (`8 AWG`) tinned `12.8V` circuit (`35A–40A` or `30A` fuse/breaker) with freezer/fridge compressor hold (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`), and cold-chain (`65 L` freezer at `-18.0 °C` in `Eco 45W` with `>= 10–15 cm` vent clearance / `Alpicool GE50`) runs on a dedicated `4 mm²` (`2.5–4 mm²`) `10A–15A` fused circuit.

#### 5.4 Strictly On-Demand Starlink Standard (Gen 3 / V4) \+ Marine Mobility Mount

* **Never Always-On (`starlink_always_on_forbidden = 1`):** Starlink Standard (Gen 3 / V4) mounted on a marine-grade Mobility Mount (`316` stainless / marine-coated hardware sized for `26–40 ft` hull motion, heel, and vibration on `8+` year old hulls) is **never always-on**. It remains **de-energized (`0 W`) by default** and is energized **only when `Marine AI` or the operator explicitly requests an internet session** (e.g., pulling `PredictWind` / `Squid Sailing` GRIB/routing files, `o-charts` / NtM updates when docked/online, `PostgSail` log sync when a link is active without gating local alarms or watchkeeping, or explicit crew communications), then returned to off once the request completes.  
* **Switched Synchronous `12.8V -> 57V` Step-Up Path:** When activated on-demand, Starlink is powered through a dedicated fused/switched high-efficiency synchronous `12.8V -> 57V` DC-DC step-up converter rather than a `12V -> 230V` AC inverter—avoiding inverter idle/conversion losses while protecting the `~2,867 Wh` usable `Fogstar Drift 12V 280Ah` bank against continuous `~75–100 W` active / `~20 W` idle SATCOM draw (`~1,800–2,400 Wh/day` if left on continuously).  
* **RF, Moisture & Safety Boundaries:** Install `100–150 mm` drip loops on the Starlink mobility mount feed, position the dish clear of radar beams and `>= 2 m` from VHF TX antennas, keep `Wi-Fi 6` `rfkill`\-blocked on `Cubie A5E` offshore, enforce strict `3.3V` (`3.63V` max) limits on all `ESP32-S3` and `CON1` `40-pin` GPIO/UART/SPI/control lines, and keep all low-voltage runs separated from `230V` AC.

---

## Chapter 6: Enclosures, Exterior `CrowPanel 5.79"` E-Paper & `26–40 ft` Hull Layouts

### Plain-English Walkthrough: Protecting Electronics, Reading Outside & Fitting Older Hulls

On a cruising boat—especially a hull that is eight years old or older—electronics live in a much tougher physical world than a quiet study ashore. Lockers are already packed with sails, lines, fenders, cruising stores, or plumbing; older hatches, portlights, chainplates, and deck fittings can weep or sweat; warm air rises into upper spaces while dampness settles low; and a boat heels, pitches, and thumps through short chop or long swells. A box or bracket that looks fine on a workbench can fail quickly if water runs down a cable into a connector or if a heavy item tips when the boat rolls.

That is why enclosure choice and mounting discipline come right alongside circuit design. For the always-on watchkeeper (`Radxa Cubie A5E`), a custom gasketed waterproof marine container (`IP65/IP67` class, around `£12–£22` in parts) with downward-facing cable glands, `100–150 mm` downward drip loops, proper standoffs, a screwed-down `256 GB` `NVMe` drive, a heatsink/thermal pad, and desiccant is vastly safer than a bare board or an open-port metal case that lets damp air or drips right inside. Even if a metal case looks neat, open slots and unsealed seams are an invitation to salt air and condensation. Where an optional extra board (`Radxa Cubie A7S`) is added for tasks like non-submerged voyage/cabin recording or companion work, keeping it inside a matching transparent-window waterproof enclosure from the same supplier keeps the layout tidy and protected.

Outside or near a splash-prone watch spot, a black-and-white e-paper display (`CrowPanel 5.79"`) mounted on the outside face of a waterproof junction box gives you a clear, high-contrast status check at a glance without using bright backlight glare. Because it is a black-and-white screen driven by a low-power microcontroller (`ESP32-S3`) with physical buttons and a rotary dial (`Menu`, `Dial`, `Exit`), it relies on crisp big numbers, clean small labels, simple symbols, inverted or bordered boxes for urgent warnings, sanitized text so odd characters do not scramble the screen, and strict `3.3V` logic limits (`3.63V` ceiling) so high voltage never touches sensitive pins.

Inside the cabin, your two `10.5"` (`15:10`) monitors (`ZSUS 10.5"`) stay in dry locations and can be mounted flush side by side, recessed into thicker joinery, or angled slightly toward where you sit or stand on watch—whichever fits the boat's lines without blocking walkways or catching spray. And across `26–40 ft` hulls, heavier gear like your `Fogstar Drift 12V 280Ah` battery bank, power/buck/solar gear, and `30 L` Chubby Apollo water vessels belongs in dry, reasonably ventilated spaces well clear of the bilge sump, hot engine bay, or wet cockpit lockers, using two practical layout patterns (`Plan 1` for wider/modern layouts like `Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, and `Dufour 375 Grand Large`, and `Plan 2` for more traditional/compact hulls like `Contessa 32`, `Westsail 32`, and `Valiant 40`).

---

### Full Technical Specification: Enclosures, Exterior `CrowPanel 5.79"` E-Paper & `26–40 ft` Hull Layouts

#### 6.1 Custom Gasketed `IP65/IP67` Marine Container (`~£12–£22`) vs. Open-Port Metal Case Warning

* **Custom Gasketed `IP65/IP67` Marine Container (`~£12–£22` Total):** Houses the headless `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` watchkeeping) and screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`, `£19.99` ordered) inside a gasketed polycarbonate/ABS marine enclosure (`~150 × 100 × 60 mm`) using bottom-mounted cable glands (`PG7`/`M12` for power/sensors, `PG9`/`M16` for shielded Ethernet, sealed RF/SMA pass-through), `100–150 mm` external drip loops, `4 × M2.5` (`8–10 mm`) standoffs verified against physical board/standoff measurements (`V1.2` / `V1.20` check), `M2` NVMe screw, SoC heatsink \+ thermal pad, and silica-gel desiccant (keeping `microSD` empty in active duty and `Wi-Fi 6` `rfkill`\-blocked offshore).  
* **Mandatory Warning Against Open-Port `Radxa Metal Case 7264` (`£19.33` Landed):** Do **not** substitute the open-port `Radxa Metal Case 7264` (`£19.33` landed) even high inside the cabin—open side/port slots do not seal against condensation drips, salt-laden air, or heavy-weather spray on `8+` year old cruising hulls.  
* **Optional Companion Node (`Radxa Cubie A7S`, `RS504 V1.10`, `Allwinner A733`):** Where an optional secondary companion board is used (for example, `MIPI CSI` dry/non-submerged voyage/cabin recording or vision/audio companion duty), house it inside a shared transparent-window waterproof enclosure from the same supplier with `100–150 mm` drip loops and strict `3.3V` (`3.63V` max) logic isolation—never allowing optional companion duty to compromise primary `Cubie A5E` watchkeeping or `Zero` mode separation.

#### 6.2 Exterior Junction-Box `CrowPanel 5.79"` B/W E-Paper Watchkeeper (`792 × 272`, `ESP32-S3`)

* **Hardware & Mounting Envelope:** `CrowPanel 5.79"` monochrome `1-bit` B/W e-paper (`792 × 272` landscape / `272 × 792` portrait, dual `SSD1683` drivers, `ESP32-S3` 8M Flash / 8M PSRAM, physical `Dial` \+ `Menu` \+ `Exit` controls; `~£31.59` listing \+ `~£13–£30` gland/wire/mount parts), mounted on the **outside face of a waterproof junction box** near the power/watchkeeping stack in a dry/splash-protected sightline (`0–50 °C` operating envelope; never submerged or in bilge/cockpit spray; avoid leaving an unmonitored LiPo cell baking in a hot upper pocket).  
* **Electrical & Power Rules:** Powered from the `12.8V` `Fogstar Drift 12V 280Ah` house bank via a `12.8V -> 5.0V 5A` (`25W`) buck rail (`16 AWG` / `1.5 mm²`, `3A–5A` blade fuse at busbar, `100–150 mm` drip loops, `230V` AC separation) with all `ESP32-S3` GPIO/UART/SPI/control lines kept strictly within **`3.3V` (`3.63V` max—never apply `5V` or `12V` onto `3.3V` pins)**.  
* **Typography, Glyphs, B/W Polarity, Sanitization & Controls:**  
  * **Bilevel Typography:** `20–24 px` tabular/scaled primary telemetry numerals (`58.4°↑`, `13.3V 84%`, `0.4nm 6m`, `2x <2.0nm`) paired with `10–12 px` true bilevel terminal labels/rows (slashed `0`, clear `I/l/1` distinction, `>= 2 px` vertical line spacing, zero anti-aliased gray fringe).  
  * **Tight Custom Glyph Subset (`< 20` Extras):** Only needed characters and symbols (`°`, `↑`, `↓`, `→`, `~`, and compact `16×16` `1-bit` icons `▲` / `◎`) so `ESP32-S3` Flash/RAM stays lean.  
  * **B/W Urgency Polarity & Sanitization:** High-urgency collision/CPA/critical alerts render as solid inverted black blocks (`## ... ##`) or double-bordered callouts (`=`), watch-zone/caution items render as `[o ◎ ...]`, and incoming AIS/NMEA/sensor strings are sanitized before display so unmapped characters never break layout alignment.  
  * **Button Navigation (`Screens 0–4`):** `Menu` cycles `0: OVERVIEW` → `1: AIS DETAIL` → `2: HEATER & TEMP` → `3: POWER & WATER` → `4: NODES & WATCH` (or advances detail views); `Dial Up / Down` steps views or scrolls rows; `Dial Push` forces a full screen refresh (`SCREEN_UPDATE_FULL`) to clear partial-update ghosting; and `Exit / Back` returns immediately to `0: OVERVIEW`.

#### 6.3 Dual `ZSUS 10.5"` (`1920×1280`, `15:10`) Mounting Styles & `26–40 ft` Hull Layouts (`Plan 1` vs. `Plan 2`)

* **`2× ZSUS 10.5"` (`1920×1280`, `15:10`) Dry-Cabin Mounting Styles:** Both monitors remain strictly inside the dry cabin (powered on **Buck Rail 3**, `12.8V -> 5.0V 5A`, `16 AWG`, `3A–5A` fuse, `100–150 mm` drip loops, `230V` AC separation, with synchronized night auto-dimming `~6–8 W` and alert full-brightness wake `~16–18 W`):  
  * **Flush Side-by-Side:** Low-profile mount on flat dry-cabin bulkheads/fascias (`Jeanneau Sun Odyssey 35`, `Moody 35`, `Contessa 32`, `Westsail 32`), checking off-axis glare and rear cable/drip-loop clearance.  
  * **Custom Recessed Panels:** Snag-free bezel mount in thicker nav bulkheads or locker faces (`Contessa 32`, `Westsail 32`, `Valiant 40`), verifying structural backing, edge sealing, heat escape, and rear access.  
  * **Slight-Angled Cockpit-Style Pair:** Subtle inward/upward toe-in inside the dry cabin for chart-table or companionway sightlines (`Bavaria 38 Cruiser`, `Dufour 375 Grand Large`, `Valiant 40`, `Jeanneau Sun Odyssey 35` / `Moody 35`), checking companionway/walkway clearance and motion/heel fasteners.  
* **Hull Bay Plans (`Plan 1` vs. `Plan 2`) Across `26–40 ft` (`8+` Year Old) Yachts:**  
  * **Plan 1 (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`):** Places the `Fogstar Drift 12V 280Ah` battery bank (`380 × 190 × 245 mm`, `~26 kg`, `500A` shunt, `35 mm²` `100A–150A` `MRBF` feeder) and strapped `30 L` Chubby Apollo RO batch vessels (`~30 kg` full, low and central) in a dry under-settee/berth bay strictly above the bilge sump with ventilation slots, and locates the custom `IP65/IP67` `Cubie A5E` box, `Zero`, **Buck Rails 1, 2 & 3** (`16 AWG`), `GX1400GPS/E`, `JCALLY JM6 Pro` \+ selected **4-Tier Cabin Speaker** (`5V` USB power/charging on `Buck Rail 3`), and exterior junction-box `CrowPanel 5.79"` in or adjacent to the nav-station bay.  
  * **Plan 2 (`Contessa 32`, `Westsail 32`, `Valiant 40`):** Places the `Fogstar Drift 12V 280Ah` battery bank (`>= 50–100 mm` raised non-slip tray above bilge) in a protected forward/mid-cabin berth/settee compartment with passive cross-ventilation or quiet exhaust, stows Chubby batch vessels low and central with heavy ratchet strapping, and mounts the `IP65/IP67` `Cubie A5E` container, `Zero`, **Buck Rails 1, 2 & 3**, and exterior junction-box `CrowPanel 5.79"` in a dry, ventilated nav-station locker/area.  
  * **Prohibited / Avoided Zones on All Hulls:** Never mount batteries, compute/power boxes, Chubby vessels, or food stores in deep bilge/keel sumps, unvented engine compartments, or wet/sun-baked cockpit lockers/lazarettes (reserve cockpit/stern lockers for sealed sea-day rubbish stowage and external windvane runs).

---

## Chapter 7: Navigation Charts (`o-charts` `oeSENC`), Radio/SDR & 4-Tier Cabin Audio

### Plain-English Walkthrough: Reliable Charts, Listening on the Air & Practical Cabin Sound

Out on a cruising boat, navigation, weather/safety listening, and cabin audio each have very different jobs—and each fails in its own distinct way if corners are cut. You do not want your chart screen going dark or locking you out because a subscription lapsed, you do not want a radio transmission or weather broadcast missed because one receiver was tied up doing something else, and you do not want a loose speaker sliding across the cabin on a heel or going dead because an internal battery ran flat.

For charts, this design standardizes on `o-charts` (`oeSENC` vector charts) for `OpenCPN` on your primary `10.5"` cabin monitor (`Monitor 1`), with offline chart copies archived on the `256 GB` `NVMe` drive inside the `Radxa Cubie A5E` watchkeeper enclosure. Buying a regional chart pack (`~£20–£35` per region, such as the UK & Ireland, with one year of updates included) is a **one-off lifetime purchase**—your charts keep working permanently even if you skip an annual renewal, while remaining **mandatory** for your home sailing area and **strongly recommended** for every sailing region on your passage plan.

For radio and weather listening, the boat separates line-of-sight VHF/DSC traffic from medium- and high-frequency weather and safety broadcasts. A `Standard Horizon GX1400GPS/E` (`25W` / `1W` Class D DSC VHF) handles `Channel 16` and `Channel 70` DSC, feeding clean, electrically isolated DSC alert sentences (`$CDDSC` / `$CDDSE` through an optocoupled RS-422 interface) into the `Cubie A5E` watchkeeper, while a single `RTL-SDR Blog V4L` receiver (`R828S`) on its own separate MF/HF receive whip or loop antenna (`>= 2 m` away from the VHF transmit antenna, never wired into the VHF transmit coax) listens for `518/490 kHz` NAVTEX, `2182 / 2187.5 kHz` MF safety frequencies, HF Weatherfax and RTTY, and shipping/inshore forecasts.

For cabin audio, the system keeps playback clean and well-behaved without letting audio or speaker charging pull down your watchkeeper or host computer. When `flac_ax` or a media player is used, a `JCALLY JM6 Pro` USB-C DAC (protected by `/run/lock/ax-dac.lock` so audio access does not clash) feeds wired `3.5 mm` options where used, while **all four cabin speaker tiers receive their `5V` USB power or charging from `Buck Rail 3`** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG`, `3A–5A` blade fuse at the `12.8V` busbar, `100–150 mm` drip loops, `230V` AC separation)—never from `Zero` motherboard USB ports. Each speaker tier has a clear trade-off depending on your space, budget, and mounting plan: a `JBL Charge 6` is the pick of the four if you have forward/central space to stow it securely; a `Sony ULT Field 3` gives strong value and water resistance but will tip over on a roll unless secured; a `Sony Pair of XPs` (`~£25` each used) can be moved around or tied anywhere in tight quarters, but **produces no sound once its battery dies even when plugged into the `3.5 mm` jack** unless you keep `5V` USB charging connected; and a `Creative Pebble V2` (`~£22–£26`) is an inexpensive USB-powered backup with an inline volume knob that eventually wears or succumbs to dampness and must be glued or bonded down so it cannot slide or fly across the cabin.

---

### Full Technical Specification: Navigation Charts (`o-charts` `oeSENC`), Radio/SDR & 4-Tier Cabin Audio

#### 7.1 Mandatory `o-charts` (`oeSENC` Vector Charts) Policy for `OpenCPN`

* **Permanent One-Off Lifetime Licensing (`~£20–£35` per Region):** Purchase official `o-charts` (`oeSENC` encrypted vector chart sets) directly for `OpenCPN` on `Monitor 1` (`ZSUS 10.5"`, `1920×1280`, `15:10`, dry cabin) and maintain offline archive copies on the `Cubie A5E` screwed-down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` (`/mnt/charts/active` mounted read-only `ro` underway \+ `/mnt/charts/archive`). Each regional set costs roughly `~£20–£35` as a one-off purchase that includes one year of updates and **never expires or locks out** if you skip annual NtM/update renewals.  
* **Mandatory Home Region & Strongly Recommended Passage Regions:** Purchasing `o-charts` (`oeSENC`) for your home sailing region (for example, UK & Ireland) is **mandatory** before coastal or offshore departure, and purchasing regional sets for **every region you plan to sail to** is **strongly recommended** during docked planning (`DockChartSync`), checking chart age against `chart_max_age_days` (`30` days default) and cross-checking visual lookout, depth/sounder data, `WGS84` datum, and official Notices to Mariners.

#### 7.2 Two-Receiver Radio & SDR Architecture (`GX1400GPS/E` \+ `1 × RTL-SDR Blog V4L`)

* **Class D DSC VHF (`Standard Horizon GX1400GPS/E`, `25W` / `1W`):**  
  * Powered on a dedicated `12.8V` house circuit/fuse with `100–150 mm` drip loops and `230V` AC separation; UK operation requires an Ofcom Ship Radio Licence and RYA Short Range Certificate (SRC), while emergency distress remains open to anyone.  
  * Guards `Channel 16` (`156.800 MHz`) and dedicated `Channel 70` DSC (`156.525 MHz`), routing `White` (`NMEA Out +`) and `Brown` (`NMEA Out -`) at `4800` baud through an **optocoupled RS-422-to-USB adapter** (`~£10`) into the `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine, `~9–11.5 W` on `Buck Rail 1`) to parse XOR-checksummed `$CDDSC` / `$CDDSE` DSC sentences (MMSI, priority, and linked GNSS position/timestamp) without galvanic ground loops into the `5V` rail.  
  * Covers coastal/harbour channels (`Channel 13` bridge-to-bridge/VTS, HM Coastguard MSI working channels `62`, `63`, `64`, `10`, small-craft safety `Channel 67`, and marina/harbour working channels `80` / `M` / `M1`).  
* **Single `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` Upconverter, `~£30–£35`):**  
  * Hosted on `Cubie A5E` (`~1.5 W` draw on `Buck Rail 1` `5V 5A`) on its own separate MF/HF receive whip or loop antenna mounted `>= 2 m` clear of the masthead VHF transmit antenna and **never connected to the VHF transmit coax**.  
  * Receives `518 kHz` (international NAVTEX) and `490 kHz` (national coastal NAVTEX; noting French domestic `490 kHz` Niton broadcasts cease `1 Jan 2027`), `2182 / 2187.5 kHz` MF, `HF Weatherfax & RTTY` (e.g., Northwood UK `GYA`, DWD Offenbach `DDH`/`DDK`), `BBC Radio 4 Shipping Forecast` (FM/DAB; `198 kHz` LW ended June 2026), `BBC Inshore Waters Forecast`, time signals, and `EGC` / `NOAA` weather bands where in range.

#### 7.3 `JCALLY JM6 Pro` DAC & 4-Tier Cabin Speakers (`5V` USB Power/Charging on `Buck Rail 3`)

* **DAC Arbitration (`JCALLY JM6 Pro` \+ `/run/lock/ax-dac.lock`):** Uses `JCALLY JM6 Pro` (`CX31993` \+ `MAX97220`, `~£15–£22`) guarded by `ScopedDacLock` on `/run/lock/ax-dac.lock` and `SCHED_FIFO 80` alert preemption so urgent bridge/safety alerts immediately preempt routine `flac_ax` or `mpv` media playback. Keep `Cubie A5E` strictly headless off-dock (`Anchored` / `Underway`), allowing optional Cubie audio offload only when `Docked`, `watermaker_active == 0`, and `crew_alert_active == 0`, and muting/yielding immediately on watch alerts, RO runs, or departure from `Docked`.  
* **Mandatory `Buck Rail 3` Power Rule:** All four cabin speaker options draw their `5V` USB power or charging strictly from **Buck Rail 3** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG` / `1.5 mm²`, `3A–5A` blade fuse at the `12.8V` busbar, `100–150 mm` drip loops, `230V` AC separation)—**never** from `Zero` motherboard USB ports.  
* **4-Tier Cabin Speaker Selection & Physical Constraints:**  
  1. **Tier 1 — `JBL Charge 6` (`~£130–£170`, `IP68`, Bluetooth / USB-C Lossless Audio \+ USB-C Charging):** Best sound quality, output headroom, and weather sealing of the four options when you have enough **forward/central cabin space** to chock or strap it securely; charge via `5V` USB-C from `Buck Rail 3` and keep port flaps closed near spray.  
  2. **Tier 2 — `Sony ULT Field 3` (`~£130–£160`, `IP67`, Bluetooth \+ USB-C Charging):** Strong value sound and water resistance, but **will fall over on heel or in choppy seas unless mechanically secured** with a strap, chock, or cradle; charge via `5V` USB-C from `Buck Rail 3`.  
  3. **Tier 3 — `Sony Pair of XPs` (`~£50` pair used / `~£25` each used, Stereo Pair \+ `3.5 mm` AUX \+ USB Charging):** Ideal when **cabin space is tight**, as the two compact units can be **moved around or tied/looped anywhere**; fed `3.5 mm` AUX from `JCALLY JM6 Pro` (`/run/lock/ax-dac.lock`) with `5V` USB charging from `Buck Rail 3`. **Critical Battery Rule:** *Produces no sound once the internal battery dies even if plugged in via the `3.5 mm` jack*—keep `5V` USB charging connected on `Buck Rail 3` during passages.  
  4. **Tier 4 — `Creative Pebble V2` (`~£22–£26`, Cheap USB-Powered Wired Backup with Inline Volume Control):** Inexpensive `5V` USB-powered desktop-style speakers (`5V` USB from `Buck Rail 3` \+ `3.5 mm` AUX from `JCALLY JM6 Pro` \+ physical inline volume control); **will eventually succumb to marine dampness/wear** (though proven splash-tested units have lasted `6–8+` years) and **must be glued or bonded securely down** so the pods cannot slide or fly across the cabin on heel.

---

## Chapter 8: Circadian Cabin Lighting & Cold-Chain / Energy Management

### Plain-English Walkthrough: Cabin Light That Respects Night Vision and Cold Food That Plays Nice With Power

Anyone who has stood an evening or night watch on a cruising boat knows how fast harsh cabin light or a clumsy electrical load can ruin the rhythm below deck. If you go below to check a chart, boil water, or grab a hot drink at night and flood the cabin with bright, blue-heavy light, your night vision takes ages to recover when you step back into the cockpit or onto the foredeck. At the same time, bare LED strips stuck directly onto a cabin liner or bulkhead often look messy, shed heat poorly, or catch moisture and knocks.

This design handles cabin lighting cleanly with a `5 m` `12V` `IP65/IP67` `RGB+CCT` perimeter strip tucked inside an angled aluminum extrusion channel with a frosted diffuser (`~£35–£75`). The angled aluminum channel gives a neat, protected mount and helps spread heat and light evenly through the frosted cover, while adjustable color temperature and brightness—inspired by airline circadian lighting—let you keep warm, gentle tones in the evening and low-glare, night-vision-friendly levels at night without sending `230V` AC or `5V/12V` power near `3.3V` logic lines. That lighting behavior works hand-in-hand with your displays too: in `TRANSIT`, your two `10.5"` `15:10` cabin monitors dim down during quiet night watchkeeping (`~6–8 W`) and jump back to full brightness (`~16–18 W`) if a priority alert hits.

Food storage on a passage follows the same practical, low-waste logic. Rather than running a power-hungry domestic fridge continuously or trying to keep a huge load of fresh food chilled with a big power draw, the cold chain pairs a `65 L` portable compressor freezer (set to `-18.0 °C` and pre-cooled ashore on `240V` AC for `12–24` hours before leaving) or an `Alpicool GE50` (`50 L`, `ECO 45W` / `MAX 60W`) with a **zero-watt (`0 W`) unpowered coolbox (`36QT`, around `34 L`)**. Before you cast off, the freezer is chilled down on shore power, its non-vented walls are insulated with closed-cell foam (with `>= 10–15 cm` of clear air around compressor vents), and the `0 W` coolbox is packed ashore with pre-chilled Day 1 food and cold packs. From Day 2 onward, you move the next day's non-frozen rations from the freezer into the unpowered coolbox earlier in the evening so they thaw steadily into cold, ready-to-use food by midday while adding extra cold thermal mass to the box.

Crucially, **cold-chain compressors do not fight the watermaker for peak current**. When desalination is running (`~225–265 W` / `~17.6–20.7 A` @ `12.8V` on its dedicated `10 mm²` / `8 AWG` `35A–40A` circuit), compressor start-ups are held off (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`) and then restored once the run finishes. Paired with your `12.8V` `Fogstar Drift 12V 280Ah` battery bank (`~2,867 Wh` usable at `80%` DoD) and `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`), you get clear endurance numbers you can plan a real passage around.

---

### Full Technical Specification: Circadian Cabin Lighting & Cold-Chain / Energy Management

#### 8.1 Circadian Cabin Lighting (`5 m` `12V` `IP65/IP67` `RGB+CCT` Strip in Angled Aluminum Channel)

* **Hardware & Mechanical Mounting:** `5 m` `12V` `IP65/IP67` `RGB+CCT` perimeter cabin LED strip mounted inside an angled aluminum extrusion channel with a frosted diffuser (`~£35–£75` total) along dry/protected cabin perimeters on `26–40 ft` hulls (`8+` years old), with `100–150 mm` drip loops and physical separation from `230V` AC wiring and `3.3V` (`3.63V` max) logic lines.  
* **Circadian Calibration & Night-Vision Discipline:** Calibrated using airline circadian lighting principles (warmer/lower-glare evening and night profiles vs. daytime task lighting) and synchronized with `TRANSIT` display night auto-dimming (`~6–8 W`) and full-brightness alert wake (`~16–18 W`) so night vision is preserved during routine watchkeeping without masking urgent alerts.

#### 8.2 Cold-Chain Architecture (`65 L` Freezer / `Alpicool GE50` \+ `0 W` `36QT` Coolbox \+ RO Hold)

* **Active Freezer / Fridge (`65 L` Portable Freezer or `Alpicool GE50 50L`):**  
  * **`65 L` Portable Freezer:** Configured to a `-18.0 °C` target, pre-cooled ashore on `240V` AC for `12–24h` prior to departure, wrapped on non-vented external surfaces in high-density closed-cell thermal insulation (secured against heel/motion and kept clear of moisture traps), maintaining `>= 10–15 cm` unobstructed airflow clearance around compressor vents, operated in `Eco 45W` mode once pulled down with a strict `1` lid opening/day discipline, and fed from a dedicated `4 mm²` (`2.5–4 mm²`) `10A–15A` fused `12.8V` circuit.  
  * **`Alpicool GE50 50L` Option:** Supports `ECO 45W` and `MAX 60W` cooling modes on the dedicated `4 mm²` `10A–15A` fused `12.8V` circuit when selected in the cold-chain profile.  
* **Zero-Watt (`0 W`) Unpowered Coolbox (`36QT`, `~34 L`, `~66 × 37 × 37 cm`):** Sized for a `2`\-person baseline (`4` crew max), stowed low and central above the bilge sump. Pre-chilled ashore for **Day 1** rations/cold packs, and from **Day 2 onward** stocked in the evening with next-day non-"from-frozen" items transferred from the `-18.0 °C` freezer so they thaw gradually for midday readiness while contributing cold thermal mass.  
* **RO Compressor Start-Up Hold (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`):** During active `12V` RO desalination (`~225–265 W` / `~17.6–20.7 A` @ `12.8V` on its dedicated `10 mm²` / `8 AWG` `35A–40A` circuit), compressor start-ups on the `65 L` freezer / `Alpicool GE50` are inhibited (`freezer_inhibit_during_ro = 1` / `ge50_inhibit_during_ro = 1`) so starting current does not stack on top of the RO pump rail, then restored automatically when the RO run completes.

#### 8.3 CPU/GPU Power States, Solar Yield & Endurance Matrix (`~2,867 Wh` Usable @ `80%` DoD)

* **Compute & GPU Power Governance:**  
  * `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, screwed-down `256 GB` `BC711` `M.2 2230` `NVMe`, empty `microSD` in active duty, `Wi-Fi 6` `rfkill`\-blocked offshore) draws `~9–11.5 W` on **Buck Rail 1** (`12.8V -> 5.0V 5A`, `25W`, `16 AWG`, `3A–5A` blade fuse).  
  * Marine/appliance compute (`Intel Core i5-7500` primary CPU; `i5-8600K` and `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2; `1 TB` PCIe 3.0 x4 NVMe) and ashore dev/bench (`ASRock Z370 / i5-9600K`, `32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`) cap off-grid mapplotting (`P05` / `AutomatedP8` \+ `UHD 630` KMS/DRM \+ `QSV`), support `S3` sleep (`~2.5 W` with `102B` WoL \+ `40B` `WakeSync` \+ `AX_READY`), and block off-grid `P0` sleep consolidation unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.  
  * Starlink Standard (Gen 3 / V4) on a marine mobility mount remains **strictly on-demand only** (`0 W` when off; energized only when `Marine AI` or you request internet via switched synchronous `12.8V -> 57V` step-up).  
* **`250W–300W` UK Solar Yield (`Victron SmartSolar MPPT 100/30`):** At `~2.55–3.40 Wh/W/day` effective UK yield (`~2.98` typical), `250W` solar yields `~638–850 Wh/day` (`~744 Wh/day` typical) and `300W` solar yields `~765–1,020 Wh/day` (`~893 Wh/day` typical), supporting the `~560–800 Wh/day` (`~675 Wh/day` typical) quiet offshore cold-chain \+ watchkeeping \+ amortized RO baseline.

| Operating Scenario | Active Hardware, Cooling & Display States | Net DC Load / Daily Energy | Endurance (`~2,867 Wh` Usable @ `80%` DoD) |
| :---- | :---- | :---- | :---- |
| **1\. Long Offshore — Quiet Watch \+ `0 W` Wind Vane** | `0 W` `316L` Hebridean windvane \+ `Cubie A5E` (`Piccolo-2go` Marine, `Buck Rail 1`) \+ `1 × RTL-SDR V4L` \+ `GN-803G` \+ opto `GX1400GPS/E` \+ sensors (`Zero` & `Buck Rails 2/3` in sleep/low-power) | `~9–11.5 W` (`~216–276 Wh/day`) | `~249–319 hrs` (`~10.4–13.3 days`) |
| **2\. Docked — Quiet Berth Watch** | `Cubie A5E` \+ `V4L` (`Buck Rail 1`) \+ exterior junction-box `CrowPanel 5.79"` B/W e-paper (`3.3V` / `3.63V` max) \+ dimmed/standby cabin displays (`Zero` idle/sleep) | `~12–15 W` (`~288–360 Wh/day`) | `~191–239 hrs` (`~8.0–10.0 days`) |
| **3\. Underway (`TRANSIT`) — Both `10.5"` Monitors Dimmed** | `0 W` windvane \+ `Cubie A5E` \+ `V4L` (`Buck Rail 1`) \+ `Zero` (`Buck Rail 2`) driving `Monitor 1` (`OpenCPN` \+ **mandatory `o-charts` `oeSENC`**) & `Monitor 2` (`AIS-catcher -x` / `Mode 2`) dimmed (`Buck Rail 3`) \+ circadian LEDs | `~24–34 W` (`~576–816 Wh/day`) | `~84–119 hrs` (`~3.5–5.0 days`) |
| **4\. Underway (`TRANSIT`) — Both `10.5"` Bright/Alert \+ Media** | `Buck Rail 1` (`Cubie` \+ `V4L`) \+ `Buck Rail 2` (`Zero` \+ `JM6 Pro`) \+ `Buck Rail 3` (`Monitor 1` & `Monitor 2` bright/alert \+ `5V` USB speaker power/charging for `Charge 6` / `ULT Field 3` / `Sony XPs` / `Pebble V2`) | `~34–48 W` (`~816–1,152 Wh/day`) | `~60–84 hrs` (`~2.5–3.5 days`) |
| **5\. `Docked Mode 3` — Clean `Piccolo-2go` (`3A/3B/3C`)** | `Buck Rail 2` (`Zero` booted into clean `Piccolo-2go` with zero marine daemons, Un-Tiled Single-Focus Rule) \+ `Buck Rail 3` (`10.5"` display \+ `5V` speaker power) \+ `Buck Rail 1` (`Cubie A5E` standalone watchkeeping) | `~22–38 W` (`~528–912 Wh/day`) | `~75–130 hrs` (`~3.1–5.4 days`) |
| **6\. Quiet Offshore Watch \+ `65 L` Freezer (`Eco 45W`) \+ `0 W` `36QT` Coolbox \+ Amortized RO** | `~260–410 Wh/day` (`~330 Wh` typical) cooling \+ `~216–276 Wh/day` `Cubie` \+ `~84–114 Wh/day` amortized `2`\-crew RO (`15 L` / `2.5 days`) | `~560–800 Wh/day` (`~675 Wh/day` typical) | `~3.6–5.1 days` (`~4.25 days` typical; `250W` solar `~638–850 Wh/day`, `300W` solar `~765–1,020 Wh/day`) |

---

## Chapter 9: `0 W` `316L` Hebridean Wind Vane (`Qty 2` Spares) & `Pypilot` Autopilot

### Plain-English Walkthrough: Steering Long Miles for Zero Watts and Knowing When Electric Pilot Steps In

Out on an ocean passage or a multi-day coastal run, steering is one of the biggest hidden drains on a cruising boat's battery bank if you rely solely on an electric autopilot. An electric drive pushing a rudder or wheel against quartering seas, gusty wind shifts, or a lively stern wave works hard hour after hour—eating amp-hours day and night while putting mechanical wear on drive motors, clutches, and mountings. On a sailing yacht with a `Fogstar Drift 12V 280Ah` battery bank (`~2,867 Wh` usable at `80%` DoD) and `250W–300W` UK solar, saving steering power out at sea leaves far more energy for watchkeeping, charts, weather broadcasts, cold food, and occasional watermaking.

That is why primary passage steering out at sea uses a **zero-watt (`0 W`) `316L` Hebridean windvane**—a mechanical servo-pendulum self-steering rig built with marine `316L` stainless steel and an American White Oak blade and frame, with a lightweight air vane (`~450 g` class) that reads the apparent wind and uses water flow over the servo/pendulum blade to steer through the main rudder without drawing a single watt from the batteries. Because it is a mechanical linkage exposed to salt water, UV, chafe, and heavy weather, smart seamanship means carrying **two complete sets (`Qty 2`) of upfront wear-and-break spares**—control lines, pendulum/servo blades, pivot bushes/sleeves and pins, brackets/plates, air vanes, and quick-release tiller/wheel fittings and shackles—so a snapped line or worn bush offshore is a quick swap rather than a crisis.

At the same time, a windvane is not a cure-all for every situation. A windvane steers to the wind rather than a compass course or GPS waypoint, loses authority in very light or dead-calm air when motoring, and is less convenient when maneuvering in tight harbor approaches or crowded traffic lanes. That is where **`Pypilot`** comes in as a complementary electronic autopilot—used when the windvane is disengaged or stowed (`windvane_active == 0`), such as motoring, light wind, or close-quarters handling.

To keep steering safe and predictable, two golden rules govern how they work together:

1. **They never fight each other or engage by surprise:** `Pypilot` starts in `StandbyAtBoot` (`0` at boot) so it never kicks in automatically on startup, and it stays **mutually exclusive** with `windvane_active` so electric steering cannot pull against an engaged windvane or take charge without clear arming and fresh sensor data (`GNSS <= 5 s`, `Nav/IMU <= 2 s`, `WGS84` datum verified).  
2. **Remote or unverified commands cannot move the helm:** Unauthenticated remote `MQTT` commands (`port 1883` / `SSL: No`), ambiguous two-state switch traps across reboots, and advisory/counterfactual `Mode 1` REM ideas (`FromRemDream` / `AdvisoryOnly = 1`) are strictly blocked from actuating steering hardware.

---

### Full Technical Specification: `0 W` `316L` Hebridean Wind Vane (`Qty 2` Spares) & `Pypilot` Autopilot

#### 9.1 `0 W` DIY Laser-Cut `316L` (`1.4404`) Hebridean Wind Vane (`Qty 2` Spares)

* **Mechanical Architecture & Cost (`~£420–£580` Total vs. `£5,000–£7,000` New Hydrovane):**  
  * Servo-pendulum self-steering assembly fabricated using laser-cut `316L` (`1.4404`) marine stainless steel brackets/plates (`~£180–£280`), American White Oak blade and frame (`~£120–£150`), and marine hardware/fittings (`~£120–£150`), steering through the vessel's main rudder across `26–40 ft` cruising yachts (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`, including `8+` year old hulls) with `600–1000 mm` transom freeboard clearance and a lightweight `~450 g` air vane.  
  * Draws **`0 W` continuous electrical power**, preserving the `~2,867 Wh` usable (`80%` DoD) `Fogstar Drift 12V 280Ah` house bank during multi-day passages.  
* **Mandatory `Qty 2` Upfront Wear & Break Spares (`windvane_qty2_spares_ordered = 1`):**  
  * Order **Quantity 2 (`Qty 2`)** upfront spares for high-stress, chafe, or break items before departure: control lines, pendulum/servo blades, pivot bushes/sleeves and pins, brackets/plates, air vanes, and quick-release tiller/wheel fittings and shackles.

#### 9.2 `Pypilot` Autopilot Mutual Exclusion, Boot Safety & Command Lockdown

* **Mutual Exclusion With `windvane_active`:** `Pypilot` and the `0 W` `316L` Hebridean windvane are strictly mutually exclusive (`windvane_active != 0` keeps `Pypilot` out of active helm control; `Pypilot` steering is permitted only when `windvane_active == 0`, `allow_pypilot_steering != 0`, and `steering_state == SteeringState::Armed`).  
* **Fail-Safe Startup & Arming Invariants:**  
  * `Pypilot` initializes in **`StandbyAtBoot`** (`0` at boot; `steering_state = SteeringState::StandbyAtBoot`, `allow_nmea0183_out = 0`, `allow_nmea2000_tx_pgn = 0`, `allow_pypilot_steering = 0`, `send_initial_state_on_boot = 0`) and **never auto-engages on boot** or suffers two-state switch ambiguity across reboots, while keeping an immediate physical/hardware disengage path available.  
  * Requires explicit transition to `SteeringState::Armed` plus verified sensor freshness (`GNSS <= 5 s` / `<= 5000 ms`, `Nav/IMU <= 2 s` / `<= 2000 ms`, `AIS <= 600 s` / `<= 600000 ms`), `WGS84` datum verification (`wgs84_datum_ok == 1`), and calibrated IMU validity (`AccelBiasValid`, `LevelAlignValid`, `Compass2dValid`, plus `Compass3dValid` / `HeadingOffsetSet` as configured, with physical clearance from magnets, current-carrying cables, and ferrous/steel masses).  
* **Strict Prohibition of Unauthenticated Remote `MQTT` & `Mode 1` REM Actuation:**  
  * Blocks unauthenticated remote `MQTT` commands (`port 1883` / `SSL: No`, `allow_unauth_mqtt_cmd = 0`) and blocks `Mode 1` REM counterfactual/advisory outputs (`FromRemDream` / `AdvisoryOnly = 1`, `allow_rem_actuation = 0`) from actuating steering, relays, or bus writes; external/phone views remain strictly read-only.  
* **Watchkeeper & Rail Boundary:** `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` on dedicated **Buck Rail 1** `12.8V -> 5.0V 5A` `25W` `16 AWG` `3A–5A` blade fuse with `100–150 mm` drip loops and `3.3V` / `3.63V` max logic limit) stays strictly headless off-dock (`Anchored` / `Underway`), with `Zero` (`TRANSIT` dual `10.5"` `15:10` monitors on **Buck Rail 2 / Rail 3** with **mandatory `o-charts` `oeSENC`** and **on-demand-only Starlink** via `12.8V -> 57V` step-up) downstream.

#### 9.3 C++20 Steering & Mutual Exclusion Guard Reference (`MarineLiteConfig`)

```c
enum class SteeringState : uint8_t {
  StandbyAtBoot = 0,
  Disarmed      = 1,
  Armed         = 2
};

inline bool can_engage_pypilot(const MarineLiteConfig& cfg, bool gnss_fresh, bool nav_imu_fresh) noexcept {
  return (cfg.windvane_active == 0u) &&
         (cfg.allow_pypilot_steering != 0u) &&
         (cfg.steering_state == static_cast<uint8_t>(SteeringState::Armed)) &&
         (cfg.wgs84_datum_ok != 0u) &&
         gnss_fresh &&
         nav_imu_fresh;
}
```

---

## Chapter 10: Water Filtration, `0 W` Foot-Pump & `12V`/`24V` RO Watermaker (`2-Cubby 60L`)

### Plain-English Walkthrough: Making Safe, Good-Tasting Water Without Paying Yacht-Broker Prices

Fresh water on a cruising boat is a lifeline, and how you get it depends heavily on whether you are hopping between coastal marinas and anchorages or heading offshore out of reach of dock hoses. Near shore, you can fill up at marinas, catch rainwater cleanly with a first-flush diverter where appropriate, and polish your tank or tap water with straightforward `10"` sediment and activated-carbon filtration for under `£100` to clear out marina chlorine, old tank taste, or grit. Once you head offshore, however, relying on dock fills runs out, and a tiny manual ditch-bag hand pump pushing `50–60 bar` for `2–8 L/hr` is strictly an emergency backup—not a realistic way to make daily drinking water for a crew.

At the same time, marine reverse osmosis (RO) desalination does not have to cost thousands of pounds for a closed factory skid. By assembling proven, serviceable industrial and marine components—a dedicated sea intake (`1/2"` seacock, `500 µm` strainer, and a high anti-syphon loop more than `300–450 mm` above the heeled waterline), an optional **zero-watt (`0 W`) manual foot pump** that can stage warm seawater into `Chubby 1` (`30 L`) so cold seawater warms toward cabin temperature before desalination, a boost pump, `20 µm` and `5 µm` pre-filters, a `10 psi` low-pressure cut-off switch, a high-pressure pump (`Pumptec 107SS`), a `950–1,000 psi` relief valve, a `1,000 psi` `FRP` pressure vessel with a `Dow FilmTec` seawater membrane (`SW30-2521` or compact `14"` `SW30-2514`), pressure gauge and needle valve, TDS and flow meters, batch storage in **two `30 L` Chubby Apollo vessels (`60 L` total)**, and a **post-tank `10"` carbon taste filter**—you get reliable batch desalination at a fraction of commercial marine prices.

Storing product water in **two `30 L` Chubby Apollo batch tanks (`60 L` total)** is the recommended baseline for most `26–40 ft` cruising setups. Filling one `30 L` tank at a time at vented `0 bar` pressure and dispensing cleanly at `0.3–1.0 bar` via a floating dip tube gives you built-in tank failover if one vessel has a seal or valve issue, keeps heavy water weights (`~30 kg` full each) low and central where they help trim and stability, and lets you pace runs around your `Fogstar Drift 12V 280Ah` battery bank (`~2,867 Wh` usable at `80%` DoD) and `250W–300W` UK solar array (`Victron SmartSolar MPPT 100/30`), while holding off fridge/freezer compressor starts during active RO pumping. A single `30 L` Chubby is a practical option for tighter lockers or smaller crews/shorter trips, whereas piping RO directly into the main boat tank without Chubby batch isolation is not recommended because it makes isolating fresh permeate and keeping batch control harder.

Finally, membrane care and electrical/step-up safety are non-negotiable. After every RO run, you flush with carbon-filtered fresh water for `3–5` minutes so chlorine never damages the membrane, and if the unit sits idle for more than about seven days, you pickle it with sodium metabisulfite. And if you use a `12V -> 24V` step-up converter rather than a direct `12V` motor circuit, you must pick **isolated vs. non-isolated** properly for your hull and engine wiring: non-isolated converters share a common negative and only fit standard negative-ground GRP hulls with an isolated motor frame/brushes, whereas **steel or aluminium hulls, positively-grounded engines, or floating/insulated-return systems require an isolated DC-DC converter** to prevent stray-current corrosion or ground faults.

---

### Full Technical Specification: Water Filtration, `0 W` Foot-Pump & `12V`/`24V` RO Watermaker (`2-Cubby 60L`)

#### 10.1 Coastal Filtration vs. Offshore RO Desalination

* **Coastal & Marina Filtration (`< £100`):** Uses standard `10"` (`1/2"` BSP) sediment and coconut-shell activated-carbon block/taste cartridges (plus rainwater collection with a first-flush diverter where available) for coastal/marina cruising—removing chlorine, particulates, and tank/tap odours without needing high-pressure desalination hardware.  
* **Offshore Batch RO Desalination (Avoiding `£2,000–£12,000+` / `$2,400–$15,000+` Commercial Markups & Ditch-Bag Hand Pumps):** Avoids expensive proprietary marine watermakers and avoids relying on `2–8 L/hr` `50–60 bar` manual ditch-bag pumps for primary daily water production; uses a modular marine/industrial RO build (`~£1,558–£1,609` incl. UK VAT, post-tank taste filter, and spares for the recommended `2-Cubby 60L` `21"` `SW30-2521` configuration; `~£1,482–£1,533` for `1-Cubby 30L` with `21"` `SW30-2521`, or `~£1,440–£1,490` with `14"` `SW30-2514`).

#### 10.2 Batch Tank Hierarchy (`2 × Chubby Apollo 30L = 60 L` Recommended vs. `1 × 30 L` Option vs. Option 3 Not Recommended)

* **Recommended — `2 × Chubby Apollo 30L = 60 L` (`~£151.90` for two `30 L` vessels; `~56–60 L` usable fill):**  
  * Provides two `30 L` `BPA`\-free `PET` pressure vessels (`~30 kg` full each) for **tank failover redundancy** (if one vessel has a seal/post leak or fatigue, the second remains isolated and usable), **easier low-and-central locker chocking/strapping** above the bilge sump compared to a single tall/long `80 × 37 × 37 cm` (`800 mm`) `60 L` vessel, sequential `0 bar` vented filling, and `0.3–1.0 bar` (`5–15 psi`) floating-dip-tube dispensing.  
* **Smaller-Boat / Smaller-Crew Option — `1 × Chubby Apollo 30L = 30 L`:** Suitable for tighter lockers (`Contessa 32`, `Westsail 32`, `Moody 35`, `Jeanneau Sun Odyssey 35`) or solo/couple/shorter passages, paired with `2.5" × 21"` `SW30-2521` or compact `2.5" × 14"` `SW30-2514` (`6–12 L/hr` nominal warm; cold `10–15 °C` UK/North Atlantic water reduces membrane output by `~25–35%` relative to `25 °C`).  
* **Not Recommended — Option 3 (Direct 12V RO to Main Boat Tank Without Chubby Apollo):** Avoids dedicated Chubby batch isolation and floating-dip-tube dispense control, risking blending off-spec permeate or older tank water.

#### 10.3 Complete Hydraulic Flow, Instrumentation, Flush & Pickling Protocol

* **Below-Waterline & Anti-Syphon Plumbing:** Use `1/2"` (`13 mm`) reinforced marine `PVC` secured with **double `316` stainless hose clamps** below waterline. Where a `0 W` manual foot-pump warm-feed stage is used, route `1/2"` seacock → `500 µm` strainer → **anti-syphon loop `> 300–450 mm` above heeled waterline** → check valve / vented overflow sight bottle or drip tray into **`Chubby 1` (`30 L` warm seawater staging tank)** to warm toward cabin ambient before feeding `12V` RO into **`Chubby 2` (`30 L` fresh batch tank)** (holding off freezer/fridge compressor starts via `freezer_inhibit_during_ro` / `ge50_inhibit_during_ro` during active RO pumping).  
* **Feed, Pre-Filtration, High-Pressure & Membrane Chain:**  
  * `1/2"` `BSP` 3-way L-port valve selecting raw feed vs. `10"` carbon-filtered freshwater flush supply  
  * `SEAFLO 51` `15 LPM` (`4 GPM`) `12V` boost pump (`10A` breaker/fuse)  
  * `10"` `20 µm` \+ `5 µm` sediment pre-filter housings  
  * `10 psi` (`0.7 bar`) low-pressure cut-off switch on tee  
  * `Pumptec 107SS` (`.105` cam, `316SS` head, `1/4"` `FNPT`, mounted horizontally or head-down on rubber anti-vibration bobbins)  
  * `316SS` `950–1,000 psi` pressure relief valve (`PRV`)  
  * `>= 60 cm` `1/4"` `316SS` braided `PTFE` pulsation damper hose  
  * `2.5" × 21"` `1,000 psi` `FRP` pressure vessel \+ `Dow FilmTec SW30-2521` membrane (`~99.4%` salt rejection, product `< 500 ppm` / typically `150–350 ppm` `TDS`; or `2.5" × 14"` `SW30-2514` for `6–12 L/hr` warm)  
  * `316SS` `NPT`\-to-`BSP` adapters, `0–100 bar` (`0–1,500 psi`) `316SS` glycerine pressure gauge (targeting `800–850 psi` / `55–58 bar` brine pressure; never exceeding `1,000 psi`), and `316SS` needle valve (`PANAM` or `Genebre Art 2225` `6,000 psi`)  
  * `HM Digital DM-2` dual inline `TDS` meter \+ `LZM-6T` `3–30 L/hr` water-scale flowmeter \+ 3-way sample/tank diverter into `Chubby 2` (`0 bar` vented fill; `0.3–1.0 bar` floating-dip-tube dispense)  
  * **Post-Tank Taste Filter:** `10"` coconut-shell activated-carbon taste filter (`~£25–£45`) downstream of batch/tank storage for crisp galley drinking water.  
* **Post-Run Flush & Storage Preservation:** Run a **`3–5` minute carbon-filtered freshwater flush** after every desalination run (chlorine damages thin-film composite RO membranes), and apply **food-grade sodium metabisulfite pickling/preservation** whenever the RO system sits idle for more than `~7` days.

#### 10.4 Power Circuit & Isolated vs. Non-Isolated `12V -> 24V` Step-Up Converter Rules

* **Dedicated Circuit & Conversion Efficiency:** Wire the watermaker on a dedicated `10 mm²` (`8 AWG`) tinned `12.8V` circuit (`35A–40A` or `30A` fuse/breaker; `~225–265 W` / `~17.6–20.7 A` @ `12.8V`) with `100–150 mm` drip loops and `230V` AC separation, keeping `Cubie A5E` (`Piccolo-2go` Marine, `< 140 MB` `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` RAM, `~9–11.5 W` on dedicated `Buck Rail 1`, screwed-down `256 GB` `BC711` `M.2 2230` `NVMe`, empty `microSD`, `Wi-Fi 6` `rfkill`\-blocked offshore) and `Zero` (`TRANSIT` dual `10.5"` `15:10` monitors on `Buck Rail 2 / Rail 3` with **mandatory `o-charts` `oeSENC`** and **on-demand-only Starlink**) isolated from high-current pump transients.  
* **Non-Isolated vs. Isolated `12V -> 24V` Step-Up Converter Rule:**  
  * **Non-Isolated Step-Up (`XWST 12V->24V 15A 360W IP67` \+ `24V 30A` relay switched by `10 psi` cut-off):** Shares a common negative conductor between input and output; safe **only** on standard negative-ground `GRP` hulls where the pump motor brushes/frame remain electrically isolated from engine block, keel, and bonding/ground loops.  
  * **Isolated Step-Up Required (`Victron Orion-Tr 12/24-15A` Isolated):** **Mandatory** on **steel or aluminium hulls**, **positively-grounded engines** (such as some older British diesels), or **floating/insulated-return systems** to prevent stray-current galvanic corrosion or ground faults.

---

## Chapter 11: AI Marine Management, Charts/Subscriptions, `OpenPlotter` Guardrails & Docked Provisioning

### Plain-English Walkthrough: Smart Summaries, How Charts & Subscriptions Work on the Boat, Scheduled Wakes and Docked Provisioning

Out on a cruising yacht—especially on a hull that is eight years old or older—technology earns its keep when it behaves like a quiet, disciplined shipmate rather than a chatty gadget demanding attention every few minutes. When you are lying at anchor in a quiet bay or beating offshore on a multi-day passage, you do not want a heavy computer waking up at random intervals just to spin fans, burn amp-hours out of your battery bank, or ask for an internet link while you are trying to keep a clean watch or get proper rest. Instead, the assistant and marine management layer works around crisp summaries, strict freshness checks, and deliberate wake windows.

One of the biggest practical headaches for any cruising skipper is **how charts, maps, weather files, and subscriptions behave when you are offline or between internet links**. Commercial marine gear often ties chart usability to ongoing subscriptions or cloud accounts, or leaves you guessing whether a chart or weather forecast is fresh or out of date. This system takes a clear, practical middle path:

* **Permanent Regional Vector Charts (`o-charts` `oeSENC`):** For `OpenCPN` on your primary `10.5"` cabin chartplotter monitor (`Monitor 1`), regional `o-charts` (`oeSENC`) vector chart sets cost roughly `~£20–£35` per region as a **one-off lifetime purchase** with one year of updates included. Crucially, **they never expire or lock you out if you skip an annual renewal**—your purchased vector charts stay permanently usable offline on the boat, while optional updates keep hydrographic corrections and Notices to Mariners current. Buying your home sailing region is mandatory before departure, and picking up regional sets for every area on your passage plan while docked online is strongly recommended.  
* **Offline-First Maps, GRIBs & Subscriptions Without Cloud Lock-In:** Out at sea, `Wi-Fi 6` is turned off (`rfkill`\-blocked) on the `Radxa Cubie A5E` watchkeeper to save power and avoid `2.4 GHz` interference, and **Starlink Standard (Gen 3 / V4)** on its marine mobility mount is **strictly on-demand only**—never left running continuously (`0 W` when off; energized only when `Marine AI` or you explicitly request an internet session). Because you are not relying on a live internet connection mid-passage to draw maps or route around weather, you pull `PredictWind` or `Squid Sailing` GRIB and routing files and refresh chart/NtM updates while docked or connected ahead of departure so your passage plan is already sitting locally aboard. External cloud or log sync services (such as `PostgSail` or weather/web services) only sync when a link is actually active, and they are never allowed to gate local safety alarms or watchkeeping. Meanwhile, any phone connected to the local boat network is strictly a **read-only** viewer for `Signal K` or `AvNav`—never a remote steering or control handle.

When a heavier computer goes into low-power `S3` sleep (`~2.5 W`) to save electricity—either tied up alongside or sailing under the zero-watt `316L` Hebridean windvane—the `Radxa Cubie A5E` stays awake in its custom gasketed `IP65/IP67` enclosure (`~9–11.5 W` on dedicated `Buck Rail 1`), listening to `GX1400GPS/E` VHF/DSC alerts, AIS, `518/490 kHz` NAVTEX and HF weather broadcasts via the single `RTL-SDR Blog V4L`, and debounced hull/bilge/IoT sensors. If an urgent alert arrives, it can wake the heavier node immediately. If a scheduled forecast, NAVTEX window, or weatherfax/RTTY broadcast is coming up—using a coastal vs. offshore profile that switches automatically at `25 nm` from the UK coast—the system wakes `90` seconds early (`next_broadcast_epoch - 90 s`) so hardware, radios, and audio have time to settle cleanly, using a coordinated sequence (`wakealarm`, `102B` WoL, `40B` `WakeSync`, and `AX_READY`) rather than blind guesswork.

Finally, while you are still **docked** before departure, provisioning is handled as deliberate seamanship rather than last-minute guesswork. You calculate crew-days with a `25%–30%` buffer (`30%` default) for weather delays or longer passages, budget drinking water at `3.0 L` per person per day in temperate UK waters (`3.5 L` in tropical waters) while saving fresh water by using seawater for dishwashing and boiling where appropriate, stow heavy and dense items low and central above the bilge sump, prepare vacuum-sealed `Day 1–3` rough-sea batch meals ahead of time, keep bananas separate from ethylene-sensitive produce, strip cardboard boxes ashore, mark tins with waterproof marker, pad glass against motion, and set up sealed sea-day rubbish stowage.

---

### Full Technical Specification: AI Marine Management, Charts/Subscriptions, `OpenPlotter` Guardrails & Docked Provisioning

#### 11.1 Deterministic `Mode 4` (`2:3:1`) & `Mode 1` (`1:1:4`) Digests & Freshness Rules

* **Read-Only Digests Across Modes:** `Mode 4` (`ax.mode=marine`, `2:3:1` physical core isolation) ingests, normalizes, validates, timestamps, and buckets vessel navigation, `GX1400GPS/E` DSC (`$CDDSC`/`$CDDSE` via optocoupled RS-422 `4800` baud), single `RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX and HF Weatherfax/RTTY on a separate MF/HF receive whip/loop `>= 2 m` from VHF TX), AIS (`!AIVDM`/`!AIVDO` atomic one-way UDP into `AIS-catcher -x` on `Zero`), power, and IoT telemetry into structured read-only digests exposed to `Mode 1` (`ax.mode=ai`, `1:1:4` isolation). Advisory/counterfactual `Mode 1` REM outputs (`ProvenanceFlags::FromRemDream` / `AdvisoryOnly = 1`) and unauthenticated remote commands are strictly barred from actuating steering, relays, or bus writes.  
* **Mandatory Freshness, Datum & IMU Invariants:**  
  * `GNSS <= 5 s` (`<= 5000 ms`, stepping down from `10 Hz` to `1 Hz` in low-power watchkeeping when appropriate)  
  * `Nav/IMU/Depth/Wind/Radar <= 2 s` (`<= 2000 ms`), with `ICM-20948` / `MPU-9250` / `MPU-9255` IMUs requiring `AccelBiasValid`, `LevelAlignValid`, and `Compass2dValid` (plus `Compass3dValid` / `HeadingOffsetSet` as configured, and physical clearance from magnets, current-carrying wires, and steel/iron)  
  * `AIS <= 600 s` (`<= 600000 ms` freshness; `> 600000 ms` marked stale)  
  * `14400 s` (`4 h`) `MSI` bucket freshness (`Mayday > Pan-Pan > Sécurité > NAVAREA/WZ > Forecast/VTS`), `WGS84` datum verification (`wgs84_datum_ok == 1`), `HDOP`/`PDOP` and obstruction flags, waypoint bearing/distance/`TTW`/`ETA`, and `UnverifiedMissingData` tide status when tides are unverified.

#### 11.2 How Charts, Maps, Subscriptions & Offline/Online Transitions Operate in the Boat Environment

* **Permanent One-Off Lifetime `o-charts` (`oeSENC` Vector Charts) \+ NVMe Archive:**  
  * Official `o-charts` (`oeSENC` encrypted vector chart sets) for `OpenCPN` on `Monitor 1` (`ZSUS 10.5"`, `1920×1280`, `15:10`, dry cabin) are purchased as a **one-off lifetime license per region** (`~£20–£35`/region, e.g., UK & Ireland, with one year of updates included). Unlike subscription-locked commercial chart formats, **`o-charts` (`oeSENC`) never expire or stop working if annual update renewals are skipped**—purchased charts remain usable offline permanently, while annual renewals remain optional for ongoing hydrographic/NtM updates.  
  * Buying `o-charts` (`oeSENC`) for your home sailing region is **mandatory** before departure, and purchasing regional sets for **every region you plan to sail to** is **strongly recommended** during docked planning (`chart_sync_on_dock_web`). Offline chart bundles are mirrored onto the `Radxa Cubie A5E`'s screwed-down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` (`/mnt/charts/active` mounted read-only `ro` underway \+ `/mnt/charts/archive`), with chart update currency tracked against `chart_max_age_days` (`30` days default) without disabling chart rendering if offline.  
* **Offline-First Operation, `rfkill` & On-Demand-Only Starlink:**  
  * On the `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` on dedicated **Buck Rail 1** `12.8V -> 5.0V 5A` `25W` `16 AWG` `3A–5A` blade fuse with `100–150 mm` drip loops and `microSD` empty in active duty), **`Wi-Fi 6` is `rfkill`\-blocked offshore** (`cubie_wifi_rfkill_offshore = 1`) to save `~0.5–1.0 W` and prevent `2.4 GHz` interference.  
  * **Starlink Standard (Gen 3 / V4)** on a marine mobility mount (`316` stainless / marine-coated hardware, `100–150 mm` drip loops, clear of radar and `>= 2 m` from VHF TX) is **strictly on-demand only** (`starlink_always_on_forbidden = 1`): `0 W` / de-energized by default, energized **only** when `Marine AI` or the operator explicitly requests an internet session via the switched synchronous `12.8V -> 57V` step-up rail (never via an always-on `12V -> 230V` AC inverter), and de-energized again once complete.  
  * **Pre-Passage GRIBs (`PredictWind` / `Squid Sailing`) & `PostgSail` Sync:** Download `PredictWind` and `Squid Sailing` GRIB weather and passage routing files while docked or connected ahead of departure so navigation and weather routing remain self-contained offline at sea. Sync `PostgSail` voyage logs and external weather/web data only when a link is active, and **never allow cloud/network connectivity to gate local safety alarms or watchkeeping**.

#### 11.3 Schedule-Aligned Broadcast Wakes (`next_broadcast_epoch - 90 s` \+ RTC \+ WoL \+ `WakeSync` \+ `AX_READY`)

* **Two-Path Wake Contract From `S3` Sleep (`~2.5 W`):** When the marine/appliance compute node (`Intel Core i5-7500` primary CPU; `i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2, `1 TB` PCIe 3.0 x4 NVMe) or ashore `ASRock Z370 / i5-9600K + GTX 980 Ti` dev/bench rig sleeps in `S3` (`~2.5 W`, `ErP` disabled), wake transitions into `P8` watchkeeping occur strictly via:  
  1. **Unscheduled Signal Reception (Immediate WoL via `Cubie A5E`):** `Cubie A5E` continuously guards `GX1400GPS/E` Ch `16` / Ch `70` DSC (`$CDDSC`/`$CDDSE`), AIS, `518/490 kHz` NAVTEX via the single `RTL-SDR Blog V4L`, and sensors, sending a `102`\-byte (`102B`) WoL magic packet over `eth0` immediately on distress, urgency, gale (`Sécurité`), or proximity alerts.  
  2. **Expected Scheduled Broadcast Window (`next_broadcast_epoch - 90 s`):** Evaluates the active `PassageProfile` (`CoastalUk` vs. `Offshore`, auto-switching at `25 nm` from the UK coast) across scheduled broadcasts (`BBC Radio 4 Shipping Forecast` at `00:48, 05:20, 12:01, 17:54` FM/DAB—noting `198 kHz` LW ended June 2026; `BBC Inshore Waters` at `00:48` R4 FM / `05:35` R3 FM; `HM Coastguard VHF MSI` Ch `62, 63, 64, 10` with Ch `16` announcement; `518/490 kHz` NAVTEX—noting French domestic `490 kHz` Niton broadcasts cease `1 Jan 2027`; and `HF Weatherfax & RTTY` such as Northwood UK `GYA` / DWD Offenbach `DDH`/`DDK`), flushes `CRC32C` WAL (`sync`) before `S3`, programs `/sys/class/rtc/rtc0/wakealarm` for `next_broadcast_epoch - 90 s`, sends a `40`\-byte (`40B`) `AxScheduledWakeSyncFrame` over `eth0`, and waits for `AX_READY` on `eth0` after resume before handing off to `Cores 2–4` (`0x1C`) and `Core 0` (`0x01`).

#### 11.4 `OpenPlotter` & `Signal K` Guardrails

* **Keep `Piccolo-2go` Marine & `Zero` Mode Locks Intact:** Do not replace `< 140 MB` `SquashFS zstd` `Piccolo-2go` Marine or weaken `Zero`'s boot/init separation between `TRANSIT` (dual `ZSUS 10.5"` `1920×1280` `15:10` monitors on **Buck Rails 2 & 3**; `Monitor 1` `OpenCPN` \+ **mandatory `o-charts` `oeSENC`**; `Monitor 2` `AIS-catcher -x` default / `Mode 2` / single-app `mpv` or `flac_ax`, games/desktop locked) and `Docked Mode 3` (`3A/3B/3C` clean `Piccolo-2go` boot with `zero marine daemons` under the **Un-Tiled Single-Focus Rule**).  
* **Active CAN, Persistent Aliases, Local `Signal K` & Read-Only Views:** Use active CAN interfaces (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`) rather than the discontinued `OpenMarine CAN USB Stick`, bind serial/CAN devices via persistent `udev` aliases, bind `Signal K` locally (`127.0.0.1` \+ authentication and runtime plugin lockdown with IoB/external MQTT off by default offline), block unauthenticated remote `MQTT` (`port 1883` / `SSL: No`), default credentials, GPIO *Send initial state* traps, and ambiguous two-state switch auto-engagement, and keep any outside phone view strictly **read-only** with zero control, steering, bus write, or archive/recovery commands.

#### 11.5 Docked AI Provisioning Playbook (`VesselMotionState::Docked` Only)

* **Buffered Crew-Day & Water Calculations (`25%–30%` Buffer):** Computes `compute_buffered_crew_days()` with a `25%–30%` buffer (`30%` default) over `crew_count * planned_passage_days`, and calculates potable water via `compute_required_water_litres()` at **`3.0 L/person/day` temperate (UK)** or **`3.5 L/person/day` tropical**, paired with seawater conservation (`seawater_galley_conserve_on = 1` for dishwashing/boiling where safe), `2-Cubby Apollo 60L` (`1-Cubby 30L` option; Option 3 direct to main tank not recommended) RO batch desalination (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`), and `65 L` freezer (`-18.0 °C`, `Eco 45W`, `>= 10–15 cm` vent clearance) / `0 W` `36QT` unpowered coolbox (`Day 1` shore pack / `Day 2+` evening-to-midday defrost transfer).  
* **Stowage, Galley Prep & Waste Discipline:** Maps stores low and central (`Item`, `Quantity`, `Expiry/Priority`, `Locker ID`) above the bilge sump; prepares `Day 1–3` vacuum-sealed rough-sea batch meals; separates bananas from ethylene-sensitive produce; strips cardboard boxes ashore; marks tins with waterproof/indelible marker after de-labeling/protecting; cushions glass against motion; and stows sealed sea-day rubbish securely.

#### 11.6 C++20 Provisioning & Water Buffer Helpers (`MarineLiteConfig`)

```c
inline uint32_t compute_buffered_crew_days(const MarineLiteConfig& cfg) noexcept {
  const uint32_t base = static_cast<uint32_t>(cfg.crew_count) *
                        static_cast<uint32_t>(cfg.planned_passage_days);
  const uint8_t buf = (cfg.provisioning_buffer_pct < 25u) ? 25u : cfg.provisioning_buffer_pct;
  return static_cast<uint32_t>(
      std::ceil(static_cast<double>(base) * (1.0 + (static_cast<double>(buf) / 100.0))));
}

inline float compute_required_water_litres(const MarineLiteConfig& cfg) noexcept {
  const float daily = (cfg.tropical_climate_flag != 0u) ? 3.5f : 3.0f;
  return static_cast<float>(compute_buffered_crew_days(cfg)) * daily;
}
```

---

## Chapter 12: C++20 Reference Schema, Scripts, Appendices A–F & Build/Sea-Trial Checklists

### Plain-English Walkthrough: Turning the Whole Marine Plan Into Code, Reference Notes and Sea-Trial Checks

After working through how the boat's computers, displays, radios, power rails, windvane steering, watermaker, cold chain, and passage routines fit together, the last step is turning those design decisions into concrete, repeatable building blocks. When you are putting real wires, fuses, enclosures, hoses, and scripts together on a 26-to-40-foot boat—especially an eight-year-old-or-older hull where every inch and every amp-hour counts—memory helps, but clear reference code, small focused scripts, concise backup notes, and a proper checklist before sea trials are what keep small mistakes from turning into headaches.

In software, a compact, fixed-layout configuration structure (`MarineLiteConfig`, locked to 48 bytes) acts like a clean manifest for the boat's operating rules: whether one-way traffic updates are active, whether both 10.5-inch monitors are running underway or `Zero` is booted into a clean docked mode, which cabin speaker tier is fitted, whether the windvane or electric autopilot is in play, whether a watermaker run is holding off fridge/freezer compressor starts, and how crew-day and water buffers are calculated. Keeping that layout exact and predictable prevents accidental drift between settings and runtime behavior.

Alongside the code schema, small standalone helper scripts handle the repetitive plumbing on the boat—such as sending complete, checksummed one-way UDP messages from the `Radxa Cubie A5E` watchkeeper without getting stuck waiting for replies, checking whether incoming streams have gone stale, or managing scheduled wake windows cleanly when a heavier node sleeps (`S3`). Six focused appendices (`Appendices A–F`) keep the essential hardware, layout, shore-rig, provisioning, watermaker, and waterproof-enclosure rules right at hand without bloating the main chapters.

Finally, a disciplined bench-and-sea-trial checklist ties everything together before you head out on a real passage. Testing separate `5V` buck rails, checking `3.3V` logic limits and `230V` AC separation, verifying drip loops and waterproof seals, confirming official `o-charts` vector charts and one-way traffic/staleness alerts, checking speaker mounting and power feeds, testing windvane/autopilot separation and RO compressor holds, and running a calm shakedown before offshore miles gives you confidence that every piece works together when the boat is moving.

---

### Full Technical Specification: C++20 Reference Schema, Scripts, Appendices A–F & Build/Sea-Trial Checklists

#### 12.1 C++20 Reference Schema (`include/capsule_marine_lite_spec.hpp` — Exact 48-Byte Layout)

```c
#pragma once

#include <array>
#include <cmath>
#include <cstdint>

namespace ax::capsule::marine::lite_spec {

enum class PrimaryComputeCpu : uint8_t {
  IntelCoreI5_7500_Primary = 0,
  IntelCoreI5_8600K_Alt     = 1,
  IntelCoreI5_9600K_Alt     = 2
};

enum class StarlinkActivationPolicy : uint8_t {
  OnDemandOnly_OffByDefault = 0,
  Disabled                  = 1
};

enum class VesselMotionState : uint8_t {
  Docked   = 0,
  Anchored = 1,
  Underway = 2
};

enum class ZeroBootMode : uint8_t {
  MarineTransitDualMonitor = 0,
  DockedMode3CleanP2Go     = 1
};

enum class Monitor2TransitView : uint8_t {
  Mode1ExclusiveAisCatcher = 0,
  Mode2InstAisRadarWeather = 1,
  TransitSingleAppMovies   = 2,
  TransitSingleAppMusic    = 3
};

enum class DockedMode3SubView : uint8_t {
  Docked3AP2GoAndGenXEngines = 0,
  Docked3BCleanAudioVideo    = 1,
  Docked3CCleanLightDesktop  = 2
};

enum class CabinSpeakerProfile : uint8_t {
  Tier1_JblCharge6_FwdCentralSpace = 0,
  Tier2_SonyUltField3_MustSecure   = 1,
  Tier3_SonyPairOfXps_Used25Each   = 2,
  Tier4_CreativePebbleV2_Glued     = 3
};

enum class AlertPriorityTier : uint8_t {
  None               = 0,
  AdvisoryWeatherMsi = 1,
  WatchZoneCaution   = 2,
  CollisionCpaOrIoT  = 3,
  DistressDscMayday  = 4
};

enum Docked3AEngineMask : uint8_t {
  EngineP2GoCore   = 1u << 0,
  EngineRmg        = 1u << 1,
  EngineBlastEm    = 1u << 2,
  EngineCannonball = 1u << 3,
  EngineEDuke32    = 1u << 4,
  EngineFrontier   = 1u << 5,
  EngineFlycast    = 1u << 6
};

constexpr uint8_t kDefaultDocked3AEngineMask =
    EngineP2GoCore | EngineRmg | EngineBlastEm | EngineCannonball |
    EngineEDuke32 | EngineFrontier | EngineFlycast;

enum class SteeringState : uint8_t {
  StandbyAtBoot = 0,
  Disarmed      = 1,
  Armed         = 2
};

enum class WaterBatchMode : uint8_t {
  TwoCubby60LRec       = 0,
  OneCubby30LCompact   = 1,
  MainTankNoCubbyAvoid = 2
};

struct alignas(8) MarineLiteConfig {
  uint8_t one_way_udp_ais_enabled      = 1;
  uint8_t dual_monitor_active_transit  = 1;
  uint8_t untiled_single_focus_docked  = 1;
  uint8_t zero_clean_p2go_when_docked  = 1;
  uint8_t games_locked_in_transit      = 1;
  uint8_t docked_3a_engine_mask        = kDefaultDocked3AEngineMask;
  uint8_t monitor_dim_when_idle        = 1;
  uint8_t separate_5v_buck_rails_count = 3;
  uint8_t logic_3v3_strict_boundary    = 1;
  uint8_t cubie_microsd_empty_active   = 1;
  uint8_t cubie_wifi_rfkill_offshore   = 1;
  uint8_t vhf_dsc_opto_nmea_on         = 1;
  uint8_t single_v4l_mf_hf_on          = 1;
  uint8_t windvane_active              = 0;
  uint8_t allow_pypilot_steering       = 0;
  uint8_t steering_state               = static_cast<uint8_t>(SteeringState::StandbyAtBoot);
  uint8_t wgs84_datum_ok               = 1;
  uint8_t alpicool_ge50_enabled        = 0;
  uint8_t ge50_inhibit_during_ro       = 1;
  uint8_t watermaker_active            = 0;
  uint8_t tank_taste_filter_installed  = 1;
  uint8_t water_batch_mode             = static_cast<uint8_t>(WaterBatchMode::TwoCubby60LRec);
  uint8_t chubby_apollo_count          = 2;
  uint8_t provisioning_buffer_pct      = 30;
  uint8_t tropical_climate_flag        = 0;
  uint8_t crew_count                   = 2;
  uint8_t udp_stream_stale_flag        = 0;
  uint8_t ocharts_home_region_licensed = 1;
  uint16_t planned_passage_days        = 5;
  uint16_t chart_max_age_days          = 30;
  uint16_t battery_nominal_ah          = 280;
  uint16_t udp_ais_max_age_sec         = 600;
  VesselMotionState motion_state       = VesselMotionState::Docked;
  ZeroBootMode zero_boot_mode          = ZeroBootMode::DockedMode3CleanP2Go;
  Monitor2TransitView mon2_transit     = Monitor2TransitView::Mode1ExclusiveAisCatcher;
  DockedMode3SubView docked3_view      = DockedMode3SubView::Docked3AP2GoAndGenXEngines;
  AlertPriorityTier active_alert_tier  = AlertPriorityTier::None;
  CabinSpeakerProfile speaker_profile  = CabinSpeakerProfile::Tier1_JblCharge6_FwdCentralSpace;
  PrimaryComputeCpu primary_cpu        = PrimaryComputeCpu::IntelCoreI5_7500_Primary;
  uint8_t starlink_always_on_forbidden = 1;
  uint8_t starlink_active_requested    = 0;
  uint8_t stepup_high_eff_enforced     = 1;
  uint8_t ocharts_purchased_regions    = 1;
  uint8_t pad1[1]{};
};
static_assert(sizeof(MarineLiteConfig) == 48);

inline bool can_energize_starlink(const MarineLiteConfig& cfg) noexcept {
  return (cfg.starlink_always_on_forbidden != 0) &&
         (cfg.starlink_active_requested != 0) &&
         (cfg.stepup_high_eff_enforced != 0);
}

inline uint32_t compute_buffered_crew_days(const MarineLiteConfig& cfg) noexcept {
  const uint32_t base = static_cast<uint32_t>(cfg.crew_count) *
                        static_cast<uint32_t>(cfg.planned_passage_days);
  const uint8_t buf = (cfg.provisioning_buffer_pct < 25u) ? 25u : cfg.provisioning_buffer_pct;
  return static_cast<uint32_t>(
      std::ceil(static_cast<double>(base) * (1.0 + (static_cast<double>(buf) / 100.0))));
}

inline float compute_required_water_litres(const MarineLiteConfig& cfg) noexcept {
  const float daily = (cfg.tropical_climate_flag != 0u) ? 3.5f : 3.0f;
  return static_cast<float>(compute_buffered_crew_days(cfg)) * daily;
}

} // namespace ax::capsule::marine::lite_spec
```

#### 12.2 Reference Watchkeeping, UDP & Wake Scripts

* **Atomic One-Way UDP NMEA Forwarder (`Cubie A5E` → `Zero`):** Emits complete, XOR-checksummed, `\r\n`\-terminated NMEA sentences (`!AIVDM` / `!AIVDO`, `<= 512` bytes per datagram, never splitting multi-part `!AIVDM` fragments across packets) over local UDP (`10.42.0.1` → `10.42.0.2:10110`) without waiting on return handshakes.  
* **Per-Stream Staleness Watchdog (`Zero`):** Monitors `GNSS <= 5 s`, `Nav/Radar <= 2 s`, and `AIS <= 600 s`, writing `/run/ax-marine/stream_health.env` (`UDP_GNSS_STALE`, `UDP_NAV_RADAR_STALE`, `UDP_AIS_STALE`, `UDP_STREAM_STALE_FLAG`) so stale streams surface visibly.  
* **Schedule-Aligned Broadcast Wake & RTC Helper (`/usr/local/bin/ax_arm_broadcast_wake.sh`):**

```sh
#!/usr/bin/env bash
set -euo pipefail

# Arms /sys/class/rtc/rtc0/wakealarm for (next_broadcast_epoch - 90)
# after flushing pending WAL buffers to storage.
NEXT_BROADCAST_EPOCH="${1:?usage: ax_arm_broadcast_wake.sh <next_broadcast_epoch_sec>}"
WAKE_TARGET_EPOCH=$(( NEXT_BROADCAST_EPOCH - 90 ))
NOW_EPOCH="$(date -u +%s)"

if [ "$WAKE_TARGET_EPOCH" -le "$NOW_EPOCH" ]; then
  echo "Wake target is within or before 90s lock/settle margin; skipping S3 sleep." >&2
  exit 1
fi

sync
printf "0\n" > /sys/class/rtc/rtc0/wakealarm
printf "%s\n" "$WAKE_TARGET_EPOCH" > /sys/class/rtc/rtc0/wakealarm
echo "Armed RTC wakealarm at epoch ${WAKE_TARGET_EPOCH} (90s before ${NEXT_BROADCAST_EPOCH})."
```

#### 12.3 Appendices A–F Reference Summary

* **Appendix A — Custom Gasketed `IP65/IP67` Marine Container (`~£12–£22`) & `Piccolo-2go` Marine OS:** Gasketed polycarbonate/ABS enclosure (`~150 × 100 × 60 mm`), bottom cable glands (`PG7`/`M12` power/sensors, `PG9`/`M16` shielded Ethernet), `100–150 mm` drip loops, `4 × M2.5` (`8–10 mm`) standoffs verified against physical `A5E 2GB-A527` (`V1.2`/`V1.20`) measurements, screwed-down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` (`HFM256GD3GX013N BC`, `£19.99` ordered) holding OS/rescue \+ `/mnt/charts/active` (`ro` underway) \+ `/mnt/charts/archive` \+ batched `/mnt/telemetry-log`, `microSD` empty in active duty (`microSD > NVMe > eMMC`), `Wi-Fi 6` `rfkill`\-blocked offshore, `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM (`~9–11.5 W` on dedicated **Buck Rail 1**), and optional `Cubie A7S` (`RS504 V1.10`) in a shared transparent-window waterproof enclosure from the same supplier.  
* **Appendix B — `26–40 ft` Hull Bay Layouts (`Plan 1` vs. `Plan 2`, Hulls `8+` Years Old):** `Plan 1` (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`) and `Plan 2` (`Contessa 32`, `Westsail 32`, `Valiant 40`), keeping `Fogstar Drift 12V 280Ah` (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt, `35 mm²` `100A–150A` `MRBF`) and strapped `30 L` Chubby Apollo vessels (`~30 kg` full) low, central, dry, and ventilated above the bilge sump, while avoiding deep bilge sumps, wet/sun-baked cockpit lockers, and hot engine bays.  
* **Appendix C — Marine/Appliance Compute (`i5-7500` Primary / `i5-8600K` & `i5-9600K` Alternatives on `ASRock H370M-ITX/ac`), Ashore `Z370 / i5-9600K + GTX 980 Ti` Dev Rig & Step-Up/Buck Policy:** `H370M-ITX/ac` (`170 × 170 mm`, `DDR4-2666`, dual Intel GbE `I219V` \+ `I211AT`, dual xHCI via H370 PCH \+ `ASMedia ASM3142`, `2A/24W` water-pump PWM header, `45W` PL1 / `65W` PL2 EFI caps, `<= 47 mm` cooler, `1 TB` PCIe 3.0 x4 NVMe in Ultra M.2); ashore `Z370 / i5-9600K` (`32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`); `10 AWG` (`40A–45A`) into `RCNUN 9–40V -> 24V 20A IP67` with `14 AWG` split to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500`; `P05` off-grid mapplotting cap; `P0` consolidation gated on `Docked + external_power_receiving == 1`; and **on-demand-only Starlink Standard (Gen 3 / V4)** on a marine mobility mount via switched synchronous `12.8V -> 57V` step-up (`0 W` when off).  
* **Appendix D — Docked AI Provisioning Playbook (`VesselMotionState::Docked` Only):** `25%–30%` buffer (`compute_buffered_crew_days()`), `3.0 L/person/day` temperate / `3.5 L` tropical (`compute_required_water_litres()`) \+ seawater conservation (`seawater_galley_conserve_on = 1`), low-and-central stowage ledger (`Item`, `Quantity`, `Expiry/Priority`, `Locker ID`), `Day 1–3` vacuum-sealed rough-sea batch meals, banana ethylene separation, cardboard stripping ashore, waterproof tin marking, glass cushioning, and sealed sea-day rubbish stowage.  
* **Appendix E — `2-Cubby Apollo 60L` (`1-Cubby 30L` Option; Option 3 Not Recommended) RO Desalination & Taste Filter:** `1/2"` (`13 mm`) marine PVC with double `316` stainless clamps below waterline, `0 W` manual foot-pump warm feed (`1/2"` seacock \+ `500 µm` strainer \+ anti-syphon loop `> 300–450 mm` above heeled waterline \+ check/vented overflow into `Chubby 1` → `12V` RO → `Chubby 2`), `SEAFLO 51` \+ `20 µm`/`5 µm` \+ `10 psi` cut-off \+ `Pumptec 107SS` \+ `950–1,000 psi` relief \+ `>= 60 cm` `316SS` braided `PTFE` hose \+ `2.5" × 21"` `1,000 psi` `FRP` \+ `Dow FilmTec SW30-2521` (or `14"` `SW30-2514`), `DM-2` TDS \+ `LZM-6T` flowmeter, `2 × Chubby Apollo 30L = 60 L` recommended batch (`1 × 30 L` option; Option 3 direct to main tank not recommended) \+ post-tank `10"` carbon taste filter (`~£25–£45`), `3–5 min` carbon-filtered flush \+ sodium metabisulfite pickling if idle `> ~7` days, dedicated `10 mm²` (`8 AWG`, `35A–40A`) circuit with RO compressor hold (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`), and non-isolated (`XWST 12V->24V 15A 360W IP67` \+ `24V 30A` relay) vs. isolated (`Victron Orion-Tr 12/24-15A` Isolated) converter rules.  
* **Appendix F — Mandatory Enclosure Warning (`IP65/IP67` Container `~£12–£22` vs. Open-Port `Radxa Metal Case 7264` `£19.33` Landed):** Rejects the open-port `Radxa Metal Case 7264` (`£19.33` landed) even high inside the cabin in favor of the custom gasketed `IP65/IP67` marine container with bottom glands and `100–150 mm` drip loops.

#### 12.4 Build & Sea-Trial Verification Checklists

* **Pre-Build & Bench Bring-Up Checklist:**  
  - [ ] Inspect physical `A5E 2GB-A527` (`V1.2`/`V1.20`), `M2` NVMe screw/standoff, and `NC/` pads; keep `microSD` slot empty in active duty (`microSD > NVMe > eMMC`) and `Wi-Fi 6` `rfkill`\-blocked offshore.  
  - [ ] Verify strict `3.3V` (`3.63V` max) limits on all `ESP32-S3` (`CrowPanel 5.79"`) and `CON1` `40-pin` GPIO/UART/SPI/control lines; confirm physical separation from `230V` AC and `100–150 mm` drip loops on all cable entries.  
  - [ ] Wire and fuse **Buck Rail 1 (`Cubie A5E` \+ sensors)**, **Buck Rail 2 (`Zero`)**, and **Buck Rail 3 (`2× ZSUS 10.5"` `15:10` dry-cabin displays \+ `5V` USB speaker power/charging)** as three separate `12.8V -> 5.0V 5A` (`25W`) rails on `16 AWG` (`1.5 mm²`) with `3A–5A` blade fuses at the `12.8V` busbar (`Fogstar Drift 12V 280Ah`, `~2,867 Wh` usable @ `80%` DoD, `500A` shunt, `35 mm²` `100A–150A` `MRBF` feeder).  
  - [ ] Verify switched synchronous `12.8V -> 57V` step-up rail for **on-demand-only Starlink Standard (Gen 3 / V4)** on a marine mobility mount (`0 W` when off; energized only when `Marine AI` or operator requests internet) and confirm no always-on `12V -> 230V` AC inverter for DC loads.  
  - [ ] Purchase and install **mandatory `o-charts` (`oeSENC` vector charts)** (`~£20–£35`/region lifetime one-off license, 1 yr updates included, never expire) for your home region (and planned passage regions) in `OpenCPN` (`Monitor 1`), plus offline NVMe mirror copies.  
* **Harbor & Sea-Trial Verification Checklist:**  
  - [ ] Verify atomic one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512` bytes, `\r\n`\-terminated, XOR-checksummed, no return handshake) into `AIS-catcher -x` on `Zero`, local-only `-N` binding, and per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`).  
  - [ ] Verify `TRANSIT` dual `10.5"` `15:10` dry-cabin operation (`Monitor 1` chartplotter \+ `Monitor 2` `AIS-catcher -x` / `Mode 2` / single-app `mpv` or `flac_ax`, with games/desktop locked out) and `Docked Mode 3` (`3A/3B/3C`) clean `Piccolo-2go` boot (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule**, plus exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, `Menu`/`Dial`/`Exit`, `## ... ##` / `[o ◎ ...]`, string sanitization) and synchronized night auto-dimming (`~6–8 W`) / alert wake (`~16–18 W`) / `JCALLY JM6 Pro` (`/run/lock/ax-dac.lock`) audio preemption.  
  - [ ] Confirm selected **4-Tier Cabin Speaker** (`1. Charge 6`, `2. ULT Field 3` secured against tipping, `3. Sony XPs` `~£25` ea used tied in tight space with `5V` USB charging kept connected because they produce **no sound once battery dies even on `3.5 mm` jack**, or `4. Pebble V2` glued down with inline volume control) is powered/charged on **Buck Rail 3**, and test `5 m` `12V` `IP65/IP67` `RGB+CCT` circadian cabin LEDs (`~£35–£75`).

---

## Conclusion

### Plain-English Walkthrough: Bringing It All Together for Real Cruising

Stepping back from the individual circuits, enclosures, scripts, water lines, and checklists, the heart of `Piccolo-AX Marine-Lite` is a simple, practical promise: **your boat's systems should serve you reliably out at sea and at anchor without asking you to pay commercial luxury markups, burn through batteries on pointless idle loads, or wrestle with fragile, tangled gear.**

On a 26-to-40-foot cruising boat—especially one whose hull has already seen eight or more seasons of salt, sun, dampness, and crew life—every design choice is a trade-off. By giving watchkeeping a dedicated, low-power board inside a properly sealed waterproof box with proper drip loops and clean storage habits, keeping the display computer focused on clear underway navigation when moving and clean single-focus leisure when docked, separating power rails and avoiding wasteful always-on AC inverters or always-on satellite dishes, backing up electric steering with a zero-watt windvane and spares, and pacing water and cold food around real energy and locker limits, the whole boat works with calmer, steadier habits.

Nothing here is meant to replace good seamanship, a sharp visual lookout, sound maintenance, or checking weather and charts with your own eyes. Instead, the electronics, power, steering, and water systems are set up to back up your judgment quietly in the background—easy to understand, sensible to wire and maintain, and built to stay useful for years to come.

---

### Technical Closing Summary: Core Design Invariants Preserved Across the Manual

* **Bounded Compute & Watchkeeping Roles:** `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` inside a custom gasketed `IP65/IP67` marine container `~£12–£22` with bottom glands, `100–150 mm` drip loops, screwed-down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` SSD `HFM256GD3GX013N BC` at `£19.99`, `microSD` empty in active duty per `microSD > NVMe > eMMC`, and `Wi-Fi 6` `rfkill`\-blocked offshore) handles continuous headless watchkeeping; `Zero` acts strictly as a downstream display/media/docked-leisure consumer; `Intel Core i5-7500` primary (`i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2, `1 TB` PCIe 3.0 x4 NVMe) handles marine/docked/AI compute; and your `ASRock Z370 / i5-9600K` (`32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`) remains strictly ashore for development/bench work (`S3` `~2.5 W`, `102B` WoL \+ `40B` `WakeSync` \+ `AX_READY`, `P05` off-grid mapplotting cap, `P0` consolidation gated on `Docked + external_power_receiving == 1`).  
* **Deterministic Forwarding, Dual Displays & Docked Mode 3:** Atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512` bytes, no return handshake) feeds `AIS-catcher -x` on `Zero` with local-only `-N` binding and per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`). Both dry-cabin `ZSUS 10.5"` (`1920×1280`, `15:10`) monitors run in `TRANSIT` (`Monitor 1` `OpenCPN` \+ **mandatory `o-charts` `oeSENC`**; `Monitor 2` `AIS-catcher -x` default / `Mode 2` / single-app `mpv` or `flac_ax`, games/desktop locked), while `Docked Mode 3` (`3A/3B/3C`) boots clean `Piccolo-2go` (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule**, alongside exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, dual `SSD1683`, `ESP32-S3`, `3.3V` / `3.63V` max logic, `10–12 px` / `20–24 px` bilevel typography, `< 20` custom glyphs, `## ... ##` / `[o ◎ ...]` B/W urgency polarity, string sanitization, and `Menu` / `Dial` / `Exit` across Screens `0–4`).  
* **Power Rails, Step-Up Efficiency & On-Demand Starlink:** `Fogstar Drift 12V 280Ah` (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt, `35 mm²` `100A–150A` `MRBF`), `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`), `30A` alternator DC-DC, **three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck rails** (`16 AWG`, `3A–5A` blade fuses, `100–150 mm` drip loops, `230V` AC separation) for `Cubie` (`Rail 1`), `Zero` (`Rail 2`), and `10.5"` panels \+ `5V` USB speaker power/charging (`Rail 3`), `10 AWG` / `14 AWG` `VIN1+VIN2` `24V` DC-ATX (`RCNUN` \+ `PICO-BOX X7-ATX-500`), and **on-demand-only Starlink Standard (Gen 3 / V4)** on a marine mobility mount via switched synchronous `12.8V -> 57V` step-up (`0 W` when off).  
* **Subsystems & Seamanship:** Mandatory `o-charts` (`oeSENC` vector charts, `~£20–£35`/region lifetime one-off license, 1 yr updates included, never expire); `GX1400GPS/E` (`$CDDSC`/`$CDDSE` via optocoupled RS-422 `4800` baud; Ofcom Ship Radio Licence \+ RYA SRC) \+ `1 × RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX & HF Weatherfax/RTTY on separate MF/HF whip/loop `>= 2 m` from VHF TX); `JCALLY JM6 Pro` (`/run/lock/ax-dac.lock`) \+ **4-Tier Cabin Speakers** (`1. Charge 6`, `2. ULT Field 3` secured, `3. Sony XPs` `~£25` ea used tied in tight space with no sound once battery dies even on `3.5 mm` jack, `4. Pebble V2` glued down); `5 m` `12V` `IP65/IP67` `RGB+CCT` circadian cabin strip; `0 W` `316L` Hebridean windvane (`Qty 2` spares) mutually exclusive with `Pypilot` (`StandbyAtBoot`); `2-Cubby Apollo 60L` (`1-Cubby 30L` option; Option 3 not recommended) RO watermaker \+ `0 W` manual foot-pump \+ post-tank `10"` carbon taste filter \+ `3–5 min` carbon flush/bisulfite pickling \+ isolated vs. non-isolated `12V->24V` step-up rules; and `65 L` freezer (`-18.0 °C`, `Eco 45W`, `10–15 cm` clearance) / `Alpicool GE50` \+ `0 W` `36QT` coolbox \+ RO compressor hold \+ docked `25%–30%` provisioning (`3.0 L/person/day` temperate / `3.5 L` tropical).

---

## Appendix A: Topology and Schematics

### Plain-English Walkthrough: How the Boat's Wiring, Boards and Schematics Fit Together

When you look at a cruising boat's electrical and computing layout from the outside, it helps to see why it is drawn and wired as a set of distinct blocks rather than one giant web where everything touches everything else. On a 26-to-40-foot boat—especially a hull that is eight years old or older—damp air, condensation, stray spray, battery voltage dips, and radio or power wiring can all cause trouble if one loose wire or misbehaving screen drags down the whole system.

In this layout, each part has a clear job and its own clean lane:

* **The Watchkeeper (`Radxa Cubie A5E`)** sits quietly inside a sealed, gasketed waterproof container (`IP65/IP67` class) with bottom cable glands and downward `100–150 mm` drip loops so condensation or stray drops run off the cables instead of following them into connectors. It stays on duty around the clock drawing roughly `9–11.5 W` from its own dedicated `5V` buck rail (`Buck Rail 1`), keeps its temporary memory in RAM (`LZ4 ZRAM`) with a read-only system image (`< 140 MB` compressed) and a screwed-down `256 GB` `NVMe` drive (`BC711`), leaves its `microSD` slot empty in active duty so a stray card cannot change boot order, and turns `Wi-Fi 6` off (`rfkill`) offshore to save power and avoid `2.4 GHz` interference. It gathers data from boat sensors, GNSS, radio/DSC, and weather/SDR feeds and sends complete, self-checking one-way UDP messages onward without waiting for a reply.  
* **The Downstream Cabin & Watchkeeper Displays (`Zero`, `2× ZSUS 10.5"` `15:10`, and `CrowPanel 5.79"` B/W e-paper)** receive updates downstream rather than acting as upstream bottlenecks. Inside the dry cabin, two `10.5"` `15:10` monitors (`ZSUS 10.5"`) show the primary chartplotter (`OpenCPN` with permanent regional `o-charts` `oeSENC` vector charts) and the single-focus secondary view (`AIS-catcher` by default when underway, switchable to instruments/radar/weather or a single media app, with games and desktop locked out when underway, and booting into clean `Piccolo-2go` docked modes when tied alongside). Outside on a waterproof junction box in a dry or splash-protected spot, a black-and-white `CrowPanel 5.79"` e-paper screen (`ESP32-S3`) with physical `Menu`, `Dial`, and `Exit` controls shows high-contrast status and alerts at a glance without bright backlight glare.  
* **The Power & Compute Lanes** keep low-voltage control and logic lines strictly within `3.3V` (`3.63V` ceiling—never `5V` or `12V` onto `3.3V` logic pins), separate low-voltage signal/data lines from `230V` AC and heavy `12V` power wiring, use **three separate `12.8V -> 5.0V 5A` (`25W`) buck rails** (`Buck Rail 1` for watchkeeper/sensors, `Buck Rail 2` for `Zero`, and `Buck Rail 3` for the two `10.5"` displays plus `5V` USB speaker power/charging) fed from the `12.8V` `Fogstar Drift 12V 280Ah` LiFePO4 house bank (`~2,867 Wh` usable at `80%` DoD), keep **Starlink** strictly on-demand only via a switched synchronous `12.8V -> 57V` step-up rail (`0 W` when off), bound marine/docked/AI compute (`Intel Core i5-7500` primary CPU, with `i5-8600K` and `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2), and keep your personal `ASRock Z370 / i5-9600K + GTX 980 Ti` workstation strictly ashore.

Before drilling mounting holes or connecting sensors on a real board, you always treat schematics and placement maps as a starting reference and verify the physical board in hand—checking revisions, unpopulated factory pads (`NC/`), and exact pin functions so there are no surprises on the boat.

---

### Full Technical Specification: Topology and Schematics

#### A.1 End-to-End Marine-Lite System Topology

```
+---------------------------------------------------------------------------------------------------+
| 12.8V Fogstar Drift 12V 280Ah LiFePO4 Bank (~3,584 Wh nom / ~2,867 Wh usable @ 80% DoD, 500A shunt) |
| - 35 mm2 main busbar feeder (100A-150A MRBF fuse)                                                |
| - 250W-300W UK solar (10 mm2 / 6 mm2+, 40A MIDI/ANL) -> indoor Victron SmartSolar MPPT 100/30       |
| - 30A alternator DC-DC (16 mm2, 40A MIDI/ANL)                                                     |
| - Switched synchronous 12.8V -> 57V step-up: On-Demand-Only Starlink (Gen 3 / V4, 0 W when off)   |
+---------------------------------------+-----------------------------------------------------------+
                                        |
         +------------------------------+------------------------------+
         | (16 AWG / 1.5 mm2, 3A-5A blade fuses @ 12.8V busbar, 100-150 mm drip loops, 230V AC clear)
         v                              v                              v
+-------------------------+    +-------------------------+    +-------------------------------------+
| Buck Rail 1 (12.8V->5V 5A)|  | Buck Rail 2 (12.8V->5V 5A)|  | Buck Rail 3 (12.8V->5V 5A, 25W)     |
| <0.5-1.0 m -> Gland 1   |    | Dry Cabin -> Zero Node  |    | Dry Cabin -> 2x ZSUS 10.5" (15:10)  |
+------------+------------+    +------------+------------+    | + 5V USB Speaker Power/Charging     |
             |                              |                 +------------------+------------------+
             v                              |                                    |
+-------------------------+                 |                                    |
| Custom IP65/IP67 Box    |                 |                                    |
| (~£12-£22, bottom glands|                 |                                    |
|  100-150 mm drip loops) |                 |                                    |
| - Radxa Cubie A5E       |                 |                                    |
|   (A5E 2GB-A527)        |                 |                                    |
|   Piccolo-2go Marine:   |                 |                                    |
|   <140 MB SquashFS zstd |                 |                                    |
|   1024 MB LZ4 ZRAM      |  Atomic 1-Way   |                                    |
|   /dev/watchdog         |  UDP NMEA       |                                    |
|   <350 MB RAM, ~9-11.5W |  (!AIVDM/!AIVDO,|                                    |
| - Screwed 256GB BC711   |  <=512B, \r\n,  |                                    |
|   M.2 2230 NVMe         |  XOR, no ACK)   |                                    |
| - microSD EMPTY         |---------------->+----------------------------------->+
| - Wi-Fi 6 rfkill off    |                 | Zero (Downstream Consumer: TRANSIT  |
| - GNSS, Opto GX1400,    |                 |  dual 10.5" 15:10; Docked Mode 3   |
|   1x RTL-SDR V4L,       |                 |  3A/3B/3C clean Piccolo-2go boot)  |
|   SEN0599, 24GHz Radar  |                 | + JCALLY JM6 Pro (/run/lock/ax-dac)|
+------------+------------+                 | + Exterior CrowPanel 5.79" B/W    |
             | (3.3V-safe, <=3.63V max;      |   (792x272, dual SSD1683, ESP32-S3, |
             |  no 5V/12V on 3.3V pins)     |    Menu/Dial/Exit, Screens 0-4)    |
             +---------------------------->+------------------------------------+
```

#### A.2 Bounded Compute, Watchkeeping & Ecosystem Topology

* **Headless Upstream Watchkeeper (`Radxa Cubie A5E` / `A5E 2GB-A527` / `Piccolo-2go` Marine):** Runs headless (`~9–11.5 W`, `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM) inside a custom gasketed `IP65/IP67` marine container (`~£12–£22` total; rejecting open-port `Radxa Metal Case 7264` at `£19.33` landed) with bottom glands, `100–150 mm` drip loops, a screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`, `£19.99` ordered), an **empty `microSD` slot in active duty** (`microSD > NVMe > eMMC`), and **`Wi-Fi 6` `rfkill`\-blocked offshore**. Remains strictly headless off-dock (`Anchored` / `Underway`), with any optional Cubie audio offload gated strictly on `Docked && watermaker_active == 0 && crew_alert_active == 0` with immediate mute/yield.  
* **Downstream Consumer (`Zero`):** Acts strictly as a downstream display, media, and docked-leisure consumer—never an upstream sensor source or handshake bottleneck—driving `2× ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin monitors in `TRANSIT` (`Monitor 1` `OpenCPN` \+ **mandatory regional `o-charts` `oeSENC` vector charts** `~£20–£35`/region lifetime one-off license with 1 yr updates included and never expiring; `Monitor 2` `AIS-catcher -x` by default, switchable to `Mode 2` shared instruments/AIS/`24 GHz` radar/weather routing or single-app `mpv` / `flac_ax` via `/run/lock/ax-dac.lock` `ScopedDacLock` \+ `JCALLY JM6 Pro`, with games and desktop locked out) and booting clean `Piccolo-2go` (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule** across `Docked 3A` (`Piccolo-2go` \+ `engines/rmg/`, `engines/blastem/`, `engines/cannonball/`, `engines/eduke32/`, `engines/frontier/` with `Akai MPK Mini MK3` ALSA RawMIDI, and `engines/flycast/`; `engines/hatari/` removed), `Docked 3B` (`flac_ax` / `mpv`), and `Docked 3C` (light subset of `piccolo-ax-desktop` with `/userdata` persistence), paired with the exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, dual `SSD1683`, `ESP32-S3`, `10–12 px` / `20–24 px` bilevel typography, `< 20` custom glyphs `° ↑ ↓ → ~`, `## ... ##` / `[o ◎ ...]` B/W urgency polarity, string sanitization, and physical `Menu` / `Dial` / `Exit` controls across Screens `0–4`).  
* **Marine / Appliance Compute (`Intel Core i5-7500` Primary; `i5-8600K` & `i5-9600K` Alternatives on `ASRock H370M-ITX/ac`):** `LGA1151` `Intel Core i5-7500` primary CPU (with `i5-8600K` and `i5-9600K` alternatives) on `ASRock H370M-ITX/ac` (`170 × 170 mm`, `DDR4-2666`, dual Intel GbE `I219V` `eth0` with WoL \+ `I211AT` `eth1`, dual xHCI via Intel H370 PCH \+ `ASMedia ASM3142`, `2A/24W` water-pump PWM header, `45W` PL1 / `65W` PL2 EFI caps, `<= 47 mm` cooler, `1 TB` PCIe 3.0 x4 NVMe in Ultra M.2), paired where used with `10 AWG` (`6 mm²`, `40A–45A` `ANL`/`MIDI` fuse) into `RCNUN 9–40V -> 24V 20A (480W) IP67` (`£46.18` shipped) and `14 AWG` (`2.5 mm²`) split to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500` (`£61.59`, `S3` `~2.5 W`, `ErP` disabled), `P05` off-grid mapplotting cap, and `P0` consolidation gated on `Docked + external_power_receiving == 1`.  
* **Ashore Development / Bench Rig (`ASRock Z370 / i5-9600K + GTX 980 Ti`):** Kept strictly ashore (`32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`, `FP32` / `Q4_0` / `Q8_0` only with `FP16` disabled; `5.50 GiB` VRAM ceiling / `5.00 GiB` async prune trigger) rather than putting your personal development motherboard on the boat.  
* **Multi-Repository `[AX]` Context:** Across the `[AX]` ecosystem (`ax-sdk` `v1_36_2` / `libax_core` / `ax::core`, `Piccolo-AX` `x86_64` Linux `6.12-rt` `< 512 MB` `toram` `EROFS` `lz4hc,9`, `Piccolo-2go` `aarch64` Buildroot, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, and `Cemu-Latte-AX`), hardware topology isolation (`2:3:1` on `x86_64` / `1:2:1` on `aarch64`), `SCHED_FIFO` audio/alarm arbitration (`/run/lock/ax-dac.lock` via `ScopedDacLock`), and read-only preflight inspection (`ax_doctor`) are separated cleanly from consumer adapters \[cite: 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 14\].

#### A.3 Schematic & Placement-Map Validation (`Radxa Cubie A5E V1.2` / `V1.20` & `Cubie A7S V1.10`)

* **Power Tree & `3.3V` Logic Boundary (`Cubie A5E V1.2` Sheets `03`, `17`, `18`, `19`):** `TYPEC 5V IN` feeds `DCIN_5V` (via `R17` `60R 5A` ferrite bead and `UP2` `BCT72901` path to `VBUS_5V`), dual PMICs `AXP717C` (`VIN1`/`VIN2`/`VIN3`) \+ `AXP323` (`TWI` `0x68`/`0x6C`), and `40-pin` `CON1` pins `2 & 4` (`5V1` / `5V2` from `DCIN_5V`), while `3.3V` domains (`VCC_3V3`, `VCC-IO`, `VCC-PL`/`VCC-PM`) feed logic/GPIO (`CON1` pins `1, 17, 19`). All external GPIO/UART/SPI/control lines must remain strictly within **`3.3V` (`3.63V` max—never apply `5V` or `12V` onto `3.3V` pins)** and physically separated from `230V` AC wiring.  
* **Dual Ethernet, `PCIe 2.0 x1` / `USB 3.0` Switch & Boot Media (`Cubie A5E V1.2` Sheets `03`, `07`, `09`, `11`, `12`, `13`, `14`):** Confirms dual independent `YT8531C_CA` Gigabit Ethernet PHYs (`RGMII1` on `U13` and `RGMII0` on `U14`), `UU4` (`GMA340`) multiplexing `PCIe 2.0 x1` (`M.2` M-Key `2230` NVMe slot) and `USB 3.0` (`USB1` via `U17` `SY6280AAC`, `USB0` Type-C OTG/5V, and `USB2` on `CON1`/`USB2-DM/DP`), `BOOT-SEL-ADC` (`R5`/`R8`), `eMMC` (`U8`/`UM1` `KLM8G1GETF-B041`, optional/SKU-dependent), `SPI NOR` (`U2` `NC/25Q64DWZPIG`, optional/unpopulated on some builds), and `TF Card` (`SD0` on `J3`).  
* **Physical Bring-Up & Optional `Cubie A7S` (`RS504 V1.10`) Schematic Check:** Measure the physical `A5E 2GB-A527` board and `M2` NVMe retention/standoff in hand against `V1.20` (`85.0 × 56.0 mm` vs. `56.04 × 65.00 mm` notes in prior drafts), check which `NC/` or optional parts (`U2`, `U11`, `OSC-32K`, `eMMC`, `R108`/`R109`) are populated on your board, and confirm `CON1` pinmuxing before wiring. Where an optional `Radxa Cubie A7S` (`RS504 V1.10`, `Allwinner A733`, `3.3V` / `3.63V` max logic) is used for non-submerged `MIPI CSI` recording or companion duty, house it inside a shared transparent-window waterproof enclosure from the same supplier with `100–150 mm` drip loops and strict `3.3V` logic isolation \.
---

## Appendix B: Shopping List & Recommended `x2` Backup Spares

### Plain-English Walkthrough: Buying Smart Once and Carrying Spares Where They Actually Matter

When you outfit a cruising yacht—especially a hull that is eight years old or older—the goal is not to buy the fanciest marine catalogue gear or haul a warehouse of extras aboard. The smart way is to buy dependable, standard parts at sensible prices, separate what belongs in a dry cabin or sealed waterproof box from what belongs in a wet or high-load spot, and **order spares (`x2`) on the parts most likely to wear, chafe, get damp, or get bumped** before you cast off.

On a boat, small wear-and-tear items fail far more often than big chunks of metal or glass. A cable gland or drip loop gets strained, a `5V` buck converter or USB lead takes a hit from dampness or voltage spikes, a filter cartridge clogs, a seal or ball-lock o-ring weeps, or a windvane control line or bush wears out after days of hard steering. Ordering `x2` backups on those high-wear or critical items—while keeping your personal development motherboard on the bench ashore, keeping `Starlink` strictly on-demand rather than burning power around the clock, and sizing heavier gear like batteries and water vessels to realistic lockers—saves time, money, and stress when you are away from shore shops.

---

### Full Technical Specification: Shopping List & `x2` Backup Spares

#### B.1 Watchkeeping, Storage, Displays, Audio, Lighting & Power Shopping List (2026 UK Context)

* **Watchkeeper, Storage, Enclosures & HMI:**  
  * `Radxa Cubie A5E` (`A5E 2GB-A527`, `2 GB` LPDDR4x, dual GbE, `M.2` `PCIe 2.1` `2230` slot; `~£51.51–£51.63` shipped) — **Order `x2` (`1` active \+ `1` spare)** so a swap is fast if a watchkeeper board suffers moisture/electrical fault.  
  * `SK hynix BC711` `256 GB` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`; `£19.99` ordered) — **Order `x2` (`1` active \+ `1` spare)** with `M2` mounting screws; keep `microSD` slot empty in active duty (`microSD > NVMe > eMMC`) and `Wi-Fi 6` `rfkill`\-blocked offshore.  
  * Custom gasketed `IP65/IP67` marine container (`~150 × 100 × 60 mm`, `~£12–£22` total) with bottom cable glands (`PG7`/`M12` & `PG9`/`M16`), `4 × M2.5` (`8–10 mm`) standoffs, heatsink \+ thermal pad, and desiccant — **Order `x2` (`1` primary enclosure \+ `1` spare box/gland/desiccant kit)**; **do not buy** open-port `Radxa Metal Case 7264` (`£19.33` landed).  
  * Optional companion node (`Radxa Cubie A7S`, `RS504 V1.10`) in a shared transparent-window waterproof enclosure from the same supplier (`x1` or `x2` if mirroring companion duty) with `100–150 mm` drip loops and strict `3.3V` (`3.63V` max) logic isolation.  
  * `2× ZSUS 10.5"` (`1920×1280`, `15:10`) dry-cabin monitors (`TRANSIT` dual-monitor command; `Docked Mode 3` `3A/3B/3C` clean `Piccolo-2go` boot under the **Un-Tiled Single-Focus Rule**) — **Order `x2` active monitors \+ `x1` spare `10.5"` panel** if locker space allows.  
  * `CrowPanel 5.79"` monochrome `1-bit` B/W e-paper (`792 × 272`, dual `SSD1683`, `ESP32-S3`, `Menu` / `Dial` / `Exit`, `3.3V` / `3.63V` max logic; `~£31.59` listing \+ `~£13–£30` gland/wire/mount parts) — **Order `x2` (`1` exterior junction-box mount \+ `1` spare)** so a damaged panel or dial/button assembly can be swapped cleanly.  
* **Charts, Radio/SDR & Cabin Audio (`Buck Rail 3` Power Rule):**  
  * Official `o-charts` (`oeSENC` encrypted vector chart sets) for `OpenCPN` on `Monitor 1` (`~£20–£35`/region one-off lifetime license with 1 yr updates included; never expire) — **Mandatory** for your home sailing region and **strongly recommended** for all passage regions (mirrored to `NVMe` `/mnt/charts/archive`).  
  * `Standard Horizon GX1400GPS/E` (`25W`/`1W` Class D DSC VHF; `~£148–£180`) \+ optocoupled RS-422-to-USB adapter (`~£10`, `4800` baud for `$CDDSC`/`$CDDSE`) — **Order `x2` optocoupled RS-422 adapters** (high-value low-cost spare against surge/isolation wear).  
  * `1 × RTL-SDR Blog V4L` (`R828S`, `~£30–£35`) on separate MF/HF receive whip/loop (`>= 2 m` from VHF TX) — **Order `x2` (`1` active \+ `1` spare)** for `518/490 kHz` NAVTEX and HF Weatherfax/RTTY continuity.  
  * `JCALLY JM6 Pro` USB-C DAC (`~£15–£22`, `/run/lock/ax-dac.lock` `ScopedDacLock`) — **Order `x2` (`1` active \+ `1` spare)** for compact/reliable audio & alert output.  
  * **4-Tier Cabin Speaker Selection** (all receiving `5V` USB power/charging strictly from **Buck Rail 3**, never `Zero` USB ports): `1. JBL Charge 6` (`~£130–£170`, forward/central space); `2. Sony ULT Field 3` (`~£130–£160`, must be secured against tipping); `3. Sony Pair of XPs` (`~£50` pair / `~£25` each used, can tie in tight space, keep `5V` USB charging on `Buck Rail 3` because they produce **no sound once the battery dies even on the `3.5 mm` jack**); or `4. Creative Pebble V2` (`~£22–£26`, glue/bond down securely, inline volume control; **Order `x2` if using `Pebble V2` as a low-cost backup**).  
* **Circadian Lighting, Battery, Solar, Buck/Step-Up & On-Demand Starlink:**  
  * `5 m` `12V` `IP65/IP67` `RGB+CCT` perimeter cabin LED strip in angled aluminum extrusion channel with frosted diffuser (`~£35–£75`) \+ `x2` spare `12V` PWM/dimmer controllers or end-caps/connectors.  
  * `Fogstar Drift 12V 280Ah` LiFePO4 battery (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt, `35 mm²` `100A–150A` `MRBF` busbar feeder) \+ `250W–300W` UK solar (`10 mm²` / `6 mm²`\+, `40A` `MIDI`/`ANL` fuse) into indoor-only `Victron SmartSolar MPPT 100/30` \+ `30A` alternator DC-DC (`16 mm²`, `40A` `MIDI`/`ANL` fuse).  
  * **Three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck converters** (`~£9.50–£10` each, `16 AWG` / `1.5 mm²`, `3A–5A` blade fuses at `12.8V` busbar, `100–150 mm` drip loops, `230V` AC separation) — **Order `x2` spare `12.8V -> 5.0V 5A` buck modules (`5` total instead of `3`) plus `x2` packs of `3A–5A` blade fuses** so any rail fault can be swapped immediately.  
  * `RCNUN 9–40V -> 24V 20A (480W) IP67` (`£46.18` shipped, `10 AWG` `40A–45A` fuse) \+ `14 AWG` split to **both `VIN1` and `VIN2`** on `PICO-BOX X7-ATX-500` (`£61.59`, `S3` `~2.5 W`, `ErP` disabled) where `24V` DC-ATX is used; marine/appliance compute on `Intel Core i5-7500` primary (`i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2, `1 TB` PCIe 3.0 x4 NVMe), while keeping your `ASRock Z370 / i5-9600K + GTX 980 Ti` dev/bench rig ashore.  
  * **Starlink Standard (Gen 3 / V4)** on a marine mobility mount — **strictly on-demand only** (`0 W` when off; energized only when `Marine AI` or you request internet via switched synchronous `12.8V -> 57V` step-up rail).

#### B.2 Steering (`0 W` Windvane `Qty 2` Spares \+ `Pypilot`), RO Watermaker (`2-Cubby 60L`) & Cold-Chain Spares

* **`0 W` `316L` (`1.4404`) Hebridean Wind Vane (`~£420–£580` Total) \+ `Pypilot` (`StandbyAtBoot`):**  
  * **Mandatory `x2` (`Qty 2`) Upfront Wear & Break Spares (`windvane_qty2_spares_ordered = 1`):** Order **two complete spare sets (`x2`)** of control lines, pendulum/servo blades, pivot bushes/sleeves and pins, brackets/plates, air vanes, and quick-release tiller/wheel fittings and shackles; keep `Pypilot` in `StandbyAtBoot` and strictly mutually exclusive with `windvane_active`.  
* **RO Watermaker (`2-Cubby Apollo 60L` Recommended; `1-Cubby 30L` Option; Option 3 Direct to Main Tank Not Recommended) & Cold Chain:**  
  * **Order `x2` (`x2` sets where noted)** for high-wear RO and tank items: `2 × Chubby Apollo 30L = 60 L` (`~£151.90` for two; `0 bar` vented fill, `0.3–1.0 bar` floating-dip-tube dispense) \+ post-tank `10"` carbon taste filter (`~£25–£45`) — **Order `x2` replacement `10"` carbon taste/flush cartridges, `x2` sets of `20 µm` & `5 µm` pre-filter cartridges, `x2` sets of `Chubby` ball-lock/lid seals & o-rings, `x2` `316` stainless hose-clamp sets (`1/2"` marine PVC), and `x1` spare boost/pump seal/bisulfite pickling kit**; hold off `65 L` freezer (`-18.0 °C`, `Eco 45W`, `>= 10–15 cm` vent clearance) / `Alpicool GE50` compressor starts during active RO runs (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`) and pair with a `0 W` `36QT` unpowered coolbox (`Day 1` shore pack / `Day 2+` evening-to-midday defrost transfer) \.

---

## Appendix C: Detailed Water Guide

### Plain-English Walkthrough: Getting Good, Safe Water on a Boat Without Overpaying or Over-Complicating

Fresh water on a cruising yacht is one of the easiest things to take for granted until you are out on a passage or lying at anchor away from a tap. How you manage water on a 26-to-40-foot boat—especially an eight-year-old-or-older hull—depends first on how you sail. If you mostly hop between coastal marinas or take short trips where you can fill tanks easily, expensive desalination gear is usually overkill; simple, standard 10-inch sediment and carbon filtration under about £100 does a great job cleaning up marina or tank water, removing grit and chlorine taste or smell, and pairing nicely with rainwater collection (using a first-flush diverter) when conditions suit.

Once you head offshore for longer stretches, however, dock hoses are behind you, and tiny hand-pumped ditch-bag desalinators pushing high pressure for just a couple of litres an hour are tiring and slow for everyday drinking and cooking—best kept as emergency liferaft/ditch-bag backups rather than your daily water workhorse. At the same time, paying thousands of pounds for a closed factory marine watermaker is not the only way to get reliable offshore water. Building a modular marine reverse osmosis (RO) system from proven industrial and marine parts—with a proper below-waterline sea intake, strainer, and high anti-syphon loop well above the heeled waterline—gives you dependable fresh water at a fraction of commercial retail prices, provided you take responsibility for operating, flushing, pickling, and maintaining it yourself.

Storing and serving that water matters just as much as making it. Using **two 30-litre Chubby Apollo batch tanks (`60 L` total)** is the recommended choice for most setups: you fill one tank at a time with the vent open (`0 bar`), keep heavy water loads (`~30 kg` full each) low and central above the bilge sump where they do not hurt trim or roll, get built-in tank failover if one tank has a seal or valve issue, and dispense smoothly (`0.3–1.0 bar` via a floating dip tube) while routing drinking water through a **post-tank 10-inch carbon taste filter** so it tastes fresh and clean at the tap. A single 30-litre Chubby is a good option for tighter lockers or smaller crews/shorter trips, whereas sending RO water straight into the main boat tank without Chubby batch isolation is not recommended because it makes keeping batches isolated and controlled harder.

Finally, looking after the membrane and wiring the power safely keeps small mistakes from turning into expensive damage. Every time you run the watermaker, you flush it for three to five minutes with carbon-filtered fresh water because chlorine damages RO membranes quickly, and if it sits unused for more than about seven days, you pickle it with sodium metabisulfite. And if you use a `12V -> 24V` step-up converter rather than a direct `12V` circuit, you must choose **non-isolated vs. isolated** for your actual boat wiring: non-isolated converters share a common negative and only suit standard negative-ground fibreglass (`GRP`) boats with an isolated motor frame/brushes, whereas **steel or aluminium hulls, positively-grounded engines, or floating/insulated-return systems require an isolated converter** to prevent stray-current corrosion or ground loops.

---

### Full Technical Specification: Detailed Water Guide

#### C.1 Coastal Filtration vs. Offshore Desalination & Commercial Cost Context

* **Budget Coastal & Marina Filtration (`< £100`):** Standard `10"` (`1/2"` BSP) sediment and activated-carbon block/taste cartridges (plus rainwater catchment with a first-flush diverter where appropriate) handle everyday coastal/marina water, chlorine taste/odour, and particulates cleanly at low cost—though they cannot desalinate seawater and rely on existing tank capacity and regular cartridge/tank maintenance.  
* **Commercial vs. Modular Offshore RO (`£2,000–£12,000+` / `$2,400–$15,000+` Commercial vs. `~£1,558–£1,609` Recommended `2-Cubby 60L` Build):** Commercial marine watermakers often cost thousands of pounds/dollars (plus yard installation labour, proprietary spares, and battery/inverter upgrades where high-wattage AC pumps are used). A modular marine/industrial RO build using off-the-shelf `10"` housings, `316` stainless steel high-pressure components, and a `Dow FilmTec` element delivers offshore water autonomy at roughly `2.5×–8×` lower cost while putting maintenance and spares directly in your hands.  
* **Why Ditch-Bag Hand Pumps Are Emergency-Only (`2–8 L/hr` @ `50–60 bar`):** Manual ditch-bag desalinators require `0 W` electrical power and are valuable emergency backups, but pumping seawater at `50–60 bar` (`725–870 psi`) for only `2–8 L/hr` is too slow and strenuous for routine daily crew drinking/cooking on passage.

#### C.2 Batch Vessel Hierarchy (`2 × Chubby Apollo 30L = 60 L` Recommended vs. `1 × 30 L` Option vs. Option 3 Not Recommended)

* **Recommended — `2 × Chubby Apollo 30L = 60 L` (`~£151.90` for two `30 L` vessels; `~56–60 L` usable fill; `~£1,558–£1,609` total build incl. UK VAT, post-tank taste filter, and spares):**  
  * Delivers built-in **tank failover redundancy** (if one `30 L` vessel develops a seal leak, ball-lock issue, or PET fatigue/creasing, the second tank remains isolated and usable), **compact low-and-central locker fit** above the bilge sump compared to a single tall/long `80 × 37 × 37 cm` (`800 mm`) `60 L` vessel, sequential `0 bar` vented filling, and `0.3–1.0 bar` (`5–15 psi`) floating-dip-tube dispensing.  
  * Paired with a `2.5" × 21"` `Dow FilmTec SW30-2521` membrane (`12–20 L/hr` nominal in `~25 °C` water at `800–850 psi` / `55–58 bar`; roughly `8–15 L/hr` in colder `10–15 °C` UK/North Atlantic water where cold water reduces membrane flux by `~25–35%`), yielding up to `99.4%` nominal salt rejection (`< 500 ppm` / typically `150–350 ppm` `TDS` product).  
* **Smaller-Boat / Smaller-Crew Option — `1 × Chubby Apollo 30L = 30 L` (`~£1,482–£1,533` with `21"` `SW30-2521`, or `~£1,440–£1,490` with compact `14"` `SW30-2514`):** Best where settee/berth locker space is tight (`Contessa 32`, `Westsail 32`, `Moody 35`, `Jeanneau Sun Odyssey 35`) or for solo/couple/shorter runs, holding a single strapped `~30 kg` full PET vessel.  
* **Not Recommended — Option 3 (Direct 12V RO to Main Boat Tank Without Chubby Apollo):** Lacks dedicated batch isolation and floating-dip-tube dispense control, making it harder to isolate fresh permeate and increasing the risk of blending older tank water or off-spec product.

#### C.3 Complete Hydraulic Flow, Pre-Warming, Instrumentation, Flush & Pickling Protocol

* **Below-Waterline Seacock, Strainer, Anti-Syphon Loop & Optional `0 W` Foot-Pump Warm Stage:**  
  * Use `1/2"` (`13 mm`) reinforced marine `PVC` hose secured with **double `316` stainless hose clamps** below the waterline.  
  * Where a `0 W` manual foot-pump warm-feed stage is used, route `1/2"` seacock → `500 µm` strainer → **anti-syphon loop `> 300–450 mm` above heeled waterline** → check valve / vented overflow sight bottle or drip tray into **`Chubby 1` (`30 L` warm seawater staging tank)** to warm toward cabin ambient before feeding `12V` RO into **`Chubby 2` (`30 L` fresh batch tank)**—holding off `65 L` freezer (`-18.0 °C`, `Eco 45W`, `>= 10–15 cm` vent clearance) / `Alpicool GE50` compressor starts during active RO pumping (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`).  
* **Low-Pressure Feed, High-Pressure Loop & Brine/Product Split:**  
  * `1/2"` `BSP` 3-way L-port valve (raw seawater feed vs. `10"` carbon-filtered freshwater flush line) → `SEAFLO 51` `12V` boost pump (`15 LPM` / `4 GPM`, `10A` breaker/fuse) → `10"` `20 µm` sediment housing → `10"` `5 µm` sediment housing → `10 psi` (`0.7 bar`) low-pressure cut-off switch on tee → high-pressure pump inlet (`Pumptec 107SS` `.105` cam, `316SS` head, `1/4"` `FNPT`, mounted horizontally or head-down on rubber anti-vibration bobbins).  
  * High-pressure discharge (`1/4"` `NPT`) → `316SS` tee with `950–1,000 psi` pressure relief valve (`PRV`) → `>= 60 cm` `1/4"` `316SS` braided `PTFE` flexible pulsation-damper hose → `2.5" × 21"` (or `14"`) `1,000 psi` `FRP` pressure vessel feed port (brine seal facing feed end; use `316SS` `NPT`\-to-`BSP` adapters where threads differ and never mix `NPT` and `BSP` directly).  
  * Brine line (`0–100 bar` / `0–1,500 psi` `316SS` glycerine pressure gauge \+ `316SS` needle valve such as `PANAM` or `Genebre Art 2225` `6,000 psi`, targeting `800–850 psi` / `55–58 bar` and never exceeding `1,000 psi`) to above-waterline discharge; product line (`HM Digital DM-2` dual inline `TDS` meter \+ `LZM-6T` `3–30 L/hr` water-scale flowmeter \+ 3-way sample/tank diverter) into `Chubby 2` (`0 bar` vented fill; `0.3–1.0 bar` floating-dip-tube dispense) \+ **post-tank `10"` activated-carbon taste filter (`~£25–£45`)** for clean galley drinking water.  
* **Flush & Pickling Maintenance:** Purge air with the needle valve open before pressurizing, test product `TDS < 500 ppm` before tank fill, open the needle valve before shutting down, run a **`3–5` minute carbon-filtered freshwater flush** after every desalination run (chlorine damages thin-film composite RO membranes), and apply **food-grade sodium metabisulfite pickling/preservation** whenever the unit is idle for more than `~7` days.

#### C.4 Power Budget (`~2,867 Wh` Usable @ `80%` DoD) & Non-Isolated vs. Isolated `12V -> 24V` Converter Rules

* **Dedicated RO Circuit & Vessel Power Context:** Wire the watermaker on a dedicated `10 mm²` (`8 AWG`) tinned `12.8V` circuit (`35A–40A` or `30A` fuse/breaker; `~225–265 W` / `~17.6–20.7 A` @ `12.8V`, or `~200–240 W` / `~17–20 A` @ `12V` in `12V->24V` boosted variants) with `100–150 mm` drip loops and `230V` AC separation off the `Fogstar Drift 12V 280Ah` LiFePO4 house bank (`3,584 Wh` nominal / `~2,867 Wh` usable @ `80%` DoD, `500A` shunt) and `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`), keeping `Cubie A5E` (`~9–11.5 W` on dedicated `Buck Rail 1`) and `Zero` (`TRANSIT` dual `10.5"` `15:10` monitors on `Buck Rail 2 / Rail 3` with **mandatory `o-charts` `oeSENC`** and **on-demand-only Starlink** via `12.8V -> 57V` step-up) isolated from high-current pump transients.  
* **Non-Isolated vs. Isolated `12V -> 24V` Step-Up Converter Rule:**  
  * **Non-Isolated Step-Up (`XWST 12V->24V 15A 360W IP67` \+ `24V 30A` relay switched by `10 psi` cut-off; `£69.16` for two units primary \+ spare):** Shares a common negative conductor between input and output; safe **only** on standard negative-ground `GRP` hulls where the pump motor brushes/frame are electrically insulated from engine block, keel, and ground/bonding loops.  
  * **Isolated Step-Up Required (`Victron Orion-Tr 12/24-15A` Isolated `ORI122441110`, `~£126`):** **Mandatory** on **steel or aluminium hulls**, **positively-grounded engines** (found on some older British diesels), or **floating/insulated-return systems** to prevent stray-current galvanic corrosion or ground faults \.

 ---
 ## Appendix D: Weathervane and Autopilot Guide

### D.1 Materials, Parts & Machined/Fabricated Ordering (Qty 2 Spares)

The primary passage self-steering system relies on a laser-cut 316L stainless steel (1.4404) and American White Oak Hebridean servo-pendulum windvane. To ensure full self-sufficiency on long offshore passages, all wear-and-break components must be ordered or fabricated with **Quantity 2 (Qty 2\) upfront spares**:

* **Laser-Cut 316L Stainless Steel Components (\~£180–£280):** Order 316L stainless steel plate sets (3 mm and 5 mm thickness) including transom mounting brackets, pendulum bevel gear linkage plates, windvane counterweight arms, and pushrod couplers. Specify a second complete set (Qty 2\) during initial laser-cutting order to minimize setup overhead.  
* **American White Oak Timber (\~£120–£150):** Shape the main pendulum blade, frame uprights, and air vane blade from quarter-sawn American White Oak treated with marine epoxy sealer and UV-resistant polyurethane. Fabricate two spare pendulum blades and two spare air vane blades (Qty 2\) pre-drilled and balanced.  
* **Machined Hardware & Bushings (\~£120–£150):** Order Delrin/Acetal and bronze pivot bushings, 316 stainless steel pivot pins, M8/M10 mounting bolts, control line blocks, low-friction thimbles, and Dynema steering lines. Stock Qty 2 complete replacement bushing kits, stainless pins, and pre-cut Dyneema line sets.  
* **Pypilot Electronic Autopilot Components (\~£150–£300 DIY):** Pypilot computer node (Raspberry Pi Zero W / ESP32 controller), ICM-20948 9-DOF IMU board, 12V DC motor controller (Pypilot motor driver board), optical rudder feedback sensor, and 12V linear actuator or tiller drive unit.

### D.2 Assembly & Physical Installation

* **Transom Mounting Alignment:** Mount the 316L stainless bracketry along the transom centerline, ensuring 600–1000 mm freeboard clearance above the static waterline. Ensure the vertical axis pivot is strictly perpendicular to the waterline when the vessel is at rest.  
* **Pendulum & Air Vane Linkage:** Assemble the servo-pendulum bevel gear linkage using Delrin bushings and 316SS pins. Connect the lightweight \~450 g air vane to the counterweight arm. Rig low-stretch Dyneema control lines from the pendulum arm through low-friction deck blocks directly to the tiller or wheel drum.  
* **Pypilot Actuator & Sensor Mounting:** Install the Pypilot linear actuator on a dedicated transom or quadrant pin. Mount the ICM-20948 IMU in a low-vibration, central cabin location away from high-current DC cables, engine masses, and speaker magnets.

### D.3 System Integration & Telemetry Communication

Pypilot communicates with the Piccolo-AX ecosystem over the local boat network using NMEA 0183 and Signal K protocols:

* **Data Ingestion:** Pypilot receives heading, wind angle (MWV), and GNSS position (RMC/GGA) from the Radxa Cubie A5E watchkeeper via UDP port 10110\.  
* **Status & Telemetry Output:** Pypilot broadcasts autopilot status, heading error, pitch/roll data, and drive current draw to Signal K (port 3000\) and the CrowPanel 5.79" e-paper display.

### D.4 Operational Use: Windvane vs. Pypilot Selection

| Parameter / Scenario | Hebridean Windvane (0 W) | Pypilot Electronic Autopilot |
| :---- | :---- | :---- |
| **Primary Domain** | Offshore sailing, long passages | Motoring, light air, harbor approach |
| **Power Draw** | **`0 W`** | 15–45 W (dependent on sea state) |
| **Steering Reference** | Apparent wind angle | Magnetic heading, compass, or GPS track |
| **Wind Speed Limit** | \> 4–5 knots apparent wind | 0 to 35+ knots |

### D.5 Safety Systems & Command Isolation

* **Standby At Boot:** Pypilot is configured to initialize strictly in `StandbyAtBoot` mode. Drive outputs remain de-energized until explicitly armed by the operator.  
* **Mutual Exclusion:** The system enforces strict hardware/software mutual exclusion between the windvane control lines and Pypilot actuator engagement to prevent mechanical binding.  
* **Unauthenticated Command Block:** Remote MQTT commands on unencrypted port 1883 or advisory Mode 1 REM outputs are blocked from actuating helm controls.

### D.6 C++20 Reference Steering Guard Implementation

```c
#pragma once
#include <cstdint>

namespace ax::capsule::marine::steering_guard {

struct SteeringGuardConfig {
  uint8_t windvane_engaged       : 1 {0};
  uint8_t pypilot_armed          : 1 {0};
  uint8_t remote_mqtt_auth_ok    : 1 {0};
  uint8_t sensor_freshness_valid : 1 {0};
  uint8_t wgs84_datum_valid      : 1 {0};
  uint8_t pad                    : 3 {0};
};

inline bool can_engage_pypilot_drive(const SteeringGuardConfig& cfg) noexcept {
  return (cfg.windvane_engaged == 0u) &&
         (cfg.pypilot_armed != 0u) &&
         (cfg.remote_mqtt_auth_ok != 0u) &&
         (cfg.sensor_freshness_valid != 0u) &&
         (cfg.wgs84_datum_valid != 0u);
}

} // namespace ax::capsule::marine::steering_guard
```

- [ ] Test `0 W` `316L` Hebridean windvane (`Qty 2` spares) vs. `Pypilot` (`StandbyAtBoot`, mutual exclusion with `windvane_active`, `WGS84` and sensor freshness checks, remote unauthenticated `MQTT` `port 1883` / `SSL: No` and `Mode 1` REM actuation blocked); test `2-Cubby Apollo 60L` (`1-Cubby 30L` option; Option 3 not recommended) RO desalination \+ `0 W` manual foot-pump warm feed \+ post-tank `10"` carbon taste filter \+ `3–5 min` carbon flush/bisulfite pickling \+ RO compressor hold (`freezer_inhibit_during_ro` / `ge50_inhibit_during_ro`) alongside `65 L` freezer (`-18.0 °C`, `Eco 45W`, `10–15 cm` vent clearance) / `0 W` `36QT` coolbox and docked `25%–30%` provisioning.

---

## Conclusion

### Plain-English Walkthrough: Bringing It All Together for Real Cruising

Stepping back from the individual circuits, enclosures, scripts, water lines, and checklists, the heart of `Piccolo-AX Marine-Lite` is a simple, practical promise: **your boat's systems should serve you reliably out at sea and at anchor without asking you to pay commercial luxury markups, burn through batteries on pointless idle loads, or wrestle with fragile, tangled gear.**

On a 26-to-40-foot cruising boat—especially one whose hull has already seen eight or more seasons of salt, sun, dampness, and crew life—every design choice is a trade-off. By giving watchkeeping a dedicated, low-power board inside a properly sealed waterproof box with proper drip loops and clean storage habits, keeping the display computer focused on clear underway navigation when moving and clean single-focus leisure when docked, separating power rails and avoiding wasteful always-on AC inverters or always-on satellite dishes, backing up electric steering with a zero-watt windvane and spares, and pacing water and cold food around real energy and locker limits, the whole boat works with calmer, steadier habits.

Nothing here is meant to replace good seamanship, a sharp visual lookout, sound maintenance, or checking weather and charts with your own eyes. Instead, the electronics, power, steering, and water systems are set up to back up your judgment quietly in the background—easy to understand, sensible to wire and maintain, and built to stay useful for years to come.

---

### Technical Closing Summary: Core Design Invariants Preserved Across the Manual

* **Bounded Compute & Watchkeeping Roles:** `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go` Marine `< 140 MB` read-only `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog` \+ `< 350 MB` active RAM, `~9–11.5 W` inside a custom gasketed `IP65/IP67` marine container `~£12–£22` with bottom glands, `100–150 mm` drip loops, screwed-down `256 GB` `SK hynix BC711` `M.2 2230` `NVMe` SSD `HFM256GD3GX013N BC` at `£19.99`, `microSD` empty in active duty per `microSD > NVMe > eMMC`, and `Wi-Fi 6` `rfkill`\-blocked offshore) handles continuous headless watchkeeping; `Zero` acts strictly as a downstream display/media/docked-leisure consumer; `Intel Core i5-7500` primary (`i5-8600K` & `i5-9600K` alternatives on `ASRock H370M-ITX/ac` capped at `45W` PL1 / `65W` PL2, `1 TB` PCIe 3.0 x4 NVMe) handles marine/docked/AI compute; and your `ASRock Z370 / i5-9600K` (`32 GB DDR4-3600`, `Samsung 970 PRO` `AX_STM`, `128 GB` USB `AX_LTM`, `GTX 980 Ti` 250W Maxwell SM 5.2 `580.196.11`) remains strictly ashore for development/bench work (`S3` `~2.5 W`, `102B` WoL \+ `40B` `WakeSync` \+ `AX_READY`, `P05` off-grid mapplotting cap, `P0` consolidation gated on `Docked + external_power_receiving == 1`).  
* **Deterministic Forwarding, Dual Displays & Docked Mode 3:** Atomic, XOR-checksummed, `\r\n`\-terminated one-way UDP NMEA (`!AIVDM` / `!AIVDO`, `<= 512` bytes, no return handshake) feeds `AIS-catcher -x` on `Zero` with local-only `-N` binding and per-stream staleness watchdogs (`GNSS <= 5 s`, `Nav/Radar <= 2 s`, `AIS <= 600 s`). Both dry-cabin `ZSUS 10.5"` (`1920×1280`, `15:10`) monitors run in `TRANSIT` (`Monitor 1` `OpenCPN` \+ **mandatory `o-charts` `oeSENC`**; `Monitor 2` `AIS-catcher -x` default / `Mode 2` / single-app `mpv` or `flac_ax`, games/desktop locked), while `Docked Mode 3` (`3A/3B/3C`) boots clean `Piccolo-2go` (`zero marine daemons`) under the **Un-Tiled Single-Focus Rule**, alongside exterior junction-box `CrowPanel 5.79"` (`792 × 272` B/W e-paper, dual `SSD1683`, `ESP32-S3`, `3.3V` / `3.63V` max logic, `10–12 px` / `20–24 px` bilevel typography, `< 20` custom glyphs, `## ... ##` / `[o ◎ ...]` B/W urgency polarity, string sanitization, and `Menu` / `Dial` / `Exit` across Screens `0–4`).  
* **Power Rails, Step-Up Efficiency & On-Demand Starlink:** `Fogstar Drift 12V 280Ah` (`~2,867 Wh` usable @ `80%` DoD, `500A` shunt, `35 mm²` `100A–150A` `MRBF`), `250W–300W` UK solar (`Victron SmartSolar MPPT 100/30`), `30A` alternator DC-DC, **three separate synchronous `12.8V -> 5.0V 5A` (`25W`) buck rails** (`16 AWG`, `3A–5A` blade fuses, `100–150 mm` drip loops, `230V` AC separation) for `Cubie` (`Rail 1`), `Zero` (`Rail 2`), and `10.5"` panels \+ `5V` USB speaker power/charging (`Rail 3`), `10 AWG` / `14 AWG` `VIN1+VIN2` `24V` DC-ATX (`RCNUN` \+ `PICO-BOX X7-ATX-500`), and **on-demand-only Starlink Standard (Gen 3 / V4)** on a marine mobility mount via switched synchronous `12.8V -> 57V` step-up (`0 W` when off).  
* **Subsystems & Seamanship:** Mandatory `o-charts` (`oeSENC` vector charts, `~£20–£35`/region lifetime one-off license, 1 yr updates included, never expire); `GX1400GPS/E` (`$CDDSC`/`$CDDSE` via optocoupled RS-422 `4800` baud; Ofcom Ship Radio Licence \+ RYA SRC) \+ `1 × RTL-SDR Blog V4L` (`518/490 kHz` NAVTEX & HF Weatherfax/RTTY on separate MF/HF whip/loop `>= 2 m` from VHF TX); `JCALLY JM6 Pro` (`/run/lock/ax-dac.lock`) \+ **4-Tier Cabin Speakers** (`1. Charge 6`, `2. ULT Field 3` secured, `3. Sony XPs` `~£25` ea used tied in tight space with no sound once battery dies even on `3.5 mm` jack, `4. Pebble V2` glued down); `5 m` `12V` `IP65/IP67` `RGB+CCT` circadian cabin strip; `0 W` `316L` Hebridean windvane (`Qty 2` spares) mutually exclusive with `Pypilot` (`StandbyAtBoot`); `2-Cubby Apollo 60L` (`1-Cubby 30L` option; Option 3 not recommended) RO watermaker \+ `0 W` manual foot-pump \+ post-tank `10"` carbon taste filter \+ `3–5 min` carbon flush/bisulfite pickling \+ isolated vs. non-isolated `12V->24V` step-up rules; and `65 L` freezer (`-18.0 °C`, `Eco 45W`, `10–15 cm` clearance) / `Alpicool GE50` \+ `0 W` `36QT` coolbox \+ RO compressor hold \+ docked `25%–30%` provisioning (`3.0 L/person/day` temperate / `3.5 L` tropical).
