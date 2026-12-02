# **Piccolo-AX Marine-Lite — Version 1 (`v1`)**

## **Canonical Lean Marine Architecture, UK Costing & Commercial Comparison**

The Silicon Preservation Society (AX) — **Marine-Lite `v1`** defines a dedicated, self-contained **Lite-only** baseline for off-grid cruising yachts (`26–40 ft`, including Bavaria 38 Cruiser, Jeanneau Sun Odyssey 35, Moody 35, Dufour 375 Grand Large, Contessa 32, Westsail 32, and Valiant 40). Rather than carrying discrete GPU hardware, heavy local AI/GRIB compute, or full expansion gear before the core marine foundation is proven, **`v1` strips the specification strictly to what makes the Lite build real, safe, and deployable**: integrated **Intel UHD 630** (`KMS/DRM` \+ `QSV`) on an **ASRock H370M-ITX/ac** (`i5-8600K`/`9600K` capped at `45W` PL1 / `65W` PL2), the **Radxa Cubie A5E** (`Piccolo-2go` Marine, `~9–11.5 W` headless watchkeeping), a **3-box vertical-to-horizontal chimney stack** with upward junction fans, individual condensation traps, and a top flexible hydroponic tubing diverter, a **paired `x2` Seeed Studio XIAO ESP32-C3** soldered watchdog/sensor assembly (no breadboards on the boat), a **5 m `12V` `IP65/IP67` `RGB+CCT` perimeter cabin LED strip** in an angled aluminum extrusion channel with frosted diffuser and airline circadian calibration, a **65 L freezer \+ 36QT passive coolbox** cold chain, a **2-Cubby Apollo 60L RO** watermaker, and a **0 W Hebridean 316L** windvane with **Quantity 2** mechanical spare kits.

---

# **1\. Why `Marine-Lite v1` Exists (Focused Scope, Lower Power, Honest Trade-Offs)**

Building **Marine-Lite (`v1`)** first prevents scope creep, cuts heat and energy draw, and lets you validate the real-world marine foundation and core AI/telemetry state loops before ever considering a heavier discrete-GPU expansion later.

### Core Design Choices in `v1`

* **No Discrete NVIDIA GPU (`UHD 630` \+ `Cubie A5E`):** Chart rendering (`OpenCPN`, `AvNav`, `Signal K`) and media playback run via `Intel UHD 630` (`KMS/DRM` \+ `QSV`) and `P05` / `AutomatedP8` on the `ASRock H370M-ITX/ac`, while low-power watchkeeping runs on the `Radxa Cubie A5E` (`~9–11.5 W` headless, `< 140 MB` read-only `SquashFS zstd` rootfs, `1024 MB` `LZ4 ZRAM`, `Wi-Fi 6` `rfkill`\-blocked offshore, and `S3` sleep at `~2.5 W` on the main node).  
* **Deterministic Concurrency & Safety Guardrails:** Enforces `2:3:1` and `1:1:4` core isolation, `SCHED_FIFO 80` real-time priority, `ScopedDacLock` (`/run/lock/ax-dac.lock`), telemetry freshness limits (`<= 5000 ms` GNSS, `<= 2000 ms` nav/depth/wind/IMU, `> 600000 ms` stale AIS), `WGS84` coordinate validation, `CRC32C` WAL sync prior to `S3` sleep, `static_assert(sizeof(MarineModeConfig) == 512)`, `< 1 ms` `epoll()` wake times, and `SteeringState::Armed` \+ `Pypilot` (`StandbyAtBoot`) paired with the `0 W` windvane.  
* **Honest Pros vs. Cons of `v1`:**  
  * **Pros (Less Energy, Heat & Complexity):** Eliminates `70W` discrete GPU draw and bracket bracing, lowers cabin/enclosure heat, trims `£179.99` from the build cost, and helps stretch the `~2,867 Wh` usable capacity of a `Fogstar Drift 12V 280Ah` LiFePO4 bank (`~560–800 Wh/day` quiet offshore draw, `~3.6–5.1` days standalone).  
  * **Cons ("Core Brain" GPU Compute Deferred):** Without a discrete GPU on passage, heavy local AI inference, computer vision, and large weather/GRIB crunching are either scaled back to CPU/iGPU tasks or deferred to shore-power / docked windows (`VesselMotionState::Docked && external_power_receiving == 1`).

---

# **2\. 3-Box Chimney Stack, Condensation Traps, Hydroponic Diverter & Cabin Lighting**

### 2.1 Vertical-to-Horizontal 3-Box Chimney Stack (`3 × 300 × 250 × 120 mm` IP65 ABS)

* **Bottom Box (Vertical):** Houses the `RCNUN 9–40V to 24V 20A (480W)` IP67 boost-buck converter on an aluminum heat-spreader plate, `2× 12.8V -> 5.0V 5A` buck converters, and insulated `+12.8V` & `GND` busbars (`>= 15 mm` lid clearance; `40–45A` / `35–40A` / `10–15A` / `3–5A` marine LED fuses). Pulls cool cabin air through a downward-shielded intake with a coarse mesh screen and pushes air upward via an upward-pushing junction fan.  
* **Middle Box (Vertical):** Houses the `Victron SmartSolar MPPT 100/30` (`186 × 132 × 71 mm`) with `>= 30–50 mm` terminal wire bend clearance and `>= 25 mm` heatsink margin, passing upward airflow through a second upward-pushing junction fan.  
* **Top Box (Horizontal — Hottest Compute Box in `v1`):** Houses the `ASRock H370M-ITX/ac` on brass standoffs (`i5-8600K`/`9600K` capped at `45W` PL1 / `65W` PL2, `<= 47 mm` cooler, `1 TB` PCIe 3.0 x4 NVMe SSD) and `PICO-BOX X7-ATX-500` (`150 × 85 × 25 mm`) with vibration-proof `VIN1`/`VIN2` termination (`14 AWG` / `XT60` / `Anderson` or strain-relieved `7.4 × 5.0 mm` barrel plugs) and `100–150 mm` drip loops.  
* **Individual Condensation Traps & Top Flexible Hydroponic Tubing Diverter:** Each of the three boxes has its own dedicated low-point condensation trap/drain at its lowest gravity point plus angled drip baffles at upward pass-throughs. Flexible hydroponic tubing at the top directs warm exhaust **into the cabin** for heating or **out a small opening window** on hot summer days (sloped outward / condensate catch so moisture never drains back into the top box).

### 2.2 Paired `x2` Seeed Studio XIAO ESP32-C3 Assembly (No Breadboards)

* **Single Shared Soldered Board:** Two `Seeed Studio XIAO ESP32-C3` boards are soldered onto a single stripboard or perfboard mounted on standoffs inside a dry `Tier 1`/`Tier 2` enclosure (solderless breadboards are prohibited on the boat).  
* **Roles & Electrical Guardrails:** Provides a **Watchdog & Heartbeat Monitor** pair, reads `3.3V`\-safe sensors strictly on **`ADC1` (`GPIO0–GPIO4`)** rather than `ADC2`, drives `3.3V`\-isolated MOSFET/relay stages (never raw `3.3V` GPIO pins; `3.63V` max limit), runs from a regulated `5V`/`3.3V` rail (never raw `12.8V` or `24V`), and keeps wireless off or tightly gated offshore.

### 2.3 Single-Run Perimeter Cabin `RGB+CCT` LED Lighting & Airline Circadian Calibration

* **Hardware & Mounting:** One continuous `5 m` `12V DC` `IP65/IP67` `RGB+CCT` (`RGBWW`, `2700K–6500K` \+ full RGB) strip mounted inside an **angled anodized aluminum extrusion channel with a frosted diffuser** (mechanically screwed or marine-bonded along the upper cabin perimeter trim) with a `12V` `>= 20 kHz` PWM rotary/wall controller \+ `ESP32-C3` / `Zigbee` bridge and physical manual override, fused at `3A–5A` on `18 AWG` twisted-pair cable (`100–150 mm` drip loop) clear of `RTL-SDR V4L` `518/490 kHz` NAVTEX and MF/HF antenna feeds.

| Passage Phase | Color Spectrum / CCT | Brightness | Power Draw | Operational Objective |
| :---- | :---- | :---- | :---- | :---- |
| **Boarding / Harbour & Galley Prep** | `5000K–5500K` Crisp Neutral-Cool White | `60–80%` | `~10–16 W` | High-clarity task lighting for stowage checks, cooking, and briefings |
| **Daytime Ocean Watch** | `4500K–5000K` Daylight White | `30–50%` | `~4–8 W` | Glare-free ambient cabin fill balanced with natural skylight |
| **Sunset / Dusk Transition** | `2700K -> 2200K` Warm Amber-Gold Ramp (`45–60 min`) | `20–30%` | `~2.5–4.5 W` | Reduces blue light (`less than 480 nm`) ahead of night watches |
| **Night Watch / Helm Dark Adaptation** | `630–660 nm` Deep Red or `1800K` Ultra-Warm Amber | `5–12%` | `~1.2–2.5 W` | Preserves night vision between cabin, companionway, and helm |
| **Off-Watch Sleep / Cruise Night** | `2000K` Candlelight Dim or `650 nm` Deep Red | `1–3%` | `less than 1.0 W` / Off | Low-glare rest lighting for off-watch crew in berths |
| **Dawn / Sunrise Wake-Up Ramp** | `640 nm` Red \-\> `2200K` Amber \-\> `4200K` Morning White (`30–45 min`) | `5% -> 45%` | `~1.5–7 W` | Gradual wake-up ramp before morning watch handover |

---

# **3\. `Marine-Lite v1` Total Price Cost (UK Costing)**

This table sums **only** the components belonging to **`Marine-Lite v1`** (excluding the `£179.99` `RTX 3050 6GB` discrete GPU).

| Hardware Component Description | Specified Model / Variant | Qty | Unit Cost (£) | Line Total (£) |
| :---- | :---- | :---- | :---- | :---- |
| **Marine Mini-ITX Motherboard** | ASRock H370M-ITX/ac (LGA1151, Dual GbE, BIOS P3.10+) | 1 | £115.00 | £115.00 |
| **Central Processing Unit** | Intel Core i5-9600K or i5-8600K (`45W` PL1 / `65W` PL2) | 1 | £105.00 | £105.00 |
| **Low-Profile CPU Cooler** | Thermalright AXP90-X47 or Noctua NH-L9i (`<= 47 mm`) | 1 | £38.00 | £38.00 |
| **System Storage (Primary Node)** | 1 TB PCIe 3.0 x4 Ultra M.2 NVMe SSD | 1 | £55.00 | £55.00 |
| **Enclosure Junction Boxes** | IP65 ABS Enclosure (`300 × 250 × 120 mm`) | 3 | £23.30 | £69.90 |
| **Ducting, Fans, Traps & Diverter** | Upward Junction Fans, Drip Baffles, Condensation Traps & Top Hydroponic Tubing | 1 | £28.50 | £28.50 |
| **ATX DC-DC Power Supply** | PICO-BOX X7-ATX-500 (`150 × 85 × 25 mm`, vibration-proof `VIN1`/`VIN2`) | 1 | £62.00 | £62.00 |
| **Industrial Boost-Buck Converter** | RCNUN `9–40V` to `24V` `20A` (`480W`) IP67 DC Converter | 1 | £42.00 | £42.00 |
| **Solar Charge Controller** | Victron SmartSolar MPPT `100/30` | 1 | £140.00 | £140.00 |
| **Auxiliary Step-Down Converter** | `12.8V` to `5.0V` `5A` Buck Converter Modules | 2 | £9.50 | £19.00 |
| **Active Portable Freezer** | 65L Portable Marine Compressor Freezer (`-18.0 °C`, `Eco 45W`) | 1 | £320.00 | £320.00 |
| **Passive Defrost Coolbox** | 36 QT (`~34 L`) High-Density Passive Coolbox (`0 W`) | 1 | £55.00 | £55.00 |
| **Modular RO Watermaker** | Apollo 60L RO System (2-Cubby Layout, `240W` nominal) | 1 | £850.00 | £850.00 |
| **Mechanical Self-Steering** | Hebridean 316L Stainless Steel Windvane (`0 W`) | 1 | £450.00 | £450.00 |
| **Windvane Mechanical Spares** | Hebridean 316L Spare Parts & Linkage Kit (`Items 1–6`) | 2 | £65.00 | £130.00 |
| **Auxiliary Mobile Compute Unit** | Piccolo-2go Marine (Radxa Cubie A5E, `~9–11.5 W` headless) | 1 | £95.00 | £95.00 |
| **Watchdog & Sensor Pair** | `x2` Seeed Studio XIAO ESP32-C3 \+ Soldered Perfboard & Standoffs (No Breadboard) | 1 | £18.00 | £18.00 |
| **Cabin Perimeter LED & Channel** | `5 m` `12V` `IP65/IP67` `RGB+CCT` Strip in Angled Aluminum Channel \+ `>= 20 kHz` PWM / `ESP32-C3` / `Zigbee` Control | 1 | £36.00 | £36.00 |
| **Total `Marine-Lite v1` Hardware Cost** | **Complete `Marine-Lite v1` BOM (Excludes `£179.99` `RTX 3050 6GB`)** | — | — | **£2,668.40** |

*(Note: Excludes preexisting hull/boat equipment such as the `Fogstar Drift 12V 280Ah` battery bank, solar panels, VHF/AIS/NMEA 2000 backbone, or `HTNZIR HD156` monitor unless purchased separately.)*

---

# **4\. Reassessment: `Marine-Lite v1` (`£2,668.40`) vs. Commercial Marine Systems**

A realistic commercial alternative for a `26–40 ft` cruising yacht trying to match **`Marine-Lite v1`'s functional scope**—dedicated marine chartplotter/MFD (`9–12"`), Class B AIS / NMEA 2000 gateway, remote/companion telemetry & alerts, `12V` marine refrigeration/freezer (`~65 L` equivalent), and windvane steering—typically runs **`~£4,800–£7,900+`** in retail marine hardware alone (before custom integration, ongoing app/chart subscriptions, or vendor lock-in).

| Comparison Dimension | `Marine-Lite v1` (`£2,668.40` BOM) | Typical Commercial Marine Stack (`~£4,800–£7,900+`) | Realistic Assessment |
| :---- | :---- | :---- | :---- |
| **Upfront Hardware Cost** | **`£2,668.40`** (includes `65 L` freezer, `36QT` passive box, `2-Cubby` 60L RO, `Hebridean 316L` \+ `2×` spares, `H370M-ITX/ac` Lite \+ `Cubie A5E`, `x2` `XIAO ESP32-C3`, `5 m` `RGB+CCT` channel lighting) | **`~£4,800–£7,900+`** for comparable chart/AIS/gateway \+ `~65 L` marine freezer \+ windvane/spares (often higher if adding a watermaker or multi-screen MFD) | **`Marine-Lite v1` saves roughly `~£2,100–£5,200+` upfront** while bundling watermaker and windvane spares that commercial packages often price separately. |
| **Determinism, Repairability & Lock-In** | Open Linux/C++20 architecture, `SCHED_FIFO 80`, `2:3:1` / `1:1:4` isolation, read-only rootfs, standard serviceable parts, and full visibility into every fuse, trap, and interlock. | Proprietary firmware, closed ecosystems, vendor-specific cables/gateways, and opaque cloud/app dependencies; often harder to field-repair or customize. | **Strong win for `v1`** on transparency, hardware preservation, and long-term control—provided you maintain clean documentation and spares. |
| **Out-of-the-Box Polish & Support** | Requires DIY assembly, soldering (`x2` `XIAO ESP32-C3` perfboard), enclosure/trap fabrication, and bench commissioning before sailing. | Plug-and-play marine enclosures, pre-certified marine housings, and factory/dealer support out of the box. | **Win for commercial** only if you value zero build/commissioning time over custom control and lower cost. |
| **Offshore Energy & Thermal Discipline** | Tuned specifically to your boat (`45W` CPU cap, `~9–11.5 W` `Cubie A5E`, `S3` sleep `~2.5 W`, `freezer_inhibit_during_ro`, 3-box chimney \+ hydroponic cabin heat / summer window diverter). | Often power-hungry marine displays/PCs or generic off-the-shelf appliances with no coordinated RO/freezer interlock or cabin-heat diverter. | **`Marine-Lite v1` is purpose-built** for your `2,867 Wh` usable LiFePO4 budget and UK/summer climate swing. |
| **Heavy Local AI / Vision / GRIB** | Intentionally deferred in `v1` (`Lite`) to save `70W` GPU power/heat; can be added later via `RTX 3050 6GB` or handled while docked. | Standard marine MFDs rarely do heavy local AI/vision either, though dedicated marine PCs or cloud services may offer 
