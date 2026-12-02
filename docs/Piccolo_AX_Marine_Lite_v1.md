# **Piccolo-AX Marine-Lite — Version 1 (`v1`)**

## **Complete Lean Marine Specification Cross-Referenced With `v5.69` Main (Non-GPU Scope)**

The Silicon Preservation Society (AX) — galaxywarriordad presents **Piccolo-AX Marine-Lite `v1`**, cross-referenced against the full **`v5.69`** main specification and retaining **all sections, subsystems, guardrails, protocols, plumbing, radio/MSI/AIS rules, cold-chain rules, stowage rules, lighting calibration, and UK costing—excluding functions and hardware explicitly dedicated to discrete GPU compute (`70W` Low-Profile `RTX 3050 6GB` / discrete-GPU Mode 3/4 heavy GPU offloading)**.

Designed for `26–40 ft` cruising yachts (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40` with hulls `8+` years old), `Marine-Lite v1` builds the complete marine foundation first using integrated **Intel UHD 630** (`KMS/DRM` \+ `QSV`) on the **ASRock H370M-ITX/ac** (`i5-8600K`/`9600K` capped at `45W` PL1 / `65W` PL2), the **Radxa Cubie A5E** (`Piccolo-2go` Marine, `~9–11.5 W` headless watchkeeping), the **3-box vertical-to-horizontal chimney stack** with upward junction fans, individual condensation traps, and top flexible hydroponic tubing diverter, a **paired `x2` Seeed Studio XIAO ESP32-C3** soldered watchdog/sensor assembly (no breadboards on the boat), a **5 m `12V` `IP65/IP67` `RGB+CCT` perimeter cabin LED strip** in an angled aluminum extrusion channel with frosted diffuser and airline circadian calibration, a **65 L freezer \+ 36QT passive coolbox** cold chain, a **2-Cubby Apollo 60L RO** watermaker, and a **0 W Hebridean 316L** windvane with **Quantity 2** mechanical spare kits.

---

# **1\. System Architecture & Operating Modes (`Marine-Lite v1`)**

## **1.1 Core Hardware Architecture & Vessel Target Profile**

The boat-bound compute stack uses an **ASRock H370M-ITX/ac** Mini-ITX motherboard (`170 × 170 mm`, `LGA1151`, `DDR4-2666`, dual Intel GbE `I219V` `eth0` with WoL \+ `I211AT` `eth1`, dual xHCI USB controllers via Intel H370 PCH \+ ASMedia ASM3142, and `2A/24W` Water Pump 4-pin PWM header) paired with an **Intel Core i5-8600K or i5-9600K** (`BIOS P3.10+` required for `9600K`, capped at `45W` PL1 / `65W` PL2 in EFI), a low-profile CPU cooler (`<= 47 mm` clearance, `Thermalright AXP90-X47` or `Noctua NH-L9i`), and a **1 TB PCIe 3.0 x4 NVMe SSD** in the Ultra M.2 slot for primary OS and `AX_STM` state persistence.

In **`Marine-Lite v1`**, there is **no discrete NVIDIA graphics card (`RTX 3050 6GB` excluded from `v1`)**. All chart rendering, display output, and media decode run on **integrated Intel UHD 630 (`KMS/DRM` \+ `QSV`)** and `P05` / `AutomatedP8`, paired with the **Radxa Cubie A5E** (`Piccolo-2go` Marine, `~9–11.5 W` headless auxiliary node), the **3-box chimney stack \+ individual condensation traps \+ top flexible hydroponic tubing diverter**, cold-chain/RO interlocks, and the **0 W Hebridean 316L** windvane. The NMEA 2000 backbone uses an active CAN-to-USB/SPI interface (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd` SocketCAN `can0`, avoiding the discontinued OpenMarine CAN USB Stick) over persistent `udev` rules on `Cores 2–4` and `Core 5`. The ashore `Z370` ATX workstation (`i5-9600K`, `32 GB DDR4-3600`, `Samsung 970 PRO` NVMe SSD, `GTX 980 Ti`) remains strictly ashore for development.

* **Mode 1: Core Nav & Telemetry Only (`~12W`)**  
  * *State:* Severe power deficit or extreme storm survival.  
  * *Active Hardware:* Low-power NMEA 2000 backbone (`Micro-C` / `DeviceNet` `120 Ω` end resistors, isolated from `12.8V` house power via `12.8V -> 5.0V` / isolated CAN interface), `Radxa Cubie A5E` / `Piccolo-2go` Marine auxiliary node (`~9–11.5 W`), GNSS receiver, Class B AIS transponder with full AIS reception/decoding, depth sounder, and `Hebridean 316L` windvane (`0W` self-steering).  
  * *Suspended:* Primary `ASRock H370M-ITX/ac` compute node (`AX_STM`), high-draw NVMe operations, cold-chain active compression, and RO watermaker.  
* **Mode 2: Balanced Ocean Passage (`~45W - 85W`)**  
  * *State:* Standard day/night cruising under nominal `300W–600W` solar yield.  
  * *Active Hardware:* Core NMEA 2000 navigation telemetry (`PGNs 127250, 127251, 127257, 127258, 128259, 128267, 129025, 129026, 129029, 129283, 129284, 129285, 130306, 130310, 130311, 130312, 127488, 127489`) and full AIS target reading/decoding (`PGNs 129794, 129038, 129039, 129793, 129798, 129802` and NMEA 0183 `!AIVDM`/`!AIVDO`/`Standard Horizon GX1400GPS/E` DSC feeds), `ASRock H370M-ITX/ac` in low-power state (`i5-8600K`/`9600K` capped at `45W` PL1), `65L` portable freezer in `Eco 45W` duty cycle, continuous `5 m` `12V` `IP65/IP67` `RGB+CCT` perimeter cabin LED strip in angled aluminum extrusion channel with airline circadian profiles and manual/automated PWM control (`~1.2–16W` draw), and scheduled AIS/MSI broadcasts.  
* **Mode 3: High-Compute & Telemetry Ingestion (`Lite` CPU/iGPU Bound)**  
  * *State:* Peak daytime solar yield (`> 400W` active input) with `ASRock H370M-ITX/ac` operating up to its `65W` PL2 cap on CPU cores \+ `Intel UHD 630` (`KMS/DRM` \+ `QSV`) without discrete GPU load; heavy local GPU AI inference, GPU computer vision, and heavy discrete-GPU GRIB crunching are deferred to docked/shore-power windows or a later full GPU build.  
* **Mode 4: Full Marine Integration / Peak Solar Burst (`Lite` Envelope)**  
  * *State:* Solar saturation / excess battery capacity (`> 13.6V` on LiFePO4 bank).  
  * *Active Hardware:* Active `Lite` compute and telemetry workloads running alongside the `Apollo 60L` RO watermaker (`2-Cubby` configuration) via automated high-pressure pump relay and maximum cold-chain pull-down, with `freezer_inhibit_during_ro` active.

---

# **2\. Efficiency, Safety & Determinism Guardrails**

The `Marine-Lite v1` architecture enforces strict power and real-time deterministic guardrails:

* **Auxiliary & Sleep Power:** `Radxa Cubie A5E` operates at `~9–11.5 W` using a `< 140 MB` read-only `SquashFS zstd` root filesystem paired with `1024 MB` `LZ4 ZRAM`, leaving the internal microSD slot empty to eliminate card wear. `Wi-Fi 6` is `rfkill`\-blocked offshore to save power. Primary node `S3` sleep draws `~2.5 W`.  
* **Graphics & Media Path (`Lite`):** Uses `P05` / `AutomatedP8` plus `Intel UHD 630` (`KMS/DRM` \+ `QSV`) rather than a discrete NVIDIA GPU.  
* **Cold-Chain & Power Budget Guardrails:**  
  * *Active Freezer Target:* `65 L` portable freezer targeting `-18.0 °C`, pre-cooled via `240V AC` shore power for `12–24h` prior to departure. Outer non-vented surfaces are wrapped in high-density closed-cell foam board with `>= 10–15 cm` clearance around compressor heat exchanger vents. Operates in `Eco 45W` mode with a strict limit of `1` lid opening/day, and applies `freezer_inhibit_during_ro` during RO pump runs.  
  * *Passive Coolbox Staging:* `36QT` (`~34 L`, `~66 × 37 × 37 cm`) `0 W` passive coolbox sized for a `2`\-person baseline (`max 4` crew), pre-chilled ashore on Day 1 and receiving evening-to-midday defrost items on Day 2+ to avoid compressor cycles.  
  * *Daily Power Metrics:* `~260–410 Wh/day` (`~330 Wh/day` typical) total cooling draw; `~560–800 Wh/day` (`~675 Wh/day` typical) total quiet offshore system consumption (including `~10–35 Wh/day` for main cabin `RGB+CCT` circadian LED lighting and night-vision controls), yielding `~3.6–5.1` days of standalone operation on the `~2,867 Wh` usable capacity of a `Fogstar Drift 12V 280Ah` LiFePO4 battery bank (`3,584 Wh` nominal).  
  * *Electrical & GPIO Limits:* `40-pin` GPIO `3.3V` logic (`3.63V` max limit). Autopilot governance defaults to `SteeringState::Armed` with `Pypilot` set to `StandbyAtBoot`. The `12V` RO unit draws `~225–265 W` (`~17.6–20.7 A @ 12.8V`).  
* **Concurrency & Determinism:** `2:3:1` and `1:1:4` thread core isolation; `SCHED_FIFO 80` real-time priority; `ScopedDacLock` accessing `/run/lock/ax-dac.lock`. Telemetry latency guardrails: `<= 5000 ms` for GNSS, `<= 2000 ms` for nav/depth/wind/IMU, and `> 600000 ms` marked AIS stale. Coordinates map to `WGS84` with strict `WGS84` validation across all PGNs. Hashing uses `CRC32C` WAL sync prior to entering `S3` sleep. Memory structure is enforced via `static_assert(sizeof(MarineModeConfig) == 512)`, with `< 1 ms` `epoll()` wake times.

---

# **3\. Core `Gemini_AX` Capsule AI Architecture, Hardening & 4-Mode Topology**

The `Gemini_AX` capsule runtime organizes processing into four deterministic modes (`Lite` non-GPU execution):

* **Mode 1 (`ax.mode=ai`, `1:1:4` isolation):** Maintains telemetry via `AxTelemetryFrame` (`128 B`) stored in an `AxTelemetryRing` (`1024` slots × `128 B` \= `128 KiB`) inside `mlock()`\-pinned `tmpfs`. Thread preemption relies on `g_wake_requested`, processing `<= 1024`\-vector `2x` micro-batches. After `>= 300 s` of idle time, sleep consolidation executes. Memory provenance is tagged with `ProvenanceFlags::FromRemDream` or `AdvisoryOnly = 1` when vessel state is `VesselMotionState::Docked && external_power_receiving == 1`, managing a `256`\-entry curiosity queue.  
* **Security, Key Derivation & Workspace Scopes:** Key derivation uses `HKDF-SHA256` (`EVP_PKEY_HKDF`, USB device serial, `32`\-byte `vault.salt`, `"piccolo-ax-gemini-oauth-v3.2"`) wrapped in a `LockedSecretBuffer` and sanitized with `OPENSSL_cleanse()`. Workspace scopes are restricted to `drive.file`, `drive.appdata`, `sheets`, `documents.readonly`, and `generative-language.retriever` within a `<= 512 MB` (`<= 524,288 KB`) `EROFS` budget.  
* **Modes 2–4 & Four-Tier Storage:**  
  * *Mode 2 (`ax.mode=coder`, `2:3:1` core layout):* Executes policy checks via `CapsuleSafetyGuard` (`policy_validator.cpp`) monitored by a `30 s` hardware watchdog (`x2` `XIAO ESP32-C3` pair).  
  * *Mode 3 (`ax.mode=av`, `2:3:1` core layout):* Runs `FullFeatureSynthEngine` (`2.00 ms` boundary) with `requires_separate_xhci_from_dac = true` (discrete GPU VRAM stages omitted in `Marine-Lite v1`).  
  * *Mode 4 (`ax.mode=marine`, `2:3:1` core layout \+ `Cubie A5E`):* Integrates the marine stack without discrete GPU requirements.  
  * *Four-Tier Storage:* `Tier 0` (`4 GB` `DDR4-2666` `tmpfs` on `ASRock H370M-ITX/ac`), `Tier 1` (`1 TB` internal NVMe SSD for `AX_STM` `episodic.wal` with `4 GiB` `f2fs` USB Partition 3 fallback; `Samsung 970 PRO` NVMe on ashore `Z370` dev workstation), `Tier 2` (`128 GB` `AX_LTM` `ext4` \+ `metadata_csum` USB Partition 4 with `65,536` synaptic cap, `decay_ebbinghaus()`, `50`\-vector golden corpus, `quarantine/`, OAuth vault, and `AX_MTM`), and `Tier 3` (`/Piccolo-AX/` & `appDataFolder` on Drive/Sheets).  
  * *Shutdown Sequence:* Executes `S99/S98 -> S10piccolo-sync / K01piccolo-sync -> S03piccolo-memory -> umount -a -r`.

```
       3-BOX CHIMNEY STACK & HYDROPONIC TUBING DIVERTER ROUTING (MARINE-LITE v1)

                     +---------------------------------------+
                     | Summer Window Exhaust / Cabin Diverter | <-- Flexible Hydroponic Tubing
                     +-------------------+-------------------+
                                         ^
                                         |
+----------------------------------------|----------------------------------------+
| TOP BOX (Horizontal - Hottest Compute Box in Lite, 300x250x120mm)              |
|  +-------------------------------------------------------------------+          |
|  |       ASRock H370M-ITX/ac Motherboard (UHD 630 KMS/DRM + QSV)     |          |
|  |  +-----------------------+       +-----------------------------+  |          |
|  |  | CPU Cooler (<= 47mm)  |       | 1 TB NVMe + X7-ATX-500 PSU  |  |          |
|  |  | (Thermalright/Noctua) |       | (No Discrete GPU in v1)     |  |          |
|  |  +-----------------------+       +-----------------------------+  |          |
|  +-------------------------------------------------------------------+          |
|  [Individual Condensation Trap]                                                 |
+----------------------------------------^----------------------------------------+
                                         |  (Upward Junction Fan 2 w/ Drip Baffle)
+----------------------------------------|----------------------------------------+
| MIDDLE BOX (Vertical - Solar MPPT Box, 300x250x120mm)                           |
|  +-------------------------------------------------------------------+          |
|  | Victron SmartSolar MPPT 100/30 (>= 30-50mm Wire Clearance)       |          |
|  +-------------------------------------------------------------------+          |
|  [Individual Condensation Trap]                                                 |
+----------------------------------------^----------------------------------------+
                                         |  (Upward Junction Fan 1 w/ Drip Baffle)
+----------------------------------------|----------------------------------------+
| BOTTOM BOX (Vertical - Power/Busbar Box, 300x250x120mm)                        |
|  +-------------------------------------------------------------------+          |
|  | RCNUN 9-40V->24V 20A (480W) Boost-Buck + 5V Buck + Fuse Busbar   |          |
|  +-------------------------------------------------------------------+          |
|  [Individual Condensation Trap]                                                 |
|                   ^                                                             |
+-------------------|-------------------------------------------------------------+
                    |  (Downward Shielded Intake w/ Mesh Screen)
             Cool Cabin Air
```

---

# **4\. Hardware, Enclosures, Stowage Hierarchy, Watchdog Pair, Lighting, Solar & Cold Chain**

## **4.1 3-Box Vertical-to-Horizontal Chimney Stack, Traps, Diverter & Cabin Lighting**

All in-cabin compute, power, and fusing hardware are housed inside **3 IP65 ABS junction boxes (`300 × 250 × 120 mm`, `~£23.30` each)** arranged in a bottom-to-top vertical-to-horizontal chimney stack with upward junction fans, individual condensation traps, and a top flexible hydroponic tubing diverter:

* **Bottom Box (Vertical — `300 × 250 × 120 mm`):** Houses the `RCNUN 9–40V to 24V 20A (480W)` IP67 boost-buck converter on an aluminum heat-spreader plate, `2× 12.8V -> 5.0V 5A` buck converters, and insulated `+12.8V` & `GND` busbars (`>= 15 mm` lid clearance; `40–45A` / `35–40A` / `10–15A` / `3–5A` marine LED fuses, including `3A–5A` protection for the main cabin perimeter `RGB+CCT` LED strip). Draws cool cabin air through a downward-shielded intake with a coarse mesh screen and pushes air upward into the middle box via an upward-pushing junction fan.  
* **Middle Box (Vertical — `300 × 250 × 120 mm`):** Houses the `Victron SmartSolar MPPT 100/30` (`186 × 132 × 71 mm`) maintaining `>= 30–50 mm` wire bend clearance below `PV`/`BAT` terminals and `>= 25 mm` heatsink margin. Receives upward airflow from the bottom box and pushes warm air upward into the top box via a second upward-pushing junction fan.  
* **Top Box (Horizontal — `300 × 250 × 120 mm`, Hottest Compute Unit in `v1`):** Houses the horizontal `ASRock H370M-ITX/ac` on brass standoffs (`i5-8600K`/`9600K` capped at `45W` PL1 / `65W` PL2 in EFI, `1 TB` PCIe 3.0 x4 NVMe SSD, `<= 47 mm` low-profile CPU cooler), tied-down harnesses with `100–150 mm` drip loops, and `PICO-BOX X7-ATX-500` PSU (`150 × 85 × 25 mm`).  
* **Individual Condensation Traps & Drip Baffles:** Each of the three boxes (`Bottom`, `Middle`, `Top`) has a dedicated low-point condensation trap/drain at the lowest gravity point of its mounted orientation, plus angled drip baffles/collars around upward pass-throughs so moisture in an upper box drains outward instead of dripping down through fan hubs. In `S3` sleep or low-load passive states (`Mode 1`), the system verifies `0 RPM` passive thermal stability before engaging forced air.  
* **Top Flexible Hydroponic Tubing Diverter:** Exhaust air exits the top horizontal compute box into flexible hydroponic tubing for manual seasonal routing **into the cabin** (reclaiming waste compute heat during cool UK cruising) or **out a small opening window** on hot summer days (sloped outward or fitted with a condensate catch so moisture never drains back into the top box).  
* **Paired `x2` Seeed Studio XIAO ESP32-C3 Watchdog & Sensor Assembly (No Breadboards):** Standardized on **1 pair (`x2`) of Seeed Studio XIAO ESP32-C3** boards (`~£9.50–£13.00` for `x2`; `~£14.50–£27.00` total with stripboard/perfboard, standoffs, and `3.3V`\-isolated driver/wiring bits) for **Watchdog & Heartbeat Monitor** (`30 s` watchdog / heartbeat monitoring), `3.3V`\-safe sensor reads strictly on **`ADC1` (`GPIO0–GPIO4`)** rather than `ADC2`, and **`3.3V`\-isolated MOSFET/relay stages** (never raw `3.3V` GPIO pins; `3.63V` max limit), with wireless off or tightly gated offshore. Solderless breadboards are strictly prohibited on the boat; both boards are soldered onto a single shared stripboard/perfboard mounted on standoffs inside a dry `Tier 1`/`Tier 2` enclosure with strain-relieved wiring, `100–150 mm` drip loops, and a regulated, fused `5V`/`3.3V` feed (never raw `12.8V` or `24V`).  
* **Single-Run `5 m` `12V` `IP65/IP67` Perimeter Cabin `RGB+CCT` LED Strip & Extrusion Channel:** One continuous `5 m` `12V DC` `IP65/IP67` silicone-encased `RGB+CCT` (`RGBWW`, `2700K–6500K` tunable white \+ full RGB) strip (`~£16–£24`) mounted inside an **angled anodized aluminum extrusion channel with a frosted diffuser**, mechanically screwed or marine-bonded along the upper saloon/cabin perimeter trim. Driven via a flicker-free high-frequency (`>= 20 kHz`) `12V` `RGB+CCT` PWM rotary/wall controller \+ `ESP32-C3` / `Zigbee` bridge with physical manual override, powered from the Bottom Box `+12.8V` busbar via a `3A–5A` marine LED fuse and `18 AWG` (`0.75–1.0 mm²`) twisted-pair cable (`100–150 mm` drip loop), drawing `~10–16 W` at peak task lighting and `~1.2–2.5 W` in deep red or ultra-warm night-watch mode (`~10–35 Wh/day` typical), routed clear of `RTL-SDR V4L` `518/490 kHz` NAVTEX and MF/HF antenna feeds.

| Passage Phase | Color Spectrum / CCT | Brightness | Power Draw | Operational / Circadian Objective |
| :---- | :---- | :---- | :---- | :---- |
| **Boarding / Harbour & Galley Prep** | `5000K–5500K` Crisp Neutral-Cool White | `60–80%` | `~10–16 W` | High-clarity task illumination for stowage checks, cooking, and passage briefings |
| **Daytime Ocean Watch** | `4500K–5000K` Daylight White | `30–50%` | `~4–8 W` | Alert, glare-free ambient cabin fill balanced with natural skylight |
| **Sunset / Dusk Transition** | `2700K -> 2200K` Warm Amber-Gold Ramp (`45–60 min`) | `20–30%` | `~2.5–4.5 W` | Suppresses short-wavelength blue light (`less than 480 nm`) to trigger natural melatonin onset ahead of night watches |
| **Night Watch / Helm Dark Adaptation** | `630–660 nm` Deep Red or `1800K` Ultra-Warm Amber | `5–12%` | `~1.2–2.5 W` | Preserves rhodopsin dark adaptation (`scotopic` night vision) when crew move between cabin and cockpit/companionway |
| **Off-Watch Sleep / Cruise Night** | `2000K` Candlelight Dim or `650 nm` Deep Red | `1–3%` | `less than 1.0 W` / Off | Zero-glare rest environment for off-watch crew in berths |
| **Dawn / Sunrise Wake-Up Ramp** | `640 nm` Red \-\> `2200K` Amber \-\> `4200K` Morning White (`30–45 min`) | `5% -> 45%` | `~1.5–7 W` | Gentle airline-style sunrise simulation that reduces sleep inertia before morning watch handover |

## **4.2 Mandatory Vibration-Proof Marine Input Termination (`PICO-BOX X7-ATX-500` `VIN1`/`VIN2`)**

Standard `7.4 × 5.0 mm` barrel plugs can vibrate loose under ocean passage conditions. Builders must either clamp/tie-down barrel plugs with rigid strain-relief brackets right against the `X7-ATX-500` PCB or solder `14 AWG` (`2.5 mm²`) heat-shrunk leads directly to the `VIN1`/`VIN2` `+` and `-` pads (or install locking `XT60` / `Anderson Powerpole` pigtails), maintaining equal-length parallel branches, verified center-positive `+24.0V` polarity, and `100–150 mm` drip loops between enclosures.

## **4.3 5-Tier Marine Electrical & Electronics Stowage Safety Hierarchy & Mandatory Cross-Tier Rules**

1. **Tier 1 (Optimal — Dedicated Dry Electrical Locker / Nav Station Cabinet Above Knee/Settee Height):** Dedicated dry, ventilated in-cabin electrical locker or nav station cabinet well above knee/settee height, clear of hull sweat and bilge splash, with passive cross-ventilation, downward cable glands, and `100–150 mm` drip loops.  
2. **Tier 2 (Recommended — High In-Cabin Shelf, Upper Settee Backrest, or Overhead Locker Away From Hatches & Ports):** Dry in-cabin stowage mounted high (above knee/berth level, upper locker bulkhead) away from companionways, hatches, portlights, chainplates, and plumbing runs, using ventilated `IP65` ABS enclosures with individual condensation traps and bottom glands.  
3. **Tier 3 (Acceptable With Strict Mitigation — Under-Settee or Under-Berth Dry Compartment Above Bilge Sump):** Dry compartment under settee or berth strictly above bilge sump/sole, isolated from hull sweat with closed-cell foam/air-gap backing, protected from cargo, fitted with bottom glands \+ `100–150 mm` drip loops, and separated from watermaker plumbing/tanks (`Chubby 1/2`).  
4. **Tier 4 (Restricted — Cockpit / External Bulkhead Zones for Certified `IP65/IP67` Sealed Assemblies Only):** Permitted strictly for self-contained, weatherproof `IP65/IP67` assemblies (such as `Radxa Cubie A5E` \+ `BC711` NVMe in custom `IP65/IP67` housing) with bottom glands, drip loops, and conformal coating—never for `IP20` motherboards, DC-ATX PSUs, MPPT controllers, or displays.  
5. **Tier 5 (Prohibited — Bilge, Engine Bay Heat/Oil Zones, Anchor Locker, and Below-Sole/Knee-Level Wet Zones):** Prohibited for all compute, power conversion, MPPT, and fuse enclosures—including bilges, sole footwells prone to green water, unvented engine bays, chain lockers, and locations directly beneath leaking deck fittings or RO plumbing.  
* **Cross-Tier Rules:** Mount enclosures with downward-facing cable glands and `100–150 mm` drip loops; keep high-current fuses near the `12.8V` LiFePO4 source with insulated busbar covers; apply `MG Chemicals 419D/422B` conformal coating to `IP20` PCBs (masking connectors and heatsinks) and place desiccant inside sealed `IP65/IP67` housings; stow the `65 L` freezer (`-18.0 °C`, `Eco 45W`, `freezer_inhibit_during_ro` via `NC` relay on a `2–3A` fused switched RO sense line) and `36QT` (`0 W`) coolbox low and central under settee/berth joinery wrapped in closed-cell foam with `>= 10–15 cm` unobstructed compressor airflow clearance.

---

# **5\. Fresh Water Desalination & Provisions Logistics**

* **Apollo 60L RO Watermaker Plumbing (`2-Cubby` Configuration):** Uses a `0 W` manual foot pump feeding `Chubby 1` (`30 L` tank). Seawater is drawn via a `SEAFLO 51` booster pump through `10"` `20 µm` and `5 µm` pre-filters past a `10 psi` safety switch into a `Pumptec 107SS` high-pressure pump (`.105` cam operating at `800–850 psi`, protected by a `950–1,000 psi` PRV) feeding a `Dow FilmTec SW30-2521` or `SW30-2514` membrane assembly. Output monitoring includes a `Watson 63 mm` pressure gauge, `Genebre Art 2225` needle valve, `HM Digital DM-2` dual TDS meter, and `LZM-6T` flowmeter delivering fresh water to `Chubby 2` (`30 L` tank) through a post-tank `10"` coconut-shell carbon taste filter prior to galley distribution.  
* **Water Rationing, Produce & Strapping:** Enforces `3.0 L` to `3.5 L` per person/day plus a `25–30%` safety buffer, sets `seawater_galley_conserve_on = 1` for dishwashing and primary rinsing, separates hardy produce from ethylene-emitting fruit (such as bananas), and anchors both `Chubby 1` and `Chubby 2` (`~30 kg` each when full) with heavy-duty ratchet strapping to structural bulkheads.

---

# **6\. Communications, Emergency Steering & Telemetry Infrastructure**

* **VHF DSC & Radio Certification:** `Standard Horizon GX1400GPS/E` (`Class D DSC`) operated under an `Ofcom` Ship Radio Licence with `RYA Short Range Certificate (SRC)` operator credentials, fed by internal GPS or external `NMEA 0183/2000`.  
* **NAVTEX, HF/WEFAX & MSI:** Automated MSI ingestion via an `RTL-SDR V4L` receiver tuned to `518 kHz` (international English) and `490 kHz` (national language) NAVTEX broadcasts plus `HF Weather Fax (WEFAX)`, tracking the French Niton NAVTEX cessation (`1 January 2027`) and BBC Radio 4 `198 kHz` Longwave Shipping Forecast end (`June 2026`), synchronized with `UK Civil Contingencies` / `Met Office Inshore Waters` and `International SafetyNET EGC`.  
* **Emergency Beacons & `WakeSync`:** Dedicated `406 MHz` Cospas-Sarsat EPIRB plus crew-worn `406 MHz` / AIS PLBs; batch MSI wake cycles transmit a `40B` `WakeSync` packet `90` seconds prior to scheduled broadcast epochs (`next_broadcast_epoch - 90 s`).  
* **Zero-Draw Windvane & Autopilot Fallback:** `Hebridean 316L` (`1.4404` marine stainless steel) pendulum windvane (`0W` continuous) backed by **Quantity 2** complete mechanical spare component kits (`Items 1–6`), with `Pypilot` defaulting to `StandbyAtBoot` and `SteeringState::Armed`. Headless watchkeeping telemetry stays active off-dock while raw audio offload is restricted to `Docked` status with external power receiving enabled.

---

# **7\. Navigational Telemetry, MSI & Security Vault**

* **NMEA 2000 Backbone & PGNs:** Properly terminated `Micro-C` / `DeviceNet` `120 Ω` bus (isolated from `12.8V` house power via `12.8V -> 5.0V` / isolated CAN interface) connected to `Piccolo-2go` Marine (`Radxa Cubie A5E`) and `ASRock H370M-ITX/ac` (`Mode 4`, `Cores 2–4` \+ `Core 5` persistent `udev` / SocketCAN `can0`) via active CAN-to-USB/SPI interfaces (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`; avoiding the discontinued OpenMarine CAN USB Stick). Ingests `PGNs 127250, 127251, 127257, 127258, 128259, 128267, 129025, 129026, 129029, 129283, 129284, 129285, 130306, 130310, 130311, 130312, 127488, 127489` with `<= 5000 ms` GNSS and `<= 2000 ms` nav/depth/wind/IMU freshness guardrails and `WGS84` validation, falling back gracefully to `Mode 1` (`~9–11.5 W` `Cubie A5E`) when the primary node enters `S3` sleep (`~2.5 W`) or powers down.  
* **AIS Decoding, Display & Crew Alerts:** Reads `PGNs 129025, 129026, 129029, 129794, 129038, 129039, 129793, 129798, 129802` and NMEA 0183 `!AIVDM`/`!AIVDO` feeds with a `> 600000 ms` AIS stale-target threshold, `WGS84` normalization, and `MAIANA` hardware/software TX switch hierarchy (no uncommanded TX), rendering on `Signal K`, `OpenCPN`, and `AvNav` (`Core 1` `UHD 630` `KMS/DRM` on `HTNZIR HD156` and read-only `eth1` companion view) with audio alerts on `Core 0` (`SCHED_FIFO 80` \+ `/run/lock/ax-dac.lock` via `ScopedDacLock`).  
* **Security Vault:** Logs, telemetry, and track points hash into an encrypted read-only `/var/vault` partition, mirroring `ax.mode` across the `1 TB` NVMe SSD and `Piccolo-2go` Marine storage.

---

# **8\. `Marine-Lite v1` UK Bill of Materials (`£2,668.40` Total)**

| Hardware Component Description | Specified Model / Variant | Qty | Unit Cost (£) | Line Total (£) | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| **Marine Mini-ITX Motherboard** | `ASRock H370M-ITX/ac` (`LGA1151`, Dual GbE) | 1 | £115.00 | £115.00 | Refurbished/used (`~£98–£159`); `BIOS P3.10+` |
| **Central Processing Unit** | `Intel Core i5-9600K` or `i5-8600K` | 1 | £105.00 | £105.00 | Capped at `45W` PL1 / `65W` PL2 in EFI |
| **Low-Profile CPU Cooler** | `Thermalright AXP90-X47` or `Noctua NH-L9i` | 1 | £38.00 | £38.00 | Height `<= 47 mm` (`~£30–£42`) |
| **System Storage (Primary Node)** | `1 TB PCIe 3.0 x4` Ultra M.2 NVMe SSD | 1 | £55.00 | £55.00 | `~£50–£65`; `AX_STM` and OS persistence |
| **Enclosure Junction Boxes** | `IP65` ABS Enclosure (`300 × 250 × 120 mm`) | 3 | £23.30 | £69.90 | Bottom (Vertical), Middle (Vertical), Top (Horizontal) |
| **Ducting, Fans, Traps & Diverter** | Upward Junction Fans, Drip Baffles, Condensation Traps & Top Hydroponic Tubing | 1 | £28.50 | £28.50 | `~£25–£35`; cabin heat / summer window diverter |
| **ATX DC-DC Power Supply** | `PICO-BOX X7-ATX-500` (`150 × 85 × 25 mm`) | 1 | £62.00 | £62.00 | Mandatory strain-relieved / soldered `14 AWG` `VIN1`/`VIN2` |
| **Industrial Boost-Buck Converter** | `RCNUN 9–40V` to `24V` `20A` (`480W`) `IP67` | 1 | £42.00 | £42.00 | Stabilizes LiFePO4 voltage (`40–45A` upstream fuse) |
| **Solar Charge Controller** | `Victron SmartSolar MPPT 100/30` | 1 | £140.00 | £140.00 | `VE.Direct` telemetry; `>= 30–50 mm` bend clearance |
| **Auxiliary Step-Down Converter** | `12.8V` to `5.0V` `5A` Buck Converter Modules | 2 | £9.50 | £19.00 | Powers `Piccolo-2go` Marine and NMEA/sensor rails |
| **Active Portable Freezer** | `65L` Portable Marine Compressor Freezer | 1 | £320.00 | £320.00 | `-18.0 °C`, `Eco 45W`, `freezer_inhibit_during_ro` |
| **Passive Defrost Coolbox** | `36 QT` (`~34 L`) High-Density Passive Box | 1 | £55.00 | £55.00 | `0 W` draw; evening-to-midday defrost staging |
| **Modular RO Watermaker** | `Apollo 60L` RO System (`2-Cubby` Layout) | 1 | £850.00 | £850.00 | `240W` nominal; automated high-pressure relay |
| **Mechanical Self-Steering** | `Hebridean 316L` Windvane Base Unit | 1 | £450.00 | £450.00 | `0W` continuous mechanical self-steering |
| **Windvane Mechanical Spares** | `Hebridean 316L` Spare Parts & Linkage Kit | 2 | £65.00 | £130.00 | Complete mechanical spares (`Items 1–6`) |
| **Auxiliary Mobile Compute Unit** | `Piccolo-2go` Marine (`Radxa Cubie A5E`) | 1 | £95.00 | £95.00 | `~9–11.5 W` headless low-power watchkeeping |
| **Watchdog & Sensor Pair** | `x2` `Seeed Studio XIAO ESP32-C3` \+ Soldered Perfboard & Standoffs | 1 | £18.00 | £18.00 | No breadboards; `ADC1` (`GPIO0–GPIO4`); `3.3V` isolated |
| **Cabin Perimeter LED & Channel** | `5 m` `12V` `IP65/IP67` `RGB+CCT` Strip in Angled Aluminum Channel \+ `>= 20 kHz` PWM / `ESP32-C3` / `Zigbee` Control | 1 | £36.00 | £36.00 | Fused `3A–5A` off Bottom Box `+12.8V` busbar |
| **Total `Marine-Lite v1` Cost** | **Complete `Marine-Lite v1` Hardware BOM** | — | — | **£2,668.40** | **Saves `£179.99` by deferring `RTX 3050 6GB` GPU** |

---

# **9\. Reassessed Comparison: `Marine-Lite v1` (`£2,668.40`) vs. Commercial Marine Systems**

Matching **`Marine-Lite v1`'s** functional scope commercially—a dedicated marine chart/AIS/NMEA display & gateway, a `~65 L` `12V` marine freezer, a `60 L/hr` RO watermaker, a `316L` windvane with spares, and cabin/night-vision lighting—typically costs **`~£5,500–£9,500+`** at retail marine pricing before custom wiring and ongoing chart/telemetry subscriptions.

| Comparison Dimension | `Marine-Lite v1` (`£2,668.40`) | Commercial Marine Equivalent (`~£5,500–£9,500+`) | Reassessment Verdict |
| :---- | :---- | :---- | :---- |
| **Total Hardware Spend** | **`£2,668.40`** all-in for the complete `v1` hardware BOM | **`~£5,500–£9,500+`** across separate marine electronics, `12V` freezer, RO unit, and windvane/spares | **`Marine-Lite v1` saves roughly `~£2,800–£6,800+`** while keeping modular upgradeability intact. |
| **Power & Heat Discipline** | `~9–11.5 W` `Cubie A5E` watchkeeping, `~2.5 W` `S3` sleep, `45W` PL1 CPU cap, `Eco 45W` freezer with RO inhibit, and 3-box chimney \+ hydroponic cabin heat / window diverter | Commercial MFDs/PCs and separate appliances often lack coordinated power/thermal interlocks or waste heat recovery | **Clear advantage for `v1`** on `~2,867 Wh` usable LiFePO4 autonomy (`~3.6–5.1` days typical quiet offshore). |
| **Serviceability & Transparency** | Deterministic Linux/C++20 (`SCHED_FIFO 80`, `2:3:1`/`1:1:4`), standard replaceable parts, full fuse/trap visibility, and zero vendor lock-in | Closed firmware, proprietary connectors/protocols, and dealer-dependent service | **Clear advantage for `v1`** on hardware preservation, diagnostics, and field repairability. |
| **Heavy GPU AI / Vision / GRIB** | Deferred in `v1` (`Lite`) to save `70W` GPU load and heat; available later when upgrading to the full discrete-GPU build | Dedicated marine MFDs rarely run local GPU AI/vision either, though external marine PCs or cloud services may run heavier weather tools | **Honest trade-off:** `v1` prioritizes rock-solid watchkeeping, energy margin, and low heat over heavy on-passage GPU compute. |

