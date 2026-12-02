# **Piccolo-AX Marine & Piccolo-2go Marine Master Specification**

## **Version 5.69 Canonical Master Architecture & Hardware Blueprint**

The Silicon Preservation Society (AX) — galaxywarriordad presents the Version 5.69 canonical production specification for the off-grid, ocean-going deployment of the **Piccolo-AX Marine (Mode 4 / ax.mode=marine)** compute stack and the accompanying **Piccolo-2go Marine** mobile auxiliary Node. Tailored for 26–40 ft cruising yachts (including Bavaria 38 Cruiser, Jeanneau Sun Odyssey 35, Moody 35, Dufour 375 Grand Large, Contessa 32, Westsail 32, and Valiant 40 with hulls 8+ years old), Version 5.69 updates the in-cabin compute hardware, junction box enclosure thermal architecture, electrical stowage safety hierarchy, and dual-zone cold-chain subsystem to ensure zero-salt ingress and sustained power efficiency under Blue Water passage conditions.

---

# **1\. System Architecture & Operating Modes**

# **1\. System Architecture & Operating Modes**

The boat-bound compute stack features a dedicated ASRock H370M-ITX/ac Mini-ITX motherboard (170 × 170 mm, LGA1151, DDR4-2666 support, dual Intel GbE I219V eth0 with WoL \+ I211AT eth1, dual xHCI USB controllers via Intel H370 PCH \+ ASMedia ASM3142, and a 2A/24W Water Pump 4-pin PWM header) paired with an Intel Core i5-8600K or i5-9600K CPU (BIOS P3.10+ required for 9600K, capped at 45W PL1 / 65W PL2 in EFI), a low-profile CPU cooler (\<= 47 mm clearance, Thermalright AXP90-X47 or Noctua NH-L9i), a 1 TB PCIe 3.0 x4 NVMe SSD in the Ultra M.2 slot for primary OS and AX\_STM state persistence, and a vertical slot-powered Low-Profile NVIDIA GeForce RTX 3050 6GB GPU (70W TDP, \~174 × 69 × 42 mm, braced with rigid 3D-printed/aluminum retention brackets). The NMEA 2000 navigation backbone is driven via an active CAN-to-USB/SPI interface (Actisense NGT-1, slcand, MCP2515 / MCP251xfd SocketCAN can0, avoiding the discontinued OpenMarine CAN USB Stick) over persistent udev rules on Cores 2–4 and Core 5\. Meanwhile, the onshore ASRock Z370 ATX build environment (i5-9600K, 32 GB DDR4-3600, Samsung 970 PRO NVMe SSD, GTX 980 Ti) is strictly retained as the ashore dev workstation.

* **Mode 1: Core Nav & Telemetry Only (\~12W)**  
  * *State:* Severe power deficit or extreme storm survival.  
  * *Active Hardware:* Low-power NMEA 2000 backbone (Micro-C / DeviceNet 120 Ω end resistors, isolated from 12.8V house power via 12.8V \-\> 5.0V / isolated CAN interface), Radxa Cubie A5E / Piccolo-2go Marine auxiliary node (\~9–11.5 W), GNSS receiver, AIS Transponder (Class B) with full AIS reception/decoding, depth sounder, and Hebridean 316L windvane (0W self-steering).  
  * *Suspended:* Primary ASRock H370M-ITX/ac compute node (AX\_STM), high-draw NVMe operations, RTX 3050 GPU, cold-chain active compression, and RO Watermaker.  
* **Mode 2: Balanced Ocean Passage (\~45W \- 85W)**  
  * *State:* Standard day/night cruising under nominal 300W–600W solar yield.  
  * *Active Hardware:* Core NMEA 2000 navigation telemetry (PGNs 127250, 127251, 127257, 127258, 128259, 128267, 129025, 129026, 129029, 129283, 129284, 129285, 130306, 130310, 130311, 130312, 127488, 127489\) and full AIS target reading/decoding (PGNs 129794, 129038, 129039, 129793, 129798, 129802 and NMEA 0183 \!AIVDM/\!AIVDO/Standard Horizon GX1400GPS/E DSC feeds), ASRock H370M-ITX/ac in low-power state (i5-8600K/9600K capped at 45W PL1), low-profile RTX 3050 6GB idle/offloaded, 65L portable freezer operating in Eco mode (45W duty cycle), and scheduled AIS/MSI broadcasts.  
* **Mode 3: High-Compute & AI Ingestion (\~110W \- 165W)**  
  * *State:* Peak daytime solar yield (\> 400W active input), localized weather model generation (ECMWF/GFS GRIB ingestion), oceanographic computer vision processing, or bulk neural model inference.  
  * *Active Hardware:* ASRock H370M-ITX/ac operating at 65W PL2 cap, Low-Profile RTX 3050 6GB fully engaged (70W TDP), high-throughput PCIe NVMe operations, and active real-time data sync.  
* **Mode 4: Full Marine Integration / Peak Solar Burst (\~180W \- 240W)**  
  * *State:* Solar saturation / excess battery capacity (\> 13.6V on LiFePO4 bank).  
  * *Active Hardware:* All Mode 3 workloads active simultaneously with the Apollo 60L Reverse Osmosis (RO) Watermaker (2-Cubby configuration) operating via automated high-pressure pump relay, alongside maximum cold-chain pull-down.

---

# **2\. Efficiency, Safety & Determinism Guardrails**

The system architecture maintains strict power budgets and deterministic runtime metrics. The Radxa Cubie A5E operates at \~9–11.5 W using a \< 140 MB read-only SquashFS zstd root filesystem paired with 1024 MB LZ4 ZRAM, leaving the internal microSD slot empty to eliminate card wear. Wi-Fi 6 is rfkill-blocked offshore to save power. System S3 sleep draws \~2.5 W. Media decoding utilizes P05 / AutomatedP8 plus UHD 630 KMS/DRM and QSV. The low-profile 70W RTX 3050 6GB provides superior efficiency compared to older 120W GTX 1660-series or 250W GTX 980 Ti desktop cards.

## **Cold-Chain & Power Budget Guardrails**

* **Active Freezer Target:** 65 L portable freezer targeting \-18.0 °C, pre-cooled via 240V AC shore power for 12–24h prior to departure. Outer non-vented surfaces are wrapped in high-density closed-cell foam board with \>= 10–15 cm clearance around compressor heat exchanger vents. Operates in Eco 45W mode with a strict limit of 1 lid opening/day. System automation applies freezer\_inhibit\_during\_ro during RO pump runs.  
* **Passive Coolbox Staging:** 36QT (\~34 L, \~66 × 37 × 37 cm) 0 W passive coolbox sized for 2-person baseline (max 4 crew). Pre-chilled ashore on Day 1, receiving evening-to-midday defrost items on Day 2+ to avoid compressor cycles.  
* **Daily Power Metrics:** \~260–410 Wh/day (\~330 Wh/day typical) total cooling draw; \~560–800 Wh/day (\~675 Wh/day typical) total quiet offshore system consumption. Yields \~3.6–5.1 days of standalone operation on the \~2,867 Wh usable capacity of a Fogstar Drift 12V 280Ah LiFePO4 battery bank.  
* **Electrical & GPIO Limits:** 40-pin GPIO 3.3V logic (3.63V max limit). Autopilot governance defaults to SteeringState::Armed with Pypilot set to StandbyAtBoot. The 12V RO unit draws \~225–265 W (\~17.6–20.7 A @ 12.8V).  
  * **Concurrency & Determinism:** 2:3:1 and 1:1:4 thread core isolation; SCHED\_FIFO 80 real-time priority; ScopedDacLock accessing /run/lock/ax-dac.lock. Telemetry latency guardrails: \<= 5000 ms for GNSS, \<= 2000 ms for nav/depth/wind/IMU, and \> 600000 ms marked AIS stale. Coordinates map to WGS84 with strict WGS84 validation across all PGNs. Hashing uses CRC32C WAL sync prior to entering S3 sleep. Memory structure enforced via static\_assert(sizeof(MarineModeConfig) \== 512). Low preemption delay via \< 1 ms epoll() wake times.

---

# **3\. Core Gemini\_AX Capsule AI Architecture, Hardening & 4-Mode Topology**

The Gemini\_AX capsule runtime organizes processing into four deterministic modes. Mode 1 (ax.mode=ai, 1:1:4 isolation) maintains telemetry via AxTelemetryFrame (128 B) stored in an AxTelemetryRing containing 1024 slots × 128 B \= 128 KiB inside mlock()-pinned tmpfs. Thread preemption relies on g\_wake\_requested, processing \<= 1024-vector 2x micro-batches. After \>= 300 s of idle time, sleep consolidation executes. Memory provenance is tagged with ProvenanceFlags::FromRemDream or AdvisoryOnly \= 1 when vessel state is VesselMotionState::Docked \&amp;\&amp; external\_power\_receiving \== 1, managing a 256-entry curiosity queue. Key derivation utilizes HKDF-SHA256 (EVP\_PKEY\_HKDF, USB device serial, 32-byte vault.salt, "piccolo-ax-gemini-oauth-v3.2") wrapped in a LockedSecretBuffer and sanitized with OPENSSL\_cleanse(). Workspace scopes are restricted to drive.file, drive.appdata, sheets, documents.readonly, and generative-language.retriever within a \<= 512 MB (\<= 524,288 KB) EROFS budget.  
Mode 2 (ax.mode=coder, 2:3:1 core layout) executes policy checks via CapsuleSafetyGuard (policy\_validator.cpp) monitored by a 30 s ESP32-C3 hardware watchdog. Mode 3 (ax.mode=av, 2:3:1 core layout) runs Core1UpscaleStage (\< 64 MB VRAM) and FullFeatureSynthEngine (2.00 ms boundary) with requires\_separate\_xhci\_from\_dac \= true. Mode 4 (ax.mode=marine, 2:3:1 core layout \+ Cubie A5E) integrates the marine stack. Storage follows a Four-Tier hierarchy: Tier 0 (4 GB DDR4-2666 tmpfs on ASRock H370M-ITX/ac), Tier 1 (1 TB internal NVMe SSD for AX\_STM episodic.wal with 4 GiB f2fs USB Partition 3 fallback; Samsung 970 PRO NVMe on ashore Z370 dev workstation), Tier 2 (128 GB AX\_LTM ext4 \+ metadata\_csum USB Partition 4 with 65,536 synaptic cap, decay\_ebbinghaus(), 50-vector golden corpus, quarantine/, OAuth vault, and AX\_MTM), and Tier 3 (/Piccolo-AX/ \&amp; appDataFolder on Drive/Sheets). Shutdown sequence executes S99/S98 \-\> S10piccolo-sync / K01piccolo-sync \-\> S03piccolo-memory \-\> umount \-a \-r.

```
                  AIR FLOW & THERMAL ROUTING (COMPUTE BOX)
                  
  Low Intake Duct                                      High Exhaust Duct
  (Coarse Mesh Screen)                                 (120mm High-Pressure PWM Fan)
       |                                                            ^
       v                                                            |

+------|------------------------------------------------------------|------+
|---|
|                                                                          |
|    +---------------------------------------------------------------+     |
|    |               ASRock H370M-ITX/ac Motherboard                 |     |
|    |                                                               |     |
|    |   +-----------------------+     +-------------------------+   |     |
|    |   | CPU Cooler (<= 47mm)  |     | LP RTX 3050 6GB (70W)   |   |     |
|    |   | (Thermalright/Noctua) |     | (Braced with Brackets)  |   |     |
|    |   +-----------------------+     +-------------------------+   |     |
|    +---------------------------------------------------------------+     |
|                                                                          |
|  [Low-Point Condensation Drain]        [Low-Point Condensation Drain]    |
+--------------------------------------------------------------------------+
```

# **4\. Hardware, Enclosures, Electrical Stowage Hierarchy, GPU Policy, Solar & Cold Chain**

* **In-Cabin ABS Enclosures:** All compute, power, and fusing hardware are enclosed inside 3 IP65 ABS junction boxes (300 × 250 × 120 mm, \~£23.30 each).  
  * **Box 1 (Compute Box):** Houses horizontal ASRock H370M-ITX/ac motherboard on brass standoffs, vertical slot-powered Low-Profile RTX 3050 6GB (70W TDP) braced with rigid retention brackets, low-profile CPU cooler (\<= 47 mm), PICO-BOX X7-ATX-500 PSU (150 × 85 × 25 mm), tied-down harnesses with 100–150 mm drip loops, dual opposite-side 100–125 mm flexible U-bend ducts (low coarse mesh intake screen, high exhaust driven by a high-static-pressure 120 mm radiator PWM fan on the motherboard's 2A/24W pump header), low-point drip drains, and S3 sleep 0 RPM passive thermal verification.  
* **Box 2A (Solar Charge Controller):** Houses Victron SmartSolar MPPT 100/30 (186 × 132 × 71 mm) maintaining \>= 30–50 mm wire bend clearance below PV/BAT terminals and \>= 25 mm heatsink margin.  
  * **Box 2B (Power Conversion & Fusing):** Houses RCNUN 9–40V to 24V 20A (480W) IP67 boost-buck converter on an aluminum heat-spreader plate, 2× 12.8V to 5.0V 5A buck converters, and insulated \+12.8V \&amp; GND busbars with \>= 15 mm lid clearance and 40–45A / 35–40A / 10–15A / 3–5A marine-grade LED fuses.  
* **Mandatory Vibration-Proof Marine Input Termination on PICO-BOX X7-ATX-500:** Standard 7.4 × 5.0 mm barrel plugs can vibrate loose under ocean passage conditions. Builders must either clamp/tie-down barrel plugs with rigid strain-relief brackets right against the X7-ATX-500 PCB or solder 14 AWG (2.5 mm²) heat-shrunk leads directly to the VIN1/VIN2 \+ and \- pads (or install locking XT60 / Anderson Powerpole pigtails), maintaining equal-length parallel branches, verified center-positive \+24.0V polarity, and 100–150 mm drip loops between Box 2B and Box 1\.

## **Marine Electrical & Electronics Stowage Safety Hierarchy**

1. *Low Intake Duct:* Fitted with a stainless-steel coarse mesh screen to capture debris and block moisture travel.  
   2. *High Exhaust Duct:* Driven by a high-static-pressure 120 mm radiator PWM fan wired directly to the motherboard's 2A/24W pump header.  
   * *Condensation Control:* Low-point drip drains integrated into the bottom lip of each U-bend. In S3 sleep or low-load passive states (Mode 1), the system verifies 0 RPM passive thermal stability before engaging forced air.  
* **Box 2 & 3 (Power, MPPT & Fuse Box):**  
  * Houses the Victron SmartSolar MPPT 100/30 charge controller.  
  * RCNUN 9-40V to 24V 20A (480W) IP67 industrial wide-input boost-buck converter.  
  * PICO-BOX X7-ATX-500 high-power DC-DC ATX power supply unit. Mandatory vibration-proof marine input termination: standard 7.4 x 5.0 mm barrel plugs can vibrate loose under ocean passage conditions. Builders must either clamp/tie-down the barrel plugs with rigid strain-relief brackets right against the X7-ATX-500 PCB or solder 14 AWG (2.5 mm²) leads with heatshrink directly to the board's VIN1/VIN2 \+ and \- pads (or terminate via a locking XT60 / Anderson Powerpole pigtail) while preserving equal-length parallel branches, verified center-positive \+24.0V polarity, and 100–150 mm drip loops between Box 2 and Box 1\.  
  * Step-down 12.8V to 5.0V 5A buck converters for auxiliary instrumentation and SBC power.  
  * Isolated fused busbar circuits equipped with marine-grade LED failure indication fuses.

## **Marine Electrical & Electronics Stowage Safety Hierarchy**

To protect compute, power, and navigational electronics against moisture, salt spray, thermal stress, and hull sweat, installations must strictly adhere to the following 5-tier stowage hierarchy:

1. **Tier 1 (Optimal — Dedicated Dry Electrical Locker / Nav Station Cabinet Above Knee/Settee Height):** Dedicated dry, ventilated in-cabin electrical locker or nav station cabinet well above knee/settee height, clear of hull sweat and bilge splash, with passive cross-ventilation, downward cable glands, and 100–150 mm drip loops.  
2. **Tier 2 (Recommended — High In-Cabin Shelf, Upper Settee Backrest, or Overhead Locker Away From Hatches & Ports):** Dry in-cabin stowage mounted high (above knee/berth level, upper locker bulkhead) away from companionways, hatches, portlights, chainplates, and plumbing runs, using ventilated IP65 ABS enclosures with dual U-bend splash traps and bottom glands.  
3. **Tier 3 (Acceptable With Strict Mitigation — Under-Settee or Under-Berth Dry Compartment Above Bilge Sump):** Dry compartment under settee or berth strictly above bilge sump/sole, isolated from hull sweat with closed-cell foam/air-gap backing, protected from cargo, fitted with bottom glands \+ 100–150 mm drip loops, and separated from watermaker plumbing/tanks (Chubby 1/2).  
4. **Tier 4 (Restricted — Cockpit / External Bulkhead Zones for Certified IP65/IP67 Sealed Assemblies Only):** Permitted strictly for self-contained, weatherproof IP65/IP67 assemblies (such as Radxa Cubie A5E \+ BC711 NVMe in custom IP65/IP67 housing) with bottom glands, drip loops, and conformal coating—never for IP20 motherboards, GPUs, DC-ATX PSUs, MPPT controllers, or displays.  
5. **Tier 5 (Prohibited — Bilge, Engine Bay Heat/Oil Zones, Anchor Locker, and Below-Sole/Knee-Level Wet Zones):** Prohibited for all compute, power conversion, MPPT, and fuse enclosures—including bilges, sole footwells prone to green water, unvented engine bays, chain lockers, and locations directly beneath leaking deck fittings or RO plumbing.

## **Mandatory Cross-Tier Installation Rules**

* **Gland Orientation & Drip Loops:** Mount enclosures vertically with downward-facing cable glands; maintain 100–150 mm drip loops on all entering/exiting wiring harnesses.  
* **Power Isolation & Conformal Coating:** Keep high-current fuses close to the 12.8V LiFePO4 source with insulated busbar covers. Apply MG Chemicals 419D/422B conformal coating to IP20 PCBs (masking connectors and heatsinks) and place desiccant packs inside sealed IP65/IP67 housings.  
* **Cold-Chain Stowage & Ventilation:** Stow active 65 L freezer (-18.0 °C, Eco 45W, freezer\_inhibit\_during\_ro triggered via NC relay on a 2–3A fused switched RO sense line) and passive 36QT (0W) coolbox low and central under settee/berth joinery. Wrap non-vented faces with high-density closed-cell foam board and cut custom ventilation openings in joinery to maintain \>= 10–15 cm unobstructed compressor airflow clearance.

---

# **5\. Fresh Water Desalination & Provisions Logistics**

## **5.1 Apollo 60L RO Watermaker Plumbing & Desalination Architecture**

Desalination uses a 0 W manual foot pump feeding Chubby 1 (30 L tank). Seawater is drawn via a SEAFLO 51 booster pump through 10" 20 µm and 5 µm pre-filters past a 10 psi safety switch into a Pumptec 107SS high-pressure pump (.105 cam operating at 800–850 psi, protected by a 950–1,000 psi PRV). High pressure feeds a Dow FilmTec SW30-2521 or SW30-2514 membrane assembly. Output monitoring includes a Watson 63 mm pressure gauge, Genebre Art 2225 needle valve, HM Digital DM-2 dual TDS meter, and LZM-6T flowmeter delivering fresh water to Chubby 2 (30 L tank), which passes through a post-tank 10" coconut-shell carbon taste filter prior to galley distribution.

```
                       DUAL-ZONE COLD-CHAIN INTEGRATION
                       
+----------------------------------+    +----------------------------------+
|      36 QT PASSIVE COOLBOX       |    |      65 L ACTIVE FREEZER        |
|  (0 W Power Draw / ~34 L Vol)    |    |   (-18.0 °C / Eco 45 W Duty)     |
|                                  |    |                                  |
|  * 2-Person Baseline (Max 4)     |    |  * Micro-Compressor Subsystem    |
|  * Evening-to-Midday Defrost     |    |  * Integrated `freezer_inhibit`  |
|  * High-Density Foam Insulation  |    |  * >= 10-15 cm Airflow Clearance |
+----------------------------------+    +----------------------------------+
|           STOWED LOW & CENTRAL UNDER SETTEE / BERTH STRUCTURE            |
+--------------------------------------------------------------------------+
```

## **5.2 Water Rationing, Produce Storage & Structural Strapping**

Freshwater planning enforces 3.0 L to 3.5 L per person/day plus a 25–30% safety buffer. System state sets seawater\_galley\_conserve\_on \= 1 for dishwashing and primary rinsing. Hardy produce is stored separately from ethylene-emitting fruit (e.g. bananas). Both Chubby 1 and Chubby 2 tanks (\~30 kg mass each when full) are anchored with heavy-duty ratchet strapping to structural bulkheads.

---

# **6\. Communications, Emergency Steering & Telemetry Infrastructure**

## **Radio, MSI Ingestion & Marine Electronics**

---

# **7\. Weight & Displacement (Pound-for-Pound Comparison)**

Transitioning to the v5.69 specification optimizes weight distribution, achieving critical displacement savings over legacy builds while expanding compute capability.

```
                             POWER ARCHITECTURE
                             
      [Solar Panels (300W-600W)]            [12.8V LiFePO4 Battery Bank]
                  |                                      |
                  v                                      v
       +--------------------+                 +--------------------+
       | Victron SmartSolar |                 | Fused Main Busbar  |
       |    MPPT 100/30     |                 |  Circuit Network   |
       +---------+----------+                 +----------+---------+
                 |                                       |
                 +-------------------+-------------------+
                                     |
                                     v
       +-----------------------------------------------------------+
       |       RCNUN 9-40V -> 24V 20A Industrial Boost-Buck        |
       +-----------------------------+-----------------------------+
                                     |
                                     v
       +-----------------------------------------------------------+
       |             PICO-BOX X7-ATX-500 DC-DC Power               |
       +-----------------------------+-----------------------------+
                                     |
                 +-------------------+-------------------+
                 |                                       |
                 v                                       v
      +----------------------+               +----------------------+
      | ASRock H370M-ITX Node|               | 12.8V->5.0V 5A Buck  |
      | (CPU + LP RTX 3050)  |               | (Instruments & SBC)  |
      +----------------------+               +----------------------+
```

## **Electrical Design Specifications**

1. **Solar Array & Solar Charge Management:** Victron SmartSolar MPPT 100/30 unit utilizing ultra-fast Maximum Power Point Tracking. Communicates via VE.Direct to the primary compute node for live yield profiling and load shedding execution.  
2. **Voltage Stabilization Subsystem:** The wide input swing of the battery bank under variable loads is stabilized through an industrial RCNUN 9-40V to 24V 20A (480W) IP67 boost-buck converter, delivering a ripple-free 24V rail to the primary ATX input stage.  
3. **ATX Power Conversion:** A PICO-BOX X7-ATX-500 DC-DC micro-ATX power unit regulates 12V, 5V, and 3.3V power rails directly on the ASRock H370M-ITX/ac motherboard, operating at \$\\ge\$ 95% electrical efficiency. Standard 7.4 x 5.0 mm barrel plugs can vibrate loose at sea; therefore, vibration-proof input termination is mandatory. Builders must either secure barrel plugs using rigid strain-relief brackets against the PCB or solder 14 AWG (2.5 mm²) heat-shrunk leads directly to the VIN1/VIN2 \+ and \- pads (or install locking XT60 / Anderson Powerpole pigtails), ensuring equal-length parallel branches, verified center-positive \+24.0V polarity, and 100–150 mm drip loops between enclosures.  
4. **Auxiliary Rails:** Dedicated 12.8V to 5.0V 5A step-down buck converters power the Piccolo-2go Marine auxiliary node, NMEA 0183/2000 gateways, and external sensor networks.

---

# **7\. Mechanical Self-Steering & Watermaker Integration**

To eliminate electrical autopilot energy requirements during long ocean passages, the vessel relies primarily on a 0W mechanical windvane.

* **Primary Self-Steering:** Hebridean 316L Stainless Steel Windvane. Operates with zero electrical draw (0W continuous). System redundancy mandates carrying Quantity 2 complete mechanical spare component kits (linkages, bearings, and vanes).  
* **Desalination Infrastructure (Apollo 60L RO Watermaker):**  
  * *Configuration:* 2-Cubby modular installation designed to fit inside standard under-berth storage modules.  
  * *Output & Consumption:* Delivers 60 Liters per hour of fresh potable water under a nominal 240W power budget.  
  * *Automated Power Coordination:* Controlled via a digital relay linked to Mode 4 solar saturation. Initiating water production triggers automated system commands locking out non-essential compute tasks and applying `freezer_inhibit_during_ro` to avoid voltage dips.

---

# **8\. Navigational Telemetry, MSI & Security Vault**

## **Radio, MSI & GNSS Receiver Rules**

1. **GNSS & NMEA 2000 Navigation Infrastructure:** Powered, properly terminated NMEA 2000 backbone (Micro-C / DeviceNet 120 Ω end resistors, isolated from 12.8V house power via 12.8V \-\> 5.0V / isolated CAN bus interface) connected to Piccolo-2go Marine (Radxa Cubie A5E) and ASRock H370M-ITX/ac (Mode 4, Cores 2–4 \+ Core 5 persistent udev / SocketCAN) via active CAN-to-USB/SPI interfaces (Actisense NGT-1, slcand, MCP2515 / MCP251xfd SocketCAN can0, explicitly avoiding the discontinued OpenMarine CAN USB Stick). Ingests core NMEA 2000 navigation PGNs: 127250 (Vessel Heading), 127251 (Rate of Turn), 127257 (Attitude / Pitch & Roll), 127258 (Magnetic Variation), 128259 (Speed Through Water), 128267 (Water Depth), 129025 (Position Rapid Update), 129026 (COG & SOG Rapid Update), 129029 (GNSS Position Data), 129283/129284/129285 (Cross-Track Error / Navigation Route & Waypoint Data), 130306 (Wind Data), 130310/130311/130312 (Water/Air Temp & Humidity), and 127488/127489 (Engine Parameters). Enforces freshness guardrails (\<= 5000 ms GNSS, \<= 2000 ms nav/depth/wind/IMU), WGS84 validation, and SteeringState::Armed \+ Pypilot (StandbyAtBoot) mutual exclusivity with the 0 W Hebridean 316L windvane, with graceful watchkeeping fallback to Mode 1 (\~9–11.5 W Cubie A5E) if the primary H370M-ITX/ac node enters S3 sleep (\~2.5 W) or powers down.  
2. **Maritime Safety Information (MSI) & Radio:**  
   * Dedicated NAVTEX receiver, Software Defined Radio (SDR) tuned for Weather Fax (WEFAX) and HF Maritime Safety Information ingestion, plus RTL-SDR V4L VHF/162 MHz telemetry experiment paths.  
   * Full AIS Reception & Decoding Subsystem: Reads live target positions, COG/SOG, CPA/TCPA, static/voyage data, and safety messages via NMEA 2000 PGNs (129025, 129026, 129029, 129794, 129038/129039, 129793, 129798, 129802\) as well as NMEA 0183 \!AIVDM/\!AIVDO streams from a VHF/AIS receiver or Standard Horizon GX1400GPS/E DSC/GNSS feed. Maintains strict \> 600000 ms AIS stale-target threshold, WGS84 coordinate normalization, and MAIANA hardware/software TX switch hierarchy (no uncommanded TX). Decoded targets render cleanly on Signal K, OpenCPN, and AvNav (Core 1 UHD 630 KMS/DRM in-cabin HTNZIR HD156 display and read-only eth1 companion view). Bridge and crew audio alerts execute on Core 0 (SCHED\_FIFO 80 \+ /run/lock/ax-dac.lock via ScopedDacLock) upon CPA/TCPA or safety message triggers.  
3. **Security Vault & Data Integrity:**  
   * All system logs, sensor telemetry, and navigational track points are continuously hashed and stored in an encrypted read-only vault partition (`/var/vault`).  
   * Crucial system state files (`ax.mode`) are mirrored across the primary 1 TB NVMe SSD and the Piccolo-2go Marine storage block.

---

# **9\. Weight & Displacement (Pound-for-Pound Comparison)**

Transitioning to the v5.69 specification optimizes the vessel's weight distribution, yielding critical displacement savings while expanding processing capabilities.

| System Component / Subsystem | Legacy Configuration (v5.67/v5.68) | Updated v5.69 Marine Specification | Net Mass Delta (kg) | Operational Impact |
| :---- | :---- | :---- | :---- | :---- |
| **Compute Node Base** | ATX ASRock Z370 \+ Full Tower Case | ASRock H370M-ITX/ac \+ 1TB NVMe \+ ABS Box | \-6.8 kg | Significant mass reduction; eliminates chassis rust risk. |
| **Graphics Processing Unit** | Desktop GPU (GTX 980 Ti / 1660-series) | Low-Profile NVIDIA RTX 3050 6GB LP | \-0.9 kg | Lowers vertical center of gravity; eliminates 8-pin power cables. |
| **CPU Heat Sink** | Heavy Tower Cooler (120mm tower) | Thermalright AXP90-X47 / Noctua NH-L9i (\<= 47mm) | \-0.5 kg | Reduces mechanical moment arms on LGA1151 socket during pitch. |
| **Enclosure Infrastructure** | Metallic Racks / Heavy Enclosures | 3 x ABS Boxes (300x250x120mm) \+ Radiator Fan | \-3.2 kg | Total salt-water corrosion immunity; simplified mounting. |
| **Cold-Chain Hardware** | Dual Compressor Refrigeration | 65L Active Freezer \+ 36QT 0W Coolbox | \-4.1 kg | Saves \~35W continuous electrical load during defrost cycles. |
| **Desalination Unit** | Monolithic Watermaker Skid | 2-Cubby Apollo 60L Modular RO Unit | \-2.5 kg | Enables modular displacement balancing across port/starboard. |
| **Total System Weight** | **\~38.5 kg Total System Mass** | **\~19.5 kg Total System Mass** | **\-19.0 kg Net Reduction** | **50% total mass reduction across compute and life support.** |

---

# **8\. Master Bill of Materials (UK Costing \- v5.69)**

The following table itemizes the hardware components, enclosures, power conversion systems, and cold-chain equipment required for the v5.69 canonical specification:

| Hardware Component Description | Specified Model / Variant | Unit Qty | Unit Cost (£) | Total Cost (£) | Vendor / Procurement Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| **Marine Mini-ITX Motherboard** | ASRock H370M-ITX/ac (LGA1151, Dual GbE) | 1 | £115.00 | £115.00 | Sourced refurbished/used (\~£98–£159); updated to BIOS P3.10+. |
| **Central Processing Unit** | Intel Core i5-9600K or i5-8600K | 1 | £105.00 | £105.00 | Reused or (\~£85–£120); configured with 45W-65W PL1/PL2 power caps. |
| **Low-Profile CPU Cooler** | Thermalright AXP90-X47 or Noctua NH-L9i | 1 | £38.00 | £38.00 | Height \<= 47 mm (\~£30–£42); includes marine thermal paste. |
| **Low-Profile AI Graphics Card** | NVIDIA GeForce RTX 3050 6GB LP | 1 | £179.99 | £179.99 | Slot-powered (70W TDP); custom rigid mounting bracket. |
| **System Storage (Primary Node)** | 1 TB PCIe 3.0 x4 Ultra M.2 NVMe SSD | 1 | £55.00 | £55.00 | (\~£50–£65); mounted in rear motherboard Ultra M.2 slot with thermal pad. |
| **Enclosure Junction Boxes** | IP65 ABS Enclosure (300 x 250 x 120 mm) | 3 | £23.30 | £69.90 | 3× ABS boxes (£23.30 ea); dedicated Compute & Power/MPPT boxes. |
| **Ducting & Cooling Assembly** | 100-125mm U-Bend Ducts \+ 120mm PWM Fan | 1 | £28.50 | £28.50 | (\~£25–£35); mesh intake screen \+ 120mm radiator fan on 2A/24W pump header. |
| **ATX DC-DC Power Supply** | PICO-BOX X7-ATX-500 Watt Unit | 1 | £62.00 | £62.00 | Direct 12V/24V ATX supply; mandatory strain-relieved barrel plugs or soldered 14 AWG / XT60 / Anderson leads. |
| **Industrial Boost-Buck Converter** | RCNUN 9-40V to 24V 20A (480W) IP67 DC Converter | 1 | £42.00 | £42.00 | Wide-range voltage stabilizer for LiFePO4 bank input. |
| **Solar Charge Controller** | Victron SmartSolar MPPT 100/30 | 1 | £140.00 | £140.00 | VE.Direct telemetry connection to compute node. |
| **Auxiliary Step-Down Converter** | 12.8V to 5.0V 5A Buck Converter Modules | 2 | £9.50 | £19.00 | Dedicated power supply for SBC and NMEA gateways. |
| **Active Portable Freezer** | 65L Portable Marine Compressor Freezer | 1 | £320.00 | £320.00 | Operating setpoint \-18.0 °C; Eco mode 45W draw. |
| **Passive Defrost Coolbox** | 36 QT (\~34 L) High-Density Passive Box | 1 | £55.00 | £55.00 | 0W draw; evening-to-midday defrost staging area. |
| **Modular RO Watermaker** | Apollo 60L RO System (2-Cubby Layout) | 1 | £850.00 | £850.00 | 240W draw; software integrated power relay control. |
| **Mechanical Self-Steering** | Hebridean 316L Windvane Base Unit | 1 | £450.00 | £450.00 | 0W self-steering system (includes basic linkage kit). |
| **Windvane Mechanical Spares** | Hebridean 316L Spare Parts & Linkage Kit | 2 | £65.00 | £130.00 | Redundant mechanical replacement hardware. |
| **Auxiliary Mobile Compute Unit** | Piccolo-2go Marine SBC & Enclosure Kit | 1 | £95.00 | £95.00 | Secondary low-power node and portable display. |
| **Total System Expenditure** | **Complete Canonical Specification v5.69** | \-- | \-- | **£2,794.39** | **Full hardware, power, cold-chain & emergency steering.** |

# **9\. Conclusion & Verification**

The Version 5.69 Canonical Master Specification establishes a robust, highly efficient off-grid marine architecture. By coupling the low-profile ASRock H370M-ITX/ac compute stack with rigid junction box enclosures, a prioritized 5-tier stowage hierarchy, dual-zone cold-chain optimizations, and zero-draw mechanical self-steering, the system achieves complete operational autonomy and total salt-spray protection under blue water conditions.
