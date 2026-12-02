# Piccolo-AX Marine Mode (Mode 4 / ax.mode=marine) & Radxa Cubie A5E (Piccolo-2go Marine) Watchkeeping Node — Finalized Master Specification (v5.57 — Drive Schematic V1.2 Review & Design Spec Validation)

**Programme:** The Silicon Preservation Society (\[AX\]) — galaxywarriordad  
**Target Appliance & SDK:** Piccolo-AX (\< 512 MB toram EROFS lz4hc,9, Linux 6.12-rt PREEMPT\_RT, NO\_HZ\_FULL, rcu\_nocbs, cgroup v2) \+ Piccolo-2go Marine (\< 140 MB headless aarch64 SquashFS zstd \+ 1024 MB LZ4 ZRAM on Radxa Cubie A5E) \+ ax-sdk (v1\_36\_2 / libax\_core / ax::core, hardware\_profiles.json schema\_version: 2.1, ax\_engine.ini) across the 9-repository \[AX\] ecosystem (ax-sdk, Piccolo-AX, Piccolo-2go, piccolo-ax-desktop, FLAC\_AX, Amiberry-AX, Generation-X-AX, Eden-Espresso-Wave-AX, Cemu-Latte-AX)  
**Reference Links:**

1. [Reference Link 1](https://docs.google.com/document/d/1y3ocZiaur_JchX3GeKW4ywf1ty4ezTUwMNJUlLm5lyQ/edit)  
2. [Reference Link 2](https://docs.google.com/document/d/1u6xFcK-j0AlrwVxzTeKTm_Lj4diZZkCNb1oczFBestI/edit?tab=t.0#heading=h.55lmu8zgoah0)  
3. [Reference Link 3](https://docs.google.com/document/d/1NYjMdpQMIYOqERj22wJYWLObMbUSDjlXnY2eE3WBM-I/edit?tab=t.0#heading=h.6sv5ep739ry3)

---

## v5.57 Google Drive Schematic Review (`radxa_cubie_a5e_schematic_v1.2_20250113.pdf`) & Design Spec Validation

Cross-checking the **Radxa Cubie A5E V1.2 Schematic** (`radxa_cubie_a5e_schematic_v1.2_20250113.pdf`, dated `2025-01-13`, `Sheet 02`–`Sheet 19`) in Google Drive against your `v5.56` Marine Specification validates key power, bus, Ethernet, storage, and GPIO assumptions while flagging specific schematic details to verify on your physical board:

### 1\. Validated Design Spec Assumptions From the `A5E V1.2` Schematic

- **Dual-PMIC Power Tree (`AXP717C` \+ `AXP323`) & `5V` Input (`DCIN_5V` / `VBUS_5V` / `40-Pin` `Pins 2 & 4`):** Schematic `Sheet 03`, `Sheet 17`, and `Sheet 18` show `TYPEC 5V IN` feeding `DCIN_5V` (via `R17` `60R 5A` ferrite bead and `UP2` `BCT72901` OVP/load path to `VBUS_5V`), `AXP717C` (`VIN1`/`VIN2`/`VIN3` \+ `AXP323` at `TWI` `0x68`/`0x6C`), and `40-pin` `CON1` pins `2 & 4` tied to `DCIN_5V` (`5V1` / `5V2`), with `3.3V` rails (`VCC_3V3`, `VCC-IO`, `VCC-PL`/`VCC-PM`) on logic/GPIO domains—supporting your dedicated `12.8V -> 5.0V 5A` buck rail (`16 AWG`, `3A–5A` blade fuse) and `3.3V` GPIO logic boundary.  
- **Dual Gigabit Ethernet (`ETHERNET_0` & `ETHERNET_1_POE`):** Schematic `Sheet 03`, `Sheet 12` (`ETHERNET_1_POE`, `U13` `YT8531C_CA`), and `Sheet 13` (`ETHERNET_0`, `U14` `YT8531C_CA`) confirm two independent `YT8531C_CA` Gigabit Ethernet PHY channels (`RGMII1` and `RGMII0`), validating your `eth0` (`Z370` WoL / `WakeSync` / `AX_READY`) \+ `eth1` (segregated local telemetry/management/sensor subnet) architecture.  
- **Shared `PCIe 2.0 x1` \+ `USB 3.0` Switch (`UU4` `GMA340`) & Boot Media Selection (`BOOT-SEL-ADC`):** Schematic `Sheet 03`, `Sheet 07`, and `Sheet 14` (`USB/PCIE`) show `UU4` (`GMA340`) multiplexing `PCIe 2.0 x1` and `USB 3.0` (`PCIE-USB3-TXP/N`, `PCIE-USB3-RXP/N`, `SEL` `0 = A to B`, `1 = A to C`) alongside `USB0` (`TYPE-C` `5V IN` \+ `OTG`), `USB1` (`USB 3.0` host via `U17` `SY6280AAC`), and `USB2` (`40-pin` `CON1` / `USB2-DM/DP`), while `Sheet 07` (`BOOT-SEL-ADC` resistor dividers `R5`/`R8`) and `Sheet 09`/`Sheet 11` show `eMMC` (`U8`/`UM1` `KLM8G1GETF-B041`, optional/unpopulated on some SKUs), `SPI NOR` (`U2` `NC/25Q64DWZPIG` optional/unpopulated on some builds), and `TF Card` (`SD0` on `J3`)—confirming why your `PCIe 2.1` (`256 GB` `BC711` `M.2 2230` `NVMe`) \+ `USB 3.0` audit and keeping the `microSD` slot empty in active duty are well grounded.

### 2\. Schematic Notes & Hardware Discrepancies to Check on Physical Bring-Up

- **Schematic `V1.2` vs. Radxa Docs `V1.20` & PCB Standoff/Dimensions:** The PDF in Drive is `V1.2` (`2025-01-13`), whereas Radxa's download page lists `V1.20` hardware files and recent master spec drafts have cited both `56.04 × 65.00 mm` and `85.0 × 56.0 mm` in notes—measure the physical `A5E 2GB-A527` board and `M2` NVMe standoff/retention screw in hand and compare against `V1.20` before drilling enclosure standoffs.  
- **Optional/Unpopulated Schematic Components (`NC/` & Reserved Pads):** Multiple parts on `V1.2` carry `NC/` or optional notes—such as `U2` (`NC/25Q64DWZPIG` SPI flash), `U11` (`NC/BL24C16A-RRRC` EEPROM), `OSC-32K` (`NC/32.768KHz` / `NC/22PF` / `NC/10M` on `Sheet 04`), `eMMC` (`Sheet 09`), and `R108`/`R109` (`NC/0R` on `USB2` `Sheet 07`)—so verify which components are actually populated on your `A5E 2GB-A527` unit during bench inspection.  
- **Multiplexed `40-Pin` Header (`CON1` `Sheet 19`):** `CON1` exposes `3.3V` (`pins 1, 17, 19`), `5V1`/`5V2` (`pins 2, 4` from `DCIN_5V`), `CPUX-TX/RX-PB` (`pins 8, 10`), `I2C7_SDA/SCL` (`pins 3, 5`), `ADC_IN0` (`pin 28`), and `GPIO1`/`GPIO2`/`GPIO3`/`GPIO4` (`PWM`, `SPI`, `I2S`, `TWI`, `EINT`)—verify exact signal voltage and Device Tree muxing before connecting any external sensor.

---

## Single Source of Truth: Active Marine BOM & Wiring Table

The main table below lists **every active marine subsystem** across the 26–40 ft baseline (Bavaria 38 Cruiser, Jeanneau Sun Odyssey 35, Moody 35, Dufour 375 Grand Large, Contessa 32, Westsail 32, and Valiant 40), followed immediately by a dedicated **Optional Items** block below it.

| Subsystem / Item | Power / Signal Rail & Wire Gauge | Fuse & Protection | Role & UK Cost Note |
| :---- | :---- | :---- | :---- |
| **Fogstar Drift 12V 280Ah LiFePO4 Bank** | 12.8V nominal house busbar (3,584 Wh nominal / \~2,867 Wh usable at 80% DoD; 380 × 190 × 245 mm, \~26 kg, M8 terminals, built-in Bluetooth BMS \+ 5 °C low-temp heating assist); 500A shunt & 12.8V busbar feeders | Main LiFePO4 / shunt / busbar protection; charge strictly above 0 °C (32 °F) via built-in heater/BMS rules | Primary off-grid house energy bank (\~10.4–13.3 days quiet Cubie \+ SDR watchkeeping at \~9W–11.5W on 2,867 Wh usable); \~£549.99–£699.95 UK range |
| **RCNUN 9–40V to 24V 20A (480W) IP67 Boost-Buck Converter** | Input from 12.8V busbar via 10 AWG (6 mm²) tinned marine wire; output 24.0V (20A) via 14 AWG (2.5 mm²) split to **both VIN1 and VIN2** | **40A–45A ANL/MIDI fuse** at 12.8V busbar (100–150 mm drip loops); clamps 12.0V sag & 14.4V charge to 24.0V | Pre-regulates LiFePO4 voltage into the 16–28V DC-ATX window (£46.18 shipped: £35.09 \+ £11.09 shipping) |
| **PICO-BOX X7-ATX-500 (500W DC-ATX PSU)** | Dual 24V inputs (VIN1 \+ VIN2 on 14 AWG); outputs \+12V1 (16A / up to 18A cont.), \+12V2 (16A / up to 18A cont.), \+5V, \+3.3V, \+5VSB (2A) | Onboard DC-ATX protections \+ conformal coating (MG Chemicals 419D/422B) \+ locker convection/exhaust above 40 °C; S3 sleep (\~2.5W standby, ErP disabled) | \+12V1 feeds GPU PCIe, \+12V2 feeds 8-pin EPS12V, \+5VSB supports wired 102-byte WoL (£61.59) |
| **Main Workstation (ASRock Z370 Killer SLI \+ i5-9600K 6C/6T \+ GTX 1660 Ti 120W)** | Fed by PICO-BOX X7-ATX-500 (+12V1 GPU PCIe single 8-pin, \+12V2 8-pin EPS12V); 32 GB DDR4-3600 \+ Samsung 970 PRO NVMe (AX\_STM, flushed via sync pre-S3) \+ 128 GB USB (AX\_LTM); 2:3:1 core isolation | Protected via 40A–45A ANL/MIDI upstream rail, PCB conformal coating, P05 off-grid mapplotting cap, P0 off-grid AI consolidation lock, and `/sys/class/rtc/rtc0/wakealarm` exact-broadcast fallback | Core 0 (SCHED\_FIFO 80\) audio/alarms & `FLAC_AX` on `JCALLY JM6 Pro` \+ cabin speakers, Core 1 (UHD 630 KMS/DRM \+ QSV), Cores 2–4 (Signal K / NMEA / AIS / MSI / Pypilot / Docked AI Provisioning), Core 5 (touch HID / CAN / GNSS / WAL); GTX 1660 / 1660 Super supported (\~£110–£140 used 1660 Ti reference; GTX 980 Ti in Appendix C) |
| **Dedicated 12.8V \-\> 5.0V 5A (25W) Buck Rail — Cubie A5E & Sensors** | Fed from 12.8V busbar via 16 AWG (1.5 mm²) wire; mounted \< 0.5–1.0 m from IP65/IP67 box (5.0V routed through **Bottom Gland 1** PG7/M12 \+ 100–150 mm external drip loop) | **3A–5A blade fuse** at 12.8V busbar; short \< 1.0 m 5V leg prevents voltage sag under USB SDR/DAC spikes | Dedicated 24/7 power rail for Cubie A5E, GN-803G, RTL-SDR V4L, SEN0599, and 24 GHz radar (£51.63 Cubie A5E shipped \+ \~£10 buck share) |
| **Radxa Cubie A5E (A5E 2GB-A527 — LOCKED IN) \+ 256 GB M.2 2230 NVMe (ORDERED) in Custom IP65/IP67 Marine Container (Piccolo-2go Marine OS)** | 8-core Arm Cortex-A55 (4× up to 1.8 GHz, 4× up to 1.4 GHz; RISC-V MCU up to 200 MHz & NPU up to 2 TOPS on T527 industrial version), Arm G57 MC1 GPU, 2GB LPDDR4x, Dual Gigabit Ethernet (`eth0` Z370 WoL/handshake link \+ `eth1` segregated telemetry/sensor subnet), Wi-Fi 6, BT 5.4, screwed-down `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD (`HFM256GD3GX013N BC`, £19.99 free delivery — **ORDERED**, PCIe 2.1 \+ USB 3.0 mux audited), USB 3.0, 40P GPIO (`3.3V` logic / `3.63V` max; `5V` pins 2&4 only); **Bottom Gland 2** (M16/PG9) shielded eth0 GbE LAN/WoL \+ `AX_READY` handshake | Gasketed IP65/IP67 polycarbonate/ABS marine container (\~150 × 100 × 60 mm; \~£12–£22 total), bottom glands, 100–150 mm drip loops, `/dev/watchdog` hardware watchdog \+ thermal/health self-check, read-only SquashFS \+ 1024 MB ZRAM (SPI NOR boot \+ screwed-down `256 GB` `M.2 2230` NVMe; `microSD` slot kept empty in active duty per `microSD > NVMe > eMMC` boot priority; do not take shortcuts with open-port Radxa Metal Case 7264 at £19.33 landed — see Appendix F) | Always-on \~9W–11.5W quiet watchkeeping, multi-region chart mirror (`/mnt/charts/active` `ro` underway \+ `/mnt/charts/archive`), rescue slot & periodic batched `/mnt/telemetry-log` flight recorder running headless Piccolo-2go Marine (£51.63 Cubie A5E shipped **LOCKED IN** \+ £19.99 `256 GB` `BC711` `M.2 2230` `NVMe` **ORDERED** \+ \~£12–£22 custom IP65/IP67 marine container/glands/standoffs) |
| **Standard Horizon GX1400GPS/E VHF/DSC Marine Radio** | 12.8V house busbar (dedicated VHF breaker/fuse); White (NMEA Out \+) & Brown (NMEA Out \-) (4800 baud) \-\> Optocoupled RS-422-to-USB adapter \-\> Cubie A5E (Piccolo-2go Marine); optional Yellow (NMEA In \+) & Green (NMEA In \-) from GN-803G | Galvanic optocoupler isolation on NMEA RS-422 lines prevents 12.8V chassis ground loops into Cubie 5V rail; IPX8 (1.5 m / 30 min) | Primary Ofcom-licensed 25W Class D DSC transceiver (Ch 16 \+ dedicated Ch 70 DSC receiver) \+ digital `$CDDSC`/`$CDDSE` WoL trigger (£148.46–£179.95 UK \+ \~£10 optocoupled RS-422 adapter; eliminates 2nd SDR) |
| **1 × RTL-SDR Blog V4L (Lite, R828S)** | Single USB host port inside IP65/IP67 Cubie A5E box (15 cm shielded USB pigtail); fed by separate MF/HF receive whip/loop (\>= 2 m from masthead VHF TX antenna; 4.5V/180 mA bias tee off unless driving active RX antenna) | Never connected to main VHF TX coax (eliminates 25W TX front-end damage); \~1.5W draw on 5V 5A buck rail | Dedicated MF/HF receiver for 518/490 kHz NAVTEX, 2182 kHz MF, and HF Weatherfax / RTTY (\~£30–£35 genuine store) |
| **Dedicated 12.8V \-\> 5.0V 5A (25W) Buck Rail — Display & Cabin Speakers** | Fed from 12.8V busbar via 16 AWG (1.5 mm²) wire; powers HTNZIR HD156 5V USB-C power input and cabin speaker 5V USB-A power lead | **3A–5A blade fuse** at 12.8V busbar; isolates speaker power from Z370 motherboard USB ports | Clean 5V rail for display & cabin speaker power (\~£10 buck share) |
| **HTNZIR HD156 15.6" 1080p 10-Point Touch Display** | Mini HDMI / USB-C video from Core 1 (UHD 630); 5V power from 5V 5A buck rail; VBUS-isolated USB-HID touch data cable to Core 5 (0x20) non-Core-0 USB port | VBUS isolation prevents S3 back-feed; `monitor_touch_locked` spray guard \+ physical rotary/trackball backup; dim \~6–8W idle / \~16–18W alert | Primary nav-station touch display (£74.99 eBay UK listing, 75x75 mm VESA mount) |
| **JCALLY JM6 Pro USB-C DAC \+ Cabin Speakers** | JM6 Pro (CX31993 \+ MAX97220, \~6 g, \~110 mm, 60 mW @ 32Ω) on **Z370 Core 0 host USB data port** (`/run/lock/ax-dac.lock` ScopedDacLock; *never* a power-only buck rail) \-\> 3.5 mm AUX to cabin speakers; speaker 5V power from 5V 5A buck rail | Isolated Core 0 USB controller \+ ScopedDacLock \+ bridge-alarm preemption; 3.5 mm TRS line-in avoids motherboard ground hum | Compact DAC (\~£15–£22, \~0.4–0.8W bus power) \+ cabin speakers (\~£22–£26 **Creative Pebble V2** \<= 40 ft reference or proven 6–8 yr splash-tested speakers, \~1.0–2.2W typical draw) |
| **TOPGNSS GN-803G Primary GNSS** | Serial/USB GNSS feed routed via **Bottom Gland 3** (PG7/M12 \+ 100–150 mm drip loop) to Cubie A5E (Piccolo-2go Marine) | Checksum/staleness, WGS84 datum & \>= 25 nm coastal/offshore profile auto-switch (VK-172 £3.04 \+ £3.35 shipping for bench testing only) | Primary marine position/time/COG/SOG reference (£24.25 shipped: £22.39 \+ £1.86 shipping) |
| **DFRobot SEN0599 Underwater Ultrasonic Sonar** | 5–24V DC input, 115200 baud UART (3.3V logic I/O) routed via waterproof gland (100–150 mm drip loop) to Cubie A5E | IP68 (5–600 cm range, 8–16° beam, \<= 10 mA active / \<= 1 mA standby); use strictly in wet/submerged duty \+ checksum filtering | Default wet/submerged close-range obstacle & hull/keel-clearance sonar (\~£27–£40 typical UK) |
| **Outdoor 24 GHz Air-Side Radar** | IP67/IP68 sealed housing or non-metallic radome window in air; serial/I/O feed routed to Cubie A5E | Use strictly in **air** (never underwater); debounce against boat motion before setting `alarm_sensor_verified_ok` or sending WoL | External air-side dock/piling/close-quarters proximity radar (\~£22 budget module class; optional/secondary air radar) |
| **DIY Laser-Cut 316L Hebridean Wind Vane** | Pure mechanical servo-pendulum linkage (\~450g air vane, American White Oak blade/frame, 316L stainless brackets, quick-release tiller chain; order **Qty 2** of commonly broken/wear items—control lines, pendulum/servo blades, pivot bushes/pins, brackets, air vanes & quick-release fittings) | 0W electrical draw; used primarily out at sea (`windvane_active` mutual exclusion keeps Pypilot in `StandbyAtBoot` while windvane is engaged; quick-release tiller/wheel disengage) | 0W offshore/passage self-steering (\~£420–£580 total: \~£180–£280 laser-cut 316L \+ \~£120–£150 oak \+ \~£120–£150 hardware vs. £5,000–£7,000 new Hydrovane) |
| **Electronic Autopilot (Pypilot / Helm Drive Path)** | Runs on Cores 2–4 (0x1C) when `windvane_active == 0`, `allow_pypilot_steering != 0`, and `steering_state == Armed` (with NMEA 0183 / NMEA 2000 rules & sensor freshness verified) | Starts in `StandbyAtBoot` (0 at boot); mutually exclusive with `windvane_active` so electric steering never fights the windvane or runs in tight quarters/motor/pilotage unless explicitly armed | Needed when out of wind, motoring, maneuvering/close quarters, or whenever the windvane is stowed/disengaged (\~£150–£300 DIY Pypilot / drive path) |

### Optional Items Block (Below Main Table)

- **Radxa Cubie A7S (`RS504 V1.10`, `Allwinner A733`) Opt-In Companion Node (See Section 3.6 & 3.7):** `50.8 × 50.8 mm` PCB (`4 × Ø2.7 mm` holes), `2× Cortex-A76` up to `2.0 GHz` \+ `6× Cortex-A55` up to `1.8 GHz` \+ `1× XuanTie E902` RISC-V up to `200 MHz`, `PowerVR BXM-4-64 MC1` GPU, `3 TOPS@INT8` NPU (Vivante VIP9000 `v3` / SDK `v2.0`), `LPDDR5` up to `16 GB`, `1× GbE`, `Wi-Fi 6` (`rfkill`\-blocked offshore when `BT 5.4` `BLE` used) \+ `BT 5.4`, `1× 4-lane MIPI CSI` (`J5`) with `H.265/H.264` encode up to `4K@30fps` (voyage/cabin recording only; transfer/editing out of scope), `USBC 2` (`J4`, `USB 3.2` \+ `DP Alt Mode` up to `4Kp60` \+ `OTG`) for a companion display inside a **shared waterproof container with a transparent viewing window** (ordered together with the `Cubie` waterproof container from the same supplier), `USBCO` (`J16`, `USB 2.0` `5V` power \+ `OTG`), `USB2` (`J8`, `USB 2.0` host), `FPC PCIe 3.0 x1` (`J3`), `FAN` (`J7`, `5V` PWM), `G2D` (`/dev/g2d` \+ `/dev/dma_heap/system`), and `3.3V` logic GPIO (`30-pin` `J6` \+ un-pre-soldered `15-pin` `J11`); never drives raw GPIO directly onto tiller/steering actuators and never replaces the `Cubie A5E` primary watchkeeper.  
- **Top 6 Common Boat IoT Sensors (Sailing Magazines & Reddit Consensus — See Section 3.2):**  
  1. **Bilge High-Water & Automatic Bilge Pump Cycle Sensor** (`bilge_water_alert` / `bilge_pump_active` \+ timestamp/age) — widely highlighted in cruising magazines and Reddit DIY logs because most boat sinkings happen at the berth or mooring rather than at sea, and tracking pump run-time catches blockages or steady ingress early.  
  2. **House & Starter Battery Voltage / Shunt Monitor** (`battery_voltage_v` / `battery_reported_epoch_sec`) — standard across nearly every marine monitoring setup to detect shore-power loss, charging faults, or low-voltage drawdown before battery damage occurs.  
  3. **GPS Geo-Fence / Anchor-Drag Watch** (`anchor_drag_alert` \+ position/age) — routinely used on cruisers and Reddit DIY hubs to flag unexpected drift when anchored or moored.  
  4. **Cabin & Locker Temperature / Humidity Sensor** (`cabin_temp_c` / `cabin_rh_pct`) — commonly deployed below deck (and paired with 1-Wire probes / Zigbee nodes) to spot dampness, condensation, or locker warmth trends.  
  5. **Hatch / Companionway / Locker Contact Switch** (`hatch_or_locker_open`) — popular on Reddit DIY boat builds and marine monitors for simple open/closed status and security/weather checks.  
  6. **Water / Fuel / Holding Tank Level Sensor** (`tank_level_pct`) — widely used on cruising boats to track remaining fresh water, fuel, or waste capacity, debounced against sloshing on heel.  
- **Alpicool GE50 50L Portable Car Fridge/Freezer (12V/24V DC, ECO 45W / MAX 60W, \-20 °C to 20 °C, \~£142.49–£224.99 UK):** Dedicated 12.8V fused cabin/galley refrigeration appliance (614 × 365 × 514 mm outer size, up to 40° tilt tolerance, \<= 45 dB, Bluetooth app temperature/voltage/protection monitoring) instrumented with timestamped temperature (`fridge_temp_c`), setpoint (`fridge_target_c`), pre-RO saved target (`fridge_pre_ro_saved_target_c`), compressor/duty telemetry (`ge50_compressor_running`, `ge50_inhibit_during_ro`), supply voltage/protection state (H/M/L), and freshness timestamps (`fridge_reported_epoch_sec` / `fridge_sample_age_sec`) in Mode 4 / Signal K—never replacing primary navigation or gating urgent bridge alarms.  
- **Offshore Direct 12V RO Watermaker \+ Chubby Apollo Batch Vessels \+ Post-Tank Galley Taste Filter (See Section 3.5 & Appendix E):**  
  - **Recommended — 2-Cubby Apollo (`60 L`) Build (\~£1,558–£1,609 incl. UK VAT & spares):** Safer two-tank failover (if one Chubby fails, the second still holds clean water) and easier low-and-central locker fit than a tall/long `80 × 37 × 37 cm` `60 L` single vessel. Direct `12.8V` `10 mm² (8 AWG)` dedicated circuit (`35A–40A` fuse/breaker) with `Pumptec 107SS (.105 cam, 12V DC)`, `SEAFLO 51 12V` boost pump, `21"` `Dow FilmTec SW30-2521` in a `2.5" × 21"` `1,000 psi` FRP vessel, `316SS` high-pressure fittings/needle valve/gauge/relief valve, `HM Digital DM-2` TDS monitor, `LZM-6T` flowmeter, `10 psi` cut-off relay, carbon flush loop \+ check valve, **2 × Chubby Apollo 30L (`60 L` batch)** filled sequentially at `0 bar` and dispensed at `0.3–1.0 bar` via floating dip tubes, and a post-tank `10"` coconut-shell carbon drinking water taste filter (\~£25–£45).  
  - **Option for Smaller Boats / Smaller Crew — 1-Cubby Apollo (`30 L`) Build (\~£1,482–£1,533 with `21"` membrane or \~£1,440–£1,490 with `14"` `SW30-2514`):** Uses `1 × Chubby Apollo 30L` (`~30 L` batch) where settee/berth locker space is tight or crew/passage length is smaller (`3.0 L/person/day` basis).  
  - **(Not Recommended) — Option 3: Direct 12V RO to Main Tank Without Chubby Apollo:** Lacks dedicated batch isolation and floating-dip-tube control, risking blending of older tank water or off-spec permeate.  
- **7.5-inch Gicisky BLE E-Paper Electronic Shelf Label (ESL) (£72.79 listing):** Connects wirelessly over Bluetooth Low Energy (BLE) to the **Radxa Cubie A5E** (0W DC rail; rate-limited, timestamped status frames; `Wi-Fi 6` radio `rfkill`\-blocked offshore to protect BLE; never gates urgent alarms or replaces primary chart/display hardware).  
- **Dedicated Marine NMEA 0183 / NMEA 2000 Depth Transducer (DPT/DBT / N2K PGNs):** Feeds Signal K on Cores 2–4 (0x1C) and OpenCPN/AvNav on Core 1 (0x02) when deeper keel soundings (\> 6 m) beyond the SEN0599 (5–600 cm) are desired.  
- **GTX 980 Ti (250W TDP, Maxwell SM 5.2) Bench & AI Profile (See Appendix C):** Used on your Z370 bench/AI rig (`nvidia-smi -pm 1` and `nvidia-smi -pl` power capping; FP32/Q4\_0/Q8\_0 only) rather than as the default off-grid boat card.

---

## Finalization Summary (v5.57)

- **Reviews Drive `Cubie A5E V1.2` Schematic & Validates Design Spec:** Confirms `5V` input (`DCIN_5V` / `VBUS_5V` / `40-pin` `CON1` pins `2 & 4`) \+ `AXP717C`/`AXP323` PMICs, dual `YT8531C_CA` Gigabit Ethernet PHYs (`eth0` \+ `eth1`), `UU4` (`GMA340`) `PCIe 2.0 x1` / `USB 3.0` switching, and `BOOT-SEL-ADC` / storage layout (`eMMC`, `SPI NOR`, `TF Card`), while flagging `V1.2` (`2025-01-13`) vs. `V1.20` board/dimension verification and `NC/` optional component checks on arrival.  
- **Preserves All v5.56 Additions:** Retains the **LOCKED-IN** `Radxa Cubie A5E` (`A5E 2GB-A527`, `£51.63` shipped), **ORDERED** `256 GB` **SK hynix `BC711` `M.2 2230` `NVMe`** (`HFM256GD3GX013N BC`, `£19.99` free delivery), `microSD > NVMe > eMMC` boot-priority rule (`microSD` slot empty in active duty), Tina OS & `gitlab.com/tina5.0_aiot/product/docs` Google Drive reference archiving, U-Boot `radxa-pkg/u-boot-aw2501` Dev Container/`make deb` reference, Vivante VIP9000 NPU / `ACUITY` / `G2D` / `vpm_run` / `nbinfo` / `Model Zoo` notes, optional `Radxa Cubie A7S` (`RS504 V1.10`) companion node in a shared transparent-window waterproof container from the same supplier, docked audio offload excluded (`FLAC_AX` on `Z370` Core 0), Appendix F (`Custom IP65/IP67 Marine Container` \~£12–£22 total vs. open-port `Radxa Metal Case 7264` £19.33 landed), `2 × Chubby Apollo 30L` (`60 L`) recommended batch setup, `1 × Chubby Apollo 30L` (`30 L`) smaller-boat/crew option, Option 3 `(Not Recommended)`, direct `12V` watermaker (`~225–265W` / `~17.6–20.7A` on dedicated `10 mm² / 8 AWG` circuit), post-tank `10"` activated-carbon taste filter, `Alpicool GE50` pre-chill/hold/restore sequence, and schedule-aligned `/sys/class/rtc/rtc0/wakealarm` \+ `AX_READY` handshake.

---

## 1\. Executive Summary & Vessel Systems Overview (26–40 ft Yachts)

Designed for sailing yachts between **26 and 40 feet LOA** (and \<= 40 ft cabin acoustics, where a 26–40 ft saloon is typically \~9–13 ft long × 8–11 ft wide / \~8–13 m³ in volume) undertaking serious coastal and offshore passages, this **Piccolo-AX Mode 4 (`ax.mode=marine`)** navigation, self-steering, and vessel-telemetry suite replaces fragmented, power-hungry proprietary helm electronics with a deterministic, zero-subscription offshore command architecture.

Anchored by a **Fogstar Drift 12V 280Ah** LiFePO4 house bank (12.8V nominal, 3,584 Wh nominal / \~2,867 Wh usable at 80% DoD with built-in Bluetooth BMS and 5 °C low-temp heating assist), a **0W DIY laser-cut 316L stainless steel Hebridean Wind Vane** (\~£420–£580 total build cost vs. £5,000–£7,000 new Hydrovane—with **Qty 2 ordered** up front for commonly broken or wear-prone control lines, pendulum/servo blades, pivot bushes/pins, brackets, air vanes, and quick-release fittings) for open-water wind steering paired with an **electronic autopilot (Pypilot)** path for motoring, light/no wind, harbor/close-quarters maneuvering, or whenever the windvane is disengaged, and a **dual-node hybrid compute topology** (plus an optional **Radxa Cubie A7S `RS504 V1.10`** companion node in a shared transparent-window waterproof container ordered from the same supplier for voyage/cabin recording—with transfer/editing out of scope—companion display output, and external/companion sensor & edge-AI tasks using `ACUITY` / `vpm_run` / `nbinfo` / `G2D` on `T527`/`A733`), the installation pairs continuous **\~9W–11.5W ultra-low-power watchkeeping** (\~10.4–13.3 days of autonomous off-grid endurance at 80% DoD) inside a weatherproofed **Custom `IP65/IP67` Marine Container** (\~£12–£22 total; see **Appendix F**) housing the **locked-in Radxa Cubie A5E (`A5E 2GB-A527`, £51.63 shipped)** (`Piccolo-2go` Marine `aarch64` Buildroot with a screwed-down **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD**, £19.99 free delivery, **ORDERED**) with workstation-grade chartplotting, local AI telemetry & docked provisioning/meal planning, near-field cabin audio, and hardware-accelerated QSV video playback on an **on-demand Z370 / i5-9600K (6C/6T)** node with a **GTX 1660 Ti (120W, SM 7.5)** mainline marine GPU (1660 / 1660 Super supported) and a **15.6" HTNZIR HD156 1080p 10-point multi-touch display** (£74.99).

Assuming a clean-slate hardware purchase from scratch (including the Standard Horizon GX1400GPS/E Class D DSC VHF \+ optocoupled RS-422 adapter, 1 × RTL-SDR Blog V4L, recommended **2-Cubby Apollo 60 L** direct 12V RO watermaker with spares, post-tank galley taste filter, **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD** £19.99 **ORDERED**, and **Custom `IP65/IP67` Marine Container** \~£12–£22; excluding optional `Cubie A7S` companion hardware/container), total incremental hardware spend is roughly **£2,690–£3,085** (or **\~£1,135–£1,475** excluding the optional watermaker/Chubby batch tanks/taste filter)—still far below comparable commercial marine installations while keeping ongoing chart/cloud subscriptions at £0. Pypilot starts in `StandbyAtBoot` with hardware-enforced mutual exclusion whenever `windvane_active` is set, Core 0 (`SCHED_FIFO 80`) on the `Z370` preempts cabin audio for bridge alarms and drives `FLAC_AX` bit-perfect playback via the **JCALLY JM6 Pro** (CX31993 \+ MAX97220) USB-C DAC feeding cabin speakers (3.5 mm AUX from the JM6 Pro; 5V USB-A power from the dedicated 12.8V \-\> 5V 5A buck rail), and **both off-grid mapplotting (P05 cap) and gemini-ax P0 sleep consolidation are strictly locked off** unless `VesselMotionState::Docked` **and** `external_power_receiving == 1` (with GTX 980 Ti bench/AI notes grouped cleanly in **Appendix C**).

---

## 2\. Dual-CPU Topology Diagrams & Complete Connection Maps (i5-9600K \+ Radxa Cubie A5E \+ Optional Cubie A7S Companion)

### 2.1 Main Marine AI & Chart Workstation (ASRock Z370 Killer SLI \+ Intel Core i5-9600K, 6C/6T, 2:3:1 Core Isolation)

```
========================================================================================================================
                    MAIN MARINE AI & CHART WORKSTATION — ASRock Z370 KILLER SLI + INTEL CORE i5-9600K (6C/6T)
                    OS: Piccolo-AX (<512 MB toram EROFS lz4hc,9, Linux 6.12-rt PREEMPT_RT, NO_HZ_FULL, rcu_nocbs)
========================================================================================================================

   [Fogstar Drift 12V 280Ah LiFePO4 Bank: 12.8V nom, 3,584Wh nom / ~2,867Wh @ 80% DoD, 500A Shunt, BT BMS + 5C Heat]
        |
        +--- [40A–45A ANL/MIDI Fuse @ 12.8V Busbar] --- 10 AWG (6 mm²) ---> [RCNUN 9–40V -> 24V 20A (480W) IP67]
        |                                                                            |
        | [Dedicated 12.8V Direct RO Circuit: 35A–40A Fuse @ Busbar ->               14 AWG (2.5 mm²) split to BOTH VIN1 & VIN2
        |  10 mm² (8 AWG) Tinned -> 12V Pumptec 107SS + SEAFLO 51 12V Boost ->       v
        |  2x Chubby Apollo 30L (60L Rec; 1x 30L Option) + Post-Tank Taste Filter;  [PICO-BOX X7-ATX-500 (500W DC-ATX)]
        |  AI pre-chills/holds Alpicool GE50 compressor during RO run]                 |            |            |
        |                                                                               |            |            +----------------------+
        |                                                +------------------------------+            |            | +5V / +3.3V / +5VSB (2A)
        |                                                | +12V1 Rail (16A)                          | +12V2 Rail (16A)                      v
        |                                                v                                           v        +-------------------------------+
        |                                +-------------------------------+             +-------------------------------+        | Z370 ATX / +5VSB (ErP Off)    |
        |                                | Mainline Marine GPU           |             | Intel Core i5-9600K (6C/6T)   |        | Wired WoL (102B Magic Packet) |
        |                                | Rec: GTX 1660 Ti (120W, SM7.5)|             | HT Off, Locked 4.3 GHz        |        | + /sys/class/rtc/rtc0/wakealarm|
        |                                | Alt: 1660 Super / 1660        |             | intel_pstate=disable          |        | Exact Broadcast - 90s Fallback|
        |                                | (See Appendix C for GTX980Ti) |             | processor.max_cstate=1        |        | S3 Sleep (~2.5W) <-> P8/P05/P0|
        |                                | *P05 Mapplot & P0 AI Locked   |             | 32 GB DDR4-3600               |        +-------------------------------+
        |                                |  unless Docked+ext_pwr_rcv==1*|             +---+-------+-------+-------+---+
        |                                +---------------+---------------+                 |       |       |       |
        |                                                |                                 |       |       |       |
        |                                 PCIe x16 /     | (P8 when QSV/idle;              |       |       |       |
        |                                 Display Out    |  P05 off-grid mapplot)          |       |       |       |
        |                                                v                                 |       |       |       |
        |                                            [Optional Secondary Chart / Local AI Compute]           |       |       |
        |                                                                                                  |       |       |
        |            +-------------------------------------------------------------------------------------+       |       +---------------------------------------+
        |            |                                                                                             |                                               |
        |            v [Mask 0x01: Core 0]                                                      v [Mask 0x02: Core 1]      v [Mask 0x1C: Cores 2–4]                       v [Mask 0x20: Core 5]
        |       +---------------------------------------------+   +------------------------------------+  +-----------------------------------------+  +------------------------------------------+
        |       | CORE 0 (SCHED_FIFO Pri 80)                  |   | CORE 1 (KMS/DRM + QSV + Alerts)    |  | CORES 2–4 (Nav, Signal K, Pypilot,     |  | CORE 5 (VBUS-Isolated Touch, I/O & WAL) |
        |       | - Real-time bridge/AIS/DSC/MSI alarm tones  |   | - Intel UHD 630 iGPU (KMS/DRM)     |  |   Provisioning & GE50 RO Hold Logic)    |  | - HTNZIR HD156 15.6" 1080p 10-pt Touch |
        |       | - Preempts/ducks media audio immediately    |   | - Zero-copy QSV decode (NV12)     |  | - Signal K (127.0.0.1 bind + auth)    |  |   USB-HID digitizer (VBUS-blocked cable |
        |       | - FLAC_AX bit-perfect PCM (up to 32b/384kHz)|   |   (mpv --hwdec=qsv; GPU stays P8)  |  | - Sends AX_READY on eth0 post-S3 wake |  |   on non-Core-0 USB; monitor_touch_lock)|
        |       | - /run/lock/ax-dac.lock (ScopedDacLock)     |   | - OpenCPN / AvNav charts (P05 cap) |  | - Ingests Cubie tmpfs replay queue    |  | - Backup physical rotary/trackball input |
        |       +----------------------+----------------------+   +-----------------+------------------+  | - Pre-RO GE50 temp/target check,      |  +--------------------+---------------------+
        |                              |                                            |                     |   target lower/hold & post-RO restore |                       |
        |                USB-C Host Data Port (Bus Power ~0.4–0.8W)        Mini HDMI / USB-C Video        +-------------------+---------------------+         Non-Core-0 USB / Serial / CAN / NVMe
        |                              v                                            v                                         |                                         v
        |                  [JCALLY JM6 Pro USB-C DAC]                   [HTNZIR HD156 15.6" 1080p Touch]          Shielded eth0 GbE Link                    [Samsung 970 PRO NVMe (AX_STM):
        |                  CX31993 + MAX97220 (~6g, ~110mm)              (£74.99, 75x75 VESA, Dim ~6–8W /          (10.42.0.1 <-> 10.42.0.2)                episodic.wal CRC32C; sync pre-S3]
        |                  >124dB SNR, -95dB THD+N, 60mW@32ohm          Alert Full ~16–18W; 5V 5A buck on          WoL + 40B WakeSync + AX_READY            [128 GB USB Drive (AX_LTM):
        |                  (*Never* plug into power-only buck rail)     16 AWG + 3A–5A blade fuse)                                                          AES-256-GCM / HKDF-SHA256 / mlock()]
        |                              |
        |                3.5 mm Analog TRS Line-In (No Ground Loop)
        |                              v
        |               [Creative Pebble V2 / Durable Cabin Speakers]
        |               5V 2A High Gain, 8W RMS / 16W peak, 45° tilt
        |               <= 40 ft cabin (~1.0–2.2W typical cabin draw)
        |                              ^
        |                              | [5V USB-A Power ONLY on Dedicated 12.8V -> 5V 5A Buck Rail (16 AWG + 3A–5A Blade Fuse)]
        |                              +--- (Never feed speaker power from Z370 motherboard USB port)
```

### 2.2 Always-On Watchkeeping SoC (Radxa Cubie A5E — 8-Core Arm Cortex-A55 Running Piccolo-2go Marine) \+ Optional Cubie A7S Companion Node

```
========================================================================================================================
                    ALWAYS-ON WATCHKEEPING NODE — RADXA CUBIE A5E (A5E 2GB-A527, £51.63 Shipped — LOCKED IN)
                    OS: Piccolo-2go Marine (aarch64 Buildroot < 140 MB SquashFS zstd + 1024 MB LZ4 ZRAM + /dev/watchdog)
                    SoC: 8-Core Arm Cortex-A55 (4x up to 1.8 GHz, 4x up to 1.4 GHz; RISC-V/NPU on T527 industrial),
                         Arm G57 MC1 GPU, 2GB LPDDR4x, Dual GbE (eth0 Z370 WoL/handshake + eth1 segregated subnet),
                         Wi-Fi 6, BT 5.4, Screwed-Down 256GB SK hynix BC711 M.2 2230 NVMe (£19.99 free delivery —
                         ORDERED; PCIe 2.1 + USB 3.0 mux audited), USB 3.0, 40P GPIO (3.3V logic / 3.63V max;
                         5V pins 2&4 only); Boot Storage: SPI Flash; Boot Priority: microSD > NVMe > eMMC
                         (microSD slot kept empty in active duty; verify against Schematic V1.2 / V1.20 & Placement/3D)
                    Enclosure: Custom IP65/IP67 Marine Container (~150x100x60mm; ~£12–£22 Total; NO Metal Case 7264
                               shortcut), 4x M2.5 (8–10mm) Standoffs, SoC Heatsink + Thermal Pad, Silica Desiccant,
                               Bottom PG7/M12/M16 Glands, 100–150mm Drip Loops
========================================================================================================================

   [Fogstar Drift 12V 280Ah LiFePO4 Bank: 12.8V nom, ~2,867Wh Usable @ 80% DoD -> ~10.4–13.3 Days @ ~9W–11.5W Watchkeeping]
        |
        +--- [3A–5A Blade Fuse @ 12.8V Busbar] --- 16 AWG (1.5 mm²) ---> [Dedicated Buck Step-Down: 12.8V -> 5.0V 5A (25W)]
        |                                                                (Mounted < 0.5–1.0 m from IP65/IP67 box)
        |                                                                            |
        |                                                             Bottom Gland 1 (PG7/M12 + 100–150mm Drip Loop)
        |                                                                            v
        |                               +------------------------------------------------------------------------------+
        |                               |            CUSTOM IP65/IP67 MARINE CONTAINER (~£12–£22 TOTAL)           |
        |                               |                                                                              |
        |                               |   [Radxa Cubie A5E (8-Core Cortex-A55 + 2GB LPDDR4x + Heatsink/Thermal Pad]  |
        |                               |     - Piccolo-2go Marine headless read-only rootfs (< 350 MB active RAM)     |
        |                               |     - Screwed-down 256 GB BC711 M.2 2230 NVMe (OS + ro /mnt/charts +      |
        |                               |       regional archive + rescue slot + batched /mnt/telemetry-log)         |
        |                               |     - eth0: Z370 WoL/WakeSync/AX_READY; eth1: segregated telemetry/sensor  |
        |                               |     - Optocoupled NMEA 0183 ($CDDSC/$CDDSE) from Standard Horizon GX1400GPS/E|
        |                               |     - 1x RTL-SDR Blog V4L (R828S) for 518/490 kHz NAVTEX & HF Weatherfax    |
        |                               |     - 24/7 TOPGNSS GN-803G + SEN0599 wet sonar + outdoor 24GHz air radar     |
        |                               |     - Top-6 boat IoT (bilge/pump, battery, anchor, temp/RH, hatch, tank)     |
        |                               |     - Alpicool GE50 50L telemetry + RO watermaker active/hold state       |
        |                               |     - Buffers alerts in tmpfs; fires 102B WoL on eth0; waits for AX_READY    |
        |                               |     - Watchdog + SoC/enclosure thermal health self-checks                 |
        |                               +---+-------------------+-------------------+-------------------+--------------+
        |                                   |                   |                   |                   |
        |                   Bottom Gland 2  |     Bottom Gland 3|     Bottom Gland 4|     Coax / BLE    |
        |                   (M16/PG9 eth0/  |     (PG7/M12 NMEA/|     (PG7/M12 Sonar/ |     Feedthrough   |
        |                    eth1 links)    |      GNSS/CAN)    |      24GHz Radar) |                   |
        |                                   v                   v                   v                   v
        |                         [eth0 Z370 Link &    [GX1400GPS/E VHF]   [SEN0599 IP68]      [1x RTL-SDR V4L]
        |                          eth1 Segregated]    Opto RS-422 -> USB  Wet Sonar + Air     Dedicated MF/HF
        |                         102B WoL -> Z370     + TOPGNSS GN-803G   24GHz Radar +       RX Whip/Loop +
        |                         + 40B WakeSync +     (£24.25 shipped)    Debounced Alarms    7.5" BLE E-Paper
        |                         AX_READY Handshake
        |
        +--- [Opt-In Companion: Radxa Cubie A7S (RS504 V1.10, Allwinner A733: 2x A76 + 6x A55 + XuanTie E902 + 3 TOPS NPU)]
              - Shared waterproof container w/ transparent viewing window (same supplier as other Cubie container)
              - Records voyage/cabin footage via MIPI CSI (J5) + 4K@30fps H.265/H.264 encode (transfer/edit out of scope)
              - Companion display on USBC 2 (J4, DP Alt Mode up to 4Kp60); 5V input on USBCO (J16) / J6 pins 2&4; 3.3V GPIO;
                FAN (J7) + thermal clearance; never drives raw GPIO onto tiller; external sensors via isolated/companion path
```

---

## 3\. Core Isolation, GPU P05/P0 Caps, Pre-Plan Chart Sync, Schedule-Aligned Wakes, Boat IoT, Alpicool GE50 RO Hold, Direct 12V Watermaker & Cubie A7S Companion (Mode 4 / ax.mode=marine)

Across the mainline **GTX 1660 / GTX 1660 Super / GTX 1660 Ti** (SM 7.5, 120W–125W TDP) marine GPUs, **mapplotting is strictly capped to P05 off-grid** (`ChartGpuState::MapplotP05`) and **gemini-ax P0 sleep consolidation (\~185W–275W spikes) is locked off** unless `VesselMotionState::Docked` **and** `external_power_receiving == 1` (`can_allow_high_power_mapplot()` / `can_allow_p0_sleep_consolidation()`):

| Subsystem / Core Mask | Logical Core(s) / Node | Role in Mode 4 (2:3:1 \+ Piccolo-2go Marine \+ Optional Cubie A7S Companion) | Isolation, GPU P05/P0 Caps, Radio, Watermaker, GE50 Hold & Companion Rules |
| :---- | :---- | :---- | :---- |
| **Piccolo-2go Marine (8-Core A55)** | Radxa Cubie A5E (`8-core Cortex-A55`, `Dual GbE`, `Wi-Fi 6`, `BT 5.4`, `256 GB` `BC711` `M.2 2230` `NVMe` **ORDERED**, `USB 3.0`, `40P GPIO`) | Headless `aarch64` Buildroot (\< 140 MB read-only SquashFS zstd \+ 1024 MB LZ4 ZRAM \+ `/dev/watchdog` \+ thermal/health self-checks). Runs 24/7 watch loop (\< 350 MB RAM without Node.js), TOPGNSS GN-803G, optocoupled Standard Horizon GX1400GPS/E (`$CDDSC`/`$CDDSE`), 1 × RTL-SDR Blog V4L (518/490 kHz NAVTEX / HF Weatherfax), SEN0599 sonar, 24 GHz air radar, top-6 boat IoT, Alpicool GE50 telemetry \+ RO hold tracking, multi-region `/mnt/charts` mirror \+ rescue slot \+ batched `/mnt/telemetry-log`, and 102B wired WoL on `eth0`. | `Wi-Fi 6` radio `rfkill`\-blocked offshore to save power and eliminate `2.4 GHz` interference with the 7.5" Gicisky BLE e-paper tag; `eth0` handles `Z370` WoL/`WakeSync`/`AX_READY` while `eth1` isolates auxiliary telemetry/management traffic; holds buffered `tmpfs` alerts until receiving `AX_READY` from Signal K on `10.42.0.1` post-S3 resume; keeps active `/mnt/charts/active` read-only underway; `microSD` slot kept empty in active duty (`microSD > NVMe > eMMC` boot priority); `PCIe 2.1` `NVMe` \+ `USB 3.0` shared resources audited. |
| **0x01** | **Z370 Core 0** | `SCHED_FIFO` Priority 80 real-time bridge alarm tones, alert cues, and DAC audio (`FLAC_AX` bit-perfect PCM up to 32-bit/384 kHz on the **JCALLY JM6 Pro** CX31993 \+ MAX97220 USB-C DAC) via `/run/lock/ax-dac.lock` (`ScopedDacLock`) driving cabin speakers (3.5 mm analog AUX input). | Isolated on a separate USB controller from the **HTNZIR HD156 USB-HID touch digitizer**, GNSS, serial/RS422, CAN, and Zigbee devices; bridge/AIS/DSC/MSI alarms immediately preempt/duck media audio. JM6 Pro (\~6 g, \~110 mm, \> 124 dB SNR, \-95 dB THD+N, 60 mW @ 32Ω) plugs into a host USB data port on Core 0—never a power-only buck rail (and docked audio offload is excluded per `v5.56`). |
| **0x02** | **Z370 Core 1** | **Intel UHD 630** KMS/DRM display rendering OpenCPN / AvNav chartplotter layers, QSV fixed-function video decode (`mpv --hwdec=qsv`), WGS84 / DOP / staleness / tide-unverified / stale-chart / battery-date / IoT / fridge-status / watermaker-RO-hold / provisioning-readiness banners, `StandbyAtBoot` vs. `Armed` / Windvane indicators, and priority MSI alerts (`Mayday` \> `Pan-Pan` \> `Sécurité` \> `NAVAREA/WZ` \> `Forecast/VTS`). | **Off-grid mapplotting cap (P05) & P0 consolidation lock:** Active mapplotting stays capped in **P05** and `gemini-ax` P0 sleep consolidation is blocked whenever off-grid or not `Docked` \+ receiving external/charging power (`external_power_receiving == 1`); stays in P8 when idle/QSV decoding; keeps **HTNZIR HD156 15.6"** touch monitor dimmed (\~6W–8W) during quiet watchkeeping with immediate full/alert brightness override (\~16W–18W) on alarms. |
| **0x1C** | **Z370 Cores 2–4** | Signal K (`127.0.0.1` local bind \+ auth \+ runtime plugin lockdown; emits `AX_READY` on `eth0` post-S3 resume), pre-plan chart sync & currency gate (`Docked` \+ web reachable), **Docked AI Provisioning, Water & Meal-Planning Engine** (`Docked` mode only — see Section 3.4 & Appendix D), **Alpicool GE50 RO Pre-Chill / Hold / Restore Orchestrator** (Section 3.5), instrumentation battery timestamp/date tracking, top-6 boat IoT state & freshness, optional **Alpicool GE50 50L** fridge/freezer telemetry, NMEA 0183 / NMEA 2000 / AIS / DSC / NAVTEX / EGC parsing & deduplication, waypoint/bearing/distance/TTW/ETA math, and Pypilot \+ IMU attitude processing. | The 0W Hebridean Wind Vane is used primarily out at sea under steady wind; when `windvane_active == true`, Pypilot stays in `StandbyAtBoot` / disarmed (`allow_pypilot_steering == 0`) so electronic steering never fights the windvane lines. When `windvane_active == false` (such as motoring, light/no wind, harbor/close quarters, or stowed windvane), Pypilot remains available for explicit arming when sensor freshness checks pass; IoB/remote MQTT disabled by default. |
| **0x20** | **Z370 Core 5** | VBUS-isolated USB-HID 10-point multi-touch input (HTNZIR HD156 touch data cable on non-Core-0 USB controller), persistent-alias serial/NMEA 0183, NMEA 2000 / CAN (Actisense NGT-1, slcand, MCP2515 / MCP251xfd), optional rate-limited BLE telemetry pushes to the **7.5" Gicisky e-paper tag**, and `episodic.wal` (CRC32C) writes to RAM / SSD `AX_STM` (`sync` executed before S3 suspend). | Capacitive touch input is isolated off Core 0 USB and uses a VBUS-blocked USB cable so \+5V never back-feeds into a sleeping Z370 motherboard during S3 sleep; supports software touch-lock (`monitor_touch_locked`) against spray alongside a backup physical trackball/rotary controller. |

### 3.1 Pre-Plan Chart Sync, Stale-Chart Warning, `256 GB` NVMe Partitioning & Instrumentation Battery Date

- **Pre-Plan Chart Sync & Stale Warning:** When `motion_state == VesselMotionState::Docked` and a web/chart-update connection is available before route planning, attempt to download/refresh relevant charts for the planned departure, passage corridor, and destination; if offline or not docked, use local charts. Check each chart's issue/update date against `chart_max_age_days` (30 days default) and surface an explicit stale-chart warning if any chart is old or unverified—while cross-checking against current notices to mariners, depth margins, and visual lookout.  
- **`256 GB` NVMe Storage Layout, PCIe `2.1` \+ `USB 3.0` Audit & Read-Only Underway Discipline:** With the `256 GB` **SK hynix `BC711` `M.2 2230` `NVMe`** (`ORDERED`) on the **Radxa Cubie A5E**, organize storage cleanly while keeping active watch loops in RAM (`< 350 MB` active RAM \+ `1024 MB` `LZ4 ZRAM`), auditing `PCIe 2.1` `NVMe` link stability alongside shared `USB 3.0` host resources, locking active charts read-only (`ro`) underway, and keeping the `microSD` slot empty in active duty given `microSD > NVMe > eMMC` boot priority:  
  - Active `< 140 MB` `Piccolo-2go` Marine OS (`SquashFS zstd`) \+ a dedicated local rescue/rollback OS slot so recovery is local on the `Cubie A5E`.  
  - Active read-only `/mnt/charts/active` (`~32 GB` typical corridor/passage pack, mirrored with `Z370` `AX_STM` and mounted `ro` underway) plus `/mnt/charts/archive` (`~64 GB` regional/backup chart packs & rollback snapshot) and `/mnt/telemetry-log` (bounded, batched flight-recorder blocks for DSC/NAVTEX/Weatherfax/track/battery/IoT/GE50/RO events \+ watchdog & thermal/health self-checks, flushed periodically rather than per-packet).  
- **Instrumentation Battery Date:** Every battery telemetry record includes `battery_reported_epoch_sec` (UTC timestamp/date when the battery measurement was captured) and `battery_sample_age_sec`, flagging stale or missing battery timestamps (`battery_telemetry_stale_flag`) so watchkeeping never treats an old reading as live state.

### 3.2 Top 6 Common Boat IoT Items (Sailing Research, Magazines & Reddit) & Alpicool GE50 Monitoring

Across sailing magazines (such as *Yachting Monthly* and *Practical Boat Owner*) and cruiser/DIY discussions on Reddit, boat monitoring builds most commonly center on six practical sensor classes—debounced against wave motion/sloshing and timestamped with `iot_reported_epoch_sec` / `iot_sample_age_sec`:

1. **Bilge High-Water & Automatic Bilge Pump Cycle Sensor (Bit 0):** Detects rising bilge water or tracks automatic bilge pump run cycles to warn against dock/mooring ingress or pump blockages early.  
2. **House & Starter Battery Voltage / Shunt Monitor (Bit 1):** Tracks pack voltage/state and shore-power or charging drops alongside `battery_reported_epoch_sec`.  
3. **GPS Geo-Fence / Anchor-Drag Watch (Bit 2):** Alerts if the vessel drifts outside a set anchor or berth perimeter.  
4. **Cabin & Locker Temperature / Humidity Sensor (Bit 3):** Monitors below-deck climate and dampness/condensation trends in cabins or lockers.  
5. **Hatch / Companionway / Locker Contact Switch (Bit 4):** Reports open/closed state on companionways, hatches, or lockers for weather and security checks.  
6. **Water / Fuel / Holding Tank Level Sensor (Bit 5):** Tracks tank fill percentages with motion/sloshing debounce.  
- **Alpicool GE50 50L Fridge/Freezer Telemetry (12V/24V DC, ECO 45W / MAX 60W, \-20 °C to 20 °C):** Tracks cavity temperature (`fridge_temp_c`), setpoint (`fridge_target_c`), pre-RO saved setpoint (`fridge_pre_ro_saved_target_c`), operating mode (ECO 45W / MAX 60W / idle), active compressor flag (`ge50_compressor_running`), RO hold flag (`ge50_inhibit_during_ro`), battery protection level (H/M/L), and timestamp freshness (`fridge_reported_epoch_sec` / `fridge_sample_age_sec`), keeping ventilation openings unobstructed and mounting within the 40° tilt tolerance away from heat sources or heavy rain/washdown.

### 3.3 Schedule-Aligned Broadcast Wake & Exact `/sys/class/rtc/rtc0/wakealarm` Fallback

When the Z370 suspends to S3 (\~2.5W), it wakes into P8 watchkeeping (\~60W–68W) strictly when maritime data is either **received** (unscheduled `$CDDSC`/`$CDDSE` from the GX1400GPS/E, AIS CPA, 518/490 kHz NAVTEX, or debounced sensor alert via Cubie 102B WoL) or **expected to be received** (`next_broadcast_epoch - 90 s`):

1. **Compute Next Broadcast Epoch (`compute_next_scheduled_broadcast_wake()`):** Evaluates enabled UK/offshore schedules—BBC Radio 4 Shipping Forecast (00:48, 05:20, 12:01, 17:54 FM/DAB, noting 198 kHz LW ended June 2026), BBC Inshore Waters Forecast (00:48 R4 FM, 05:35 R3 FM), HM Coastguard 4-hourly VHF MSI (Ch 62, 63, 64, 10), 518/490 kHz NAVTEX 4-hourly station UTC slots, and Northwood/DWD HF Weatherfax—automatically switching from `CoastalUk` to `Offshore` beyond 25 nm from the UK coastline.  
2. **Sync With Cubie A5E (`eth0`) & Arm `/sys/class/rtc/rtc0/wakealarm`:** Prior to S3 suspend, flushes `AX_STM` WAL (`sync`), sends a 40-byte `AxScheduledWakeSyncFrame` over `eth0` (`10.42.0.1 <-> 10.42.0.2`) to the Cubie A5E, clears `/sys/class/rtc/rtc0/wakealarm` (`0`), and writes `next_broadcast_epoch - 90`. If Cubie WoL arrives early, Z370 clears the RTC alarm and wakes immediately; if the Cubie is mid-reboot, `/sys/class/rtc/rtc0/wakealarm` still wakes the Z370 at the exact broadcast window (`scheduled_wake_due = 1`).  
3. **Post-S3 `AX_READY` Replay Handshake:** Upon resume, Signal K / `ax-marine-daemon` sends `AX_READY` over `eth0` so the Cubie A5E drains its `tmpfs` alert/NMEA replay queue only after the Z370 ingestion pipeline is listening.

### 3.4 Docked AI Provisioning, Water & Galley Meal-Planning Capability (`VesselMotionState::Docked` Only)

When the vessel is **docked** (`motion_state == VesselMotionState::Docked`) and `provisioning_ai_enabled != 0`, `gemini-ax` / Mode 4 provides an interactive and ledger-backed **Offshore Provisioning & Galley Meal-Planning Assistant** on Cores 2–4 (`0x1C`) that integrates passage duration, crew headcount, locker stowage geometry, watermaker/tank capacity (`CommonBoatIotBit::IotTankLevel`), and `Alpicool GE50 50L` cold-chain limits before casting off (see **Appendix D**):

1. **Passage Buffer & Water Calculator (`compute_buffered_crew_days()` / `compute_required_water_litres()`):** Multiplies `crew_count × planned_passage_days` and applies a **25% to 30%** buffer (`provisioning_buffer_pct = 25..30`, default `30%`) across food, potable water, cooking fuel, medical kits, spares, and low-impact cleaning supplies. Budgets **3.0 L/person/day** in temperate/UK waters (**3.5 L/person/day** when `tropical_climate_flag != 0`) plus the 25%–30% buffer, recommending seawater boiling (pasta/potatoes) and seawater wash-up routines to conserve freshwater tankage.  
2. **Stowage Ledger & Stability Mapping (`AX_STM` / Drive Sheet Sync):** Maps **Item, Quantity, Expiry/Prep Priority, and Exact Locker Location** (Plan 1 or Plan 2 yacht layouts in Appendix B), keeping heavy tins, water containers, and root vegetables low and central for stability.  
3. **Rough-Sea Flexible Meal Rotation & Batch-Cook Scheduler:** Uses flexible rotations (pasta, rice, one-pot stews, pulses, tinned fish/meats, fresh-catch slots) with **Day 1–3 pre-cooked / vacuum-sealed batch meals** for rough weather, cross-checked against `Alpicool GE50 50L` cold-chain temperatures (`fridge_temp_c` / `fridge_target_c`) and perishable produce sequence (leafy greens/soft fruit first \-\> hardy cabbage, carrots, apples, citrus, potatoes, sweet potatoes, onions, garlic, hard cheeses, unwashed eggs \-\> shelf-stable stores).  
4. **Pest, Moisture & Galley Hygiene Enforcement (`provisioning_galley_prep_ok`):** Strips all corrugated cardboard ashore, peels/marks tin labels with indelible marker, cushions glass jars, separates bananas from ethylene-sensitive produce, and designates sealed sea-day rubbish stowage.

### 3.5 Direct 12V RO Watermaker (2-Cubby Apollo 60L Recommended / 1-Cubby Apollo 30L Option / Option 3 Not Recommended), Taste Filter & Alpicool GE50 Hold

- **Batch Configuration Hierarchy (`3.0 L/person/day` basis):**  
  - **Recommended — 2-Cubby Apollo (`2 × Chubby Apollo 30L = 60 L`) \+ `21"` `SW30-2521`:** Safer than a single tank (if one Chubby fails, the second still holds clean water as backup) and much easier to chock low and central than a tall/long `80 × 37 × 37 cm` `60 L` vessel. Delivers `~56–60 L` usable batch capacity (`~8–10 days` for 2 crew at `3.0 L/day`, or `~4.5–5 days` for 4 crew, before the `25–30%` buffer) for `~£1,558–£1,609` incl. UK VAT, post-tank taste filter, and spares. Fill sequentially one `30 L` Chubby at a time (`0 bar` gas-post vented fill; `0.3–1.0 bar` / `5–15 psi` floating-dip-tube dispense) and pace energy across separate runs or midday solar/motoring charging windows.  
  - **Option for Smaller Boats / Smaller Crew — 1-Cubby Apollo (`1 × Chubby Apollo 30L = 30 L`):** Best where settee/berth locker space is tight (`Contessa 32`, `Westsail 32`, `Moody 35`, `Jeanneau Sun Odyssey 35`) or for solo/couple/shorter runs (`~4.5–5 days` for 2 crew or `~9–10 days` solo at `3.0 L/day` before buffer), using `1 × Chubby Apollo 30L` (`~£1,482–£1,533` with `21"` `SW30-2521`, or `~£1,440–£1,490` with `14"` `SW30-2514`).  
  - **(Not Recommended) — Option 3: Direct 12V RO to Main Tank Without Chubby Apollo:** Not recommended because it lacks dedicated batch isolation and floating-dip-tube control, risking blending of older tank water or off-spec permeate.  
- **Dedicated Busbar Circuit Separation (Hardware Prevention):**  
  - Keep the **Direct 12V RO Watermaker** (`Pumptec 107SS .105 cam 12V DC` \+ `SEAFLO 51 12V` boost pump, `~225–265W` / `~17.6–20.7A` at `12.8V`) on its own dedicated **`10 mm² (8 AWG)` tinned cable** and **`35A–40A` fuse/breaker** straight from the `12.8V` house busbar—never sharing a branch breaker with the **Alpicool GE50 50L** or cabin/compute loads.  
  - Give the **Alpicool GE50 50L** (`ECO 45W` / `MAX 60W`) its own dedicated fused `12.8V` feed with battery protection (`H/M/L`) and cable gauge sized so normal compressor cycling cannot trip the watermaker's breaker.  
- **AI-Coordinated Pre-Chill, Hold & Restore Sequence (`Alpicool GE50` \+ `watermaker_active`):**  
  1. Before starting a desalination run (`watermaker_active == 1`), `Mode 4` / `Signal K` pulls `fridge_temp_c` and `fridge_target_c` from the **Alpicool GE50**.  
  2. Saves `fridge_pre_ro_saved_target_c = fridge_target_c`, drops `fridge_target_c` slightly lower to pre-chill if needed (or lets an active cycle finish first), and holds compressor start-ups (`ge50_inhibit_during_ro = 1`) during the run so the insulated `50 L` cabinet holds cold temperatures without current stacking.  
  3. Once desalination completes (`watermaker_active` returns to `0`), clears `ge50_inhibit_during_ro` and restores `fridge_target_c = fridge_pre_ro_saved_target_c`.  
- **Post-Tank Galley Taste-Polishing Filter (\~£25–£45):** Standard `10"` (`1/2"` BSP) housing with a coconut-shell activated carbon block (or remineralising carbon cartridge) downstream of the tank/dispense line before the galley drinking tap.

### 3.6 Radxa Cubie A7S (`RS504 V1.10`, `Allwinner A733`) Opt-In Companion Node Rules

- **Voyage & Cabin Recording Scope:** When enabled (`cubie_a7s_companion_on != 0`), the `Cubie A7S` (`50.8 × 50.8 mm`, `2× Cortex-A76` up to `2.0 GHz` \+ `6× Cortex-A55` up to `1.8 GHz` \+ `1× XuanTie E902` RISC-V up to `200 MHz` \+ `3 TOPS@INT8` NPU) records voyage and/or cabin footage while travelling via its `4-lane MIPI CSI` (`J5`) camera interface and hardware `H.265/H.264` encoder (up to `4K@30fps`); any post-voyage file transfer and video editing are explicitly outside the scope of this marine specification.  
- **Shared Waterproof Container With Transparent Window & Same-Supplier Order:** Both the `Cubie A7S` and its companion display (`USBC 2` `J4` DisplayPort Alt Mode up to `4Kp60`) may be housed together inside a **waterproof container with a transparent viewing window**, ordered together with your other custom `Cubie` waterproof container from the same supplier—provided internal volume, `FAN` (`J7`) / heatsink thermal dissipation, cable strain relief, and dry/non-submerged mounting are respected.  
- **Electrical & Steering Guardrails:** Power the `Cubie A7S` via a regulated `5V` rail (`USBCO` `J16` `USB 2.0` `5V` power/OTG or `J6` pins `2 & 4`), keep all `30-pin` (`J6`) and un-pre-soldered `15-pin` (`J11`) GPIO signals strictly at `3.3V` (`3.63V` max tolerance), `rfkill`\-block `Wi-Fi 6` offshore when using `BT 5.4` (`BLE`), and **never drive tiller/steering actuators directly from raw GPIO pins**—keeping `0W` windvane steering (`Qty 2` spares) and `Pypilot` (`StandbyAtBoot`, mutually exclusive with `windvane_active != 0`) as the sole steering paths while keeping primary watchkeeping on the `Cubie A5E`.

### 3.7 Vivante VIP9000 NPU, ACUITY Toolkit, G2D, Model Testing, `eth1`/GPIO/`NVMe` Audit & Tina/GitLab Reference Boundaries

- **NPU Availability by SoC:** Standard `A527` has no NPU; `T527` integrates `2 TOPS@INT8` (`NPU v2`, software `v1.13`), and `A733` (`Cubie A7S`) integrates `3 TOPS@INT8` (`NPU v3`, software `v2.0`). Keep `A5E 2GB-A527` dedicated to lean watchkeeping (`< 350 MB` RAM) rather than on-board NPU/OpenCV/Ollama bloat.  
- **`eth1`, `40-Pin` GPIO & `PCIe 2.1` \+ `USB 3.0` Audit:** Keep `eth1` segregated on its own local telemetry/management/sensor subnet (separate from `eth0` `Z370` WoL/handshake), keep `40-pin` GPIO signal pins strictly at `3.3V` (`3.63V` max tolerance) with explicit Device Tree pinmuxing and zero direct raw-GPIO steering drives, and audit `PCIe 2.1` `NVMe` link stability and shared `USB 3.0` host bus load under `Piccolo-2go` Marine.  
- **Batched NVMe Telemetry & Health Checks:** Write periodic, batched telemetry blocks and watchdog/SoC/enclosure temperature health checks to `/mnt/telemetry-log` on the `256 GB` `BC711` `NVMe` instead of per-packet writes.  
- **Offline Compilation & Quantization Discipline:** Build and quantize models on an `x86` Linux host inside the matching `ACUITY` Docker image (`allwinner_v1.8.13` for `T527` `v2`; `allwinner_v2.0.10.2` for `A733` `v3`), validate quantization accuracy (`pcq`, `int16`, KLD, or `--compute-entropy` \+ `--hybrid` \-\> `quantize.json` rather than unverified `uint8`), inspect `.nb` files with `nbinfo`, and benchmark `.nb` execution on target with `vpm_run`.  
- **G2D DMA Constraints:** Where `G2D` (`g2d_sunxi`, `/dev/g2d`, `/dev/dma_heap/system`) is used on supported `A733`/`T527` companion nodes, allocate physically contiguous DMA buffers (`DMA_HEAP_IOCTL_ALLOC` \+ `mmap`), stay within the `4096×4096` source scaler cap (`8192×8192` returns `EPERM`), and verify `G2D 2.0` (`G2D_CMD_BITBLT_H`) vs. `G2D 1.0` (`G2D_CMD_BITBLT`) compatibility on your target kernel.  
- **Tina OS & GitLab Reference Docs (`gitlab.com/tina5.0_aiot/product/docs`):** Treat Allwinner Tina OS / Tina5.0 AIoT documentation and your downloaded GitLab docs archive in Google Drive as upstream vendor reference material rather than replacing your custom headless `Piccolo-2go` Marine `aarch64` image (`< 140 MB` `SquashFS zstd` \+ `1024 MB` `LZ4 ZRAM` \+ `/dev/watchdog`) on the `A5E 2GB-A527`.

---

## 4\. Power Efficiency, Windvane/Autopilot Watchkeeping & QSV Media Matrix (3,584 Wh Nominal / \~2,867 Wh Usable at 80% DoD)

Values below reflect net DC draw at the 12.8V LiFePO4 busbar for the mainline 1660-series (GTX 1660 / 1660 Super / 1660 Ti) marine configuration on a **Fogstar Drift 12V 280Ah** bank (\~2,867 Wh usable at 80% DoD), including RCNUN \+ PICO-BOX X7-ATX-500 conversion losses, the locked-in Radxa Cubie A5E (Piccolo-2go Marine) \+ 1 × RTL-SDR Blog V4L (\~1.5W), the featherweight **JCALLY JM6 Pro** (\~0.4W–0.8W host USB draw on `Z370` Core 0), and typical \<= 40 ft cabin listening (\~1.0W–2.2W normal listening; excluding optional **Cubie A7S** companion capture/display/NPU/G2D draw, optional **Alpicool GE50** compressor duty—45W `ECO` / 60W `MAX`, held off during active RO runs—and `~225–265W` direct 12V watermaker runs):

| Scenario & Activity Level | Active Hardware, Steering, GPU & Display States | Net DC Load (W) | 12.8V Bank Draw (A) | Energy Rate / 24h | Unmanaged Baseline (W) | Savings vs. Unmanaged | Endurance (80% DoD / \~2,867 Wh) |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| **1\. Docked — Quiet** *(Routine berth watch)* | Z370 in `DockedSleepS3` (2.5W) \+ weatherproofed Cubie A5E (3W) \+ V4L (1.5W) \+ HTNZIR HD156 dimmed/off-watch (6W) \+ BLE e-paper (0W) \+ Windvane stowed (0W), Autopilot `StandbyAtBoot` | **\~13.5W** | **1.05 A** | **324 Wh/day** | \~145W (3,480 Wh/day) | **91% saved** (3,156 Wh/day) | **\~212 hrs (8.9 days)** |
| **2\. Docked — Busy** *(Maintenance, P0 AI indexing, route & provisioning/meal planning)* | Z370 awake (P0 mapplot, provisioning/meal planner & `gemini-ax` consolidation only when `external_power_receiving=1`, else P05 on 1660 / 1660 Super / 1660 Ti) \+ Cubie A5E \+ V4L (6.5W) \+ HTNZIR HD156 full (16W) | **\~96.5W–136.5W** (\~185W–275W P0 shore) | 7.5–10.7 A (14.5–21.5 A P0) | \~970–1,120 Wh/day *(4h busy \+ 20h quiet)* | \~290W | **\~61–67% saved** | **\~61–86 hrs (2.6–3.6 days)** |
| **3\. Short Voyage — Quiet (Wind Vane at Sea \+ P8 Watch)** *(Steady sail on windvane, main node awake)* | Hebridean Wind Vane (0W) \+ Z370 P8 idle (UHD 630 KMS) \+ Cubie A5E \+ V4L (5.5W) \+ GNSS/CAN \+ HTNZIR HD156 dimmed (7W), Autopilot `StandbyAtBoot` | **\~63.5W–69.5W** | **4.96–5.43 A** | **1,524–1,668 Wh/day** | \~165W (3,960 Wh/day) | **58–62% saved** | **\~41.3–45.1 hrs (1.7–1.9 days)** |
| **4\. Short Voyage — Busy** *(Pilotage, harbour entry, heavy AIS/touch charts capped to P05 off-grid)* | Z370 awake (1660/1660 Super/1660 Ti in P05 \~88W \+ Core 0 JM6 Pro alarms on cabin speakers) \+ Cubie A5E \+ V4L (6.5W) \+ HTNZIR HD156 full (16W) *(Autopilot available when `windvane_active == 0` & armed)* | **\~89.5W (1660 / 1660 Super / 1660 Ti P05)** | 6.99 A | \~1,720–2,148 Wh/day *(8h busy \+ 16h quiet)* | \~265W (6,360 Wh/day) | **66–73% saved** | **\~32.0–40.0 hrs (1.3–1.7 days)** |
| **5a. Long Offshore — Quiet (Wind Vane at Sea \+ Cubie Watch / Event & Scheduled P8 Wake)** *(Default low-draw windvane passage at sea)* | Hebridean Wind Vane (0W) \+ Z370 in S3 (2.5W) \+ Cubie A5E (4W) \+ 1× RTL-SDR V4L (1.5W) \+ GNSS/Opto-VHF/Sensors (\~1.5W), waking Z370 to P8 (\~65W) on `$CDDSC`/AIS/MSI alerts or exact scheduled broadcast windows (-90 s) | **\~9W–11.5W sleep** (\~62W–67W awake burst) | 0.70–0.90 A sleep (4.84–5.23 A awake) | **\~216–276 Wh/day** *(mostly Cubie \+ V4L watch)* / **\~1,488–1,608 Wh/day** *(if P8 held continuous)* | \~165W (3,960 Wh/day) | **93–95% saved** *(sleep-gated)* / **59–62%** *(continuous P8)* | **\~249–319 hrs (10.4–13.3 days)** *(sleep-gated)* / **\~42.8–46.2 hrs (1.8–1.9 days)** *(continuous P8)* |
| **5b. Long Offshore — Quiet (Wind Vane at Sea \+ Continuous P8 Watch)** *(Main chart/AI node held awake continuously)* | Hebridean Wind Vane (0W) \+ Z370 P8 idle \+ Cubie A5E \+ V4L (5.5W) \+ GNSS/NAVTEX/AIS \+ HTNZIR HD156 dimmed (6W) | **\~61.5W–66.5W** | **4.80–5.20 A** | **1,476–1,596 Wh/day** | \~165W (3,960 Wh/day) | **60–63% saved** | **\~43.1–46.6 hrs (1.8–1.9 days)** |
| **6\. Long Offshore — Busy** *(Squall/traffic watch, frequent touch chart checks capped to P05 off-grid)* | Z370 alternating P8 (75%) & P05 active chart (25%) \+ Cubie A5E \+ V4L (6.5W) \+ HTNZIR HD156 alert/bright (14W) | **\~75.5W (1660 / 1660 Super / 1660 Ti)** | 5.90 A | \~1,812–2,100 Wh/day | \~220W (5,280 Wh/day) | **60–66% saved** | **\~32.8–38.0 hrs (1.4–1.6 days)** |
| **7\. Media — Audio Only (Z370 Core 0 FLAC\_AX \+ Cubie Watch)** | Z370 awake (`FLAC_AX` Core 0 \+ JM6 Pro \~0.6W \+ cabin speakers \~1.2W; HTNZIR dimmed/off-watch \~6W) \+ Cubie A5E \+ V4L (5.5W) | **\~63.5W (1660 / 1660 Super / 1660 Ti)** | 4.96 A | 127 Wh per 2h | \~165W | **56–62% saved** | **\~45.1 hrs (1.9 days)** |
| **8\. Media — Audio Only (Z370 Awake Underway)** | Z370 P8 idle \+ FLAC\_AX Core 0 \+ JM6 Pro (\~0.6W) \+ cabin speakers (\~1.5W) \+ Cubie \+ V4L (5.5W) \+ HTNZIR HD156 dimmed (6W) | **\~63.5W (1660 / 1660 Super / 1660 Ti)** | 4.96 A | 127–145 Wh per 2h | \~165W | **56–62% saved** | **\~39.5–45.1 hrs (1.6–1.9 days)** |
| **9\. Media — 1080p QSV Movie (Full / Dimmed Screen)** | UHD 630 **QSV** (\~17W pkg) \+ P8 GPU (10W 1660 / 1660 Super / 1660 Ti) \+ JM6 Pro (\~0.6W) \+ cabin speakers (\~1.5W) \+ Cubie \+ V4L (5.5W) \+ HTNZIR HD156 (16W full / 6W dim) | **\~77.5W full / \~66.5W dim** (1660 / 1660 Super / 1660 Ti) | 6.05 A / 5.20 A (1660 Ti) | 133–173 Wh per 2h (\~4.6–6.0% bank) | \~185W | **58–64% saved** | **\~33.1–43.1 hrs (1.4–1.8 days)** |
| **10\. Media — 4K HEVC QSV Movie (Full Screen)** | UHD 630 **QSV** (\~24W pkg) \+ P8 GPU (10W 1660 / 1660 Super / 1660 Ti) \+ JM6 Pro (\~0.6W) \+ cabin speakers (\~1.5W) \+ Cubie \+ V4L (5.5W) \+ HTNZIR HD156 full (16W) | **\~85.5W (1660 / 1660 Super / 1660 Ti)** | 6.68 A | 171–189 Wh per 2h | \~210W | **55–59% saved** | **\~30.3–33.5 hrs (1.3–1.4 days)** |

---

## 5\. Windvane & Autopilot Steering, Qty 2 Spares Ordering, Two-Receiver Radio/SDR, Watermaker, Cubie A7S Companion & Sensors Reference

### 5.1 DIY Laser-Cut 316L Stainless Steel Hebridean Wind Vane (\~£420–£580 Total Build) \+ Electronic Autopilot Role

- **Out-at-Sea Windvane Role (0 W Electrical Load):** Wind deflects the lightweight (\~450g) air vane \-\> vertical pushrod twists a streamlined American White Oak pendulum blade immersed in the water \-\> hydrodynamic lift swings the entire assembly on its single transom-level socket \-\> control lines routed through pushpit turning blocks pull the tiller (via a quick-release stainless chain link on a tiller pin) or wheel-steering drum. Saves **\~£4,500–£6,400** versus a new Hydrovane (£5,000–£7,000 new UK) while steering through the yacht's main rudder.  
- **Order Qty 2 of Commonly Broken or Wear-Prone Items Up Front:** Order **two (Qty 2\)** of steering control lines, pendulum/servo blades, pivot bushes/sleeves & pins, high-load brackets/plates, air vanes, and quick-release tiller/wheel fittings & shackles.  
- **Why You Still Need the Electronic Autopilot (Pypilot):** Used for motoring in calm/light wind, coastal/harbor maneuvering, or whenever `windvane_active == 0`; starts in `StandbyAtBoot` at boot and stays mutually exclusive with `windvane_active != 0` (never driven directly from raw `Cubie A7S` GPIO pins).  
- **Why CNC Laser Cutting (316L Stainless) Transforms the DIY Build:** Submitting 1:1 metric DXF/STEP flat patterns to a UK fiber-laser service (\~£180–£280) eliminates \~2 weekends of manual stainless cutting/drilling, delivers ±0.1 mm concentric pivot holes (0.2–0.3 mm undersized for hand-reaming), and upgrades the metalwork to marine-grade 316L (1.4404) stainless steel.

### 5.2 Two-Receiver Radio Architecture (Standard Horizon GX1400GPS/E \+ 1 × RTL-SDR Blog V4L) & MSI Schedule

- **VHF Marine Radio & DSC (Standard Horizon GX1400GPS/E — Masthead VHF Antenna):** Guards Ch 16 (156.800 MHz) and Ch 70 DSC (156.525 MHz) continuously via its dedicated second DSC receiver, outputting XOR-checksum-verified `$CDDSC` / `$CDDSE` sentences (White / Brown NMEA Out \+/-, 4800 baud) through an optocoupled RS-422-to-USB adapter to the Cubie A5E (Piccolo-2go Marine). Also covers Ch 62, 63, 64, 10 (4-hourly HM Coastguard MSI), Ch 67 (156.375 MHz) small craft safety, Ch 11, 12, 14, 68–74 VTS/port, and Ch 80 / M / M1 marinas/clubs. (Requires Ofcom Ship Radio Licence \+ RYA SRC).  
- **MF/HF & Weather Broadcast Receiver (1 × RTL-SDR Blog V4L R828S — Dedicated Separate MF/HF RX Whip/Loop):** Never connected to the masthead VHF TX coax. Uses its built-in 28.8 MHz upconverter to decode 518 kHz & 490 kHz NAVTEX (\~270 nm), BBC Radio 4 Shipping Forecast (FM/DAB, noting 198 kHz LW ended June 2026), BBC Inshore Waters Forecast, HM Coastguard MF (2182 / 2187.5 kHz), HF Weatherfax & RTTY (Northwood GYA, DWD Offenbach), WWV/WWVH/MSF, SafetyNET, and NOAA Weather Radio.

### 5.3 Direct 12V RO Watermaker, Chubby Apollo Batch Vessels, Taste Filter, Cubie A7S Companion, Sonar, Radar, Battery Date, Boat IoT & Alpicool GE50

- **Direct 12V RO Watermaker \+ Chubby Apollo Batch Vessels \+ Taste Filter:** Recommended **2 × Chubby Apollo 30L (`60 L`)** with `21"` `SW30-2521` (`~£1,558–£1,609` incl. VAT & spares—safer two-tank failover if one Chubby fails and easier low-and-central locker fit than a tall/long `80 × 37 × 37 cm` single `60 L` tank), **1 × Chubby Apollo 30L (`30 L`)** option for smaller boats/crews (`~£1,482–£1,533` with `21"` / `~£1,440–£1,490` with `14"`), and **Option 3 (direct to main tank without Chubby Apollo)** marked **(Not Recommended)**; direct `12.8V` `10 mm² (8 AWG)` dedicated circuit (`~225–265W` / `~17.6–20.7A`), `0 bar` vented fill, `0.3–1.0 bar` floating-dip-tube dispense, post-tank `10"` carbon taste filter (\~£25–£45), and `Alpicool GE50` pre-chill/hold/restore.  
- **Radxa Cubie A7S (`RS504 V1.10`, `Allwinner A733`) Opt-In Companion Node:** `50.8 × 50.8 mm` PCB (`4 × Ø2.7 mm` holes), `2× Cortex-A76` up to `2.0 GHz` \+ `6× Cortex-A55` up to `1.8 GHz` \+ `1× XuanTie E902` RISC-V up to `200 MHz` \+ `3 TOPS@INT8` NPU (`Vivante VIP9000` `v3` / SDK `v2.0`), `PowerVR BXM-4-64 MC1` GPU, `LPDDR5` up to `16 GB`, `1× GbE`, `Wi-Fi 6` (`rfkill`\-blocked offshore) \+ `BT 5.4`, `4-lane MIPI CSI` (`J5`) \+ `4K@30fps` H.265/H.264 encode for voyage/cabin recording while travelling (transfer/editing out of scope), `USBC 2` (`J4`, `USB 3.2` \+ `DP Alt Mode` up to `4Kp60`) for a companion display inside a **shared waterproof container with a transparent viewing window** (ordered with the other `Cubie` waterproof container from the same supplier), `USBCO` (`J16`) `5V` power input, `3.3V` logic GPIO (`J6` and un-pre-soldered `J11`), `FPC PCIe 3.0 x1` (`J3`), `FAN` (`J7`, `5V` PWM), and `G2D` (`/dev/g2d` \+ `/dev/dma_heap/system`).  
- **Wet / Submerged Sonar (Default):** **DFRobot SEN0599** (`IP68`, `5–600 cm` range, `8–16°` narrow beam, `5–24V` wide supply, `<= 10 mA` active / `<= 1 mA` standby, `115200` baud UART with `3.3V` logic I/O).  
- **Outdoor Air-Side Radar (Opt-In):** **Outdoor 24 GHz mmWave radar** (`IP67/IP68` sealed housing or non-metallic radome window in air).  
- **Battery Instrumentation Date & State:** Tracks `battery_reported_epoch_sec` and `battery_sample_age_sec` on the **Fogstar Drift 12V 280Ah** (`380 × 190 × 245 mm`, `~26 kg`, M8 terminals, built-in Bluetooth BMS \+ 5 °C heating assist).  
- **Top-6 Boat IoT Sensors (`iot_common_sensor_mask`) & Alpicool GE50 50L (`12V/24V` DC, `ECO 45W` / `MAX 60W`, `-20 °C` to `20 °C`):** Tracks bilge/pump, battery voltage/state, anchor drag, cabin temp/RH, hatch contact, tank level, and fridge cavity temp/setpoint/pre-RO saved setpoint/compressor hold state.

---

## 6\. Boat Layout, Dry Space, Conformal Coating & Heat Escape (26–40 ft)

On a **26 ft to 40 ft** sailing yacht (\~9–13 ft long × 8–11 ft wide / \~8–13 m³ typical saloon volume), place the battery and electronics bays **under a forward/mid-saloon settee or berth** or inside a **dedicated ventilated nav-station locker** above the waterline—never in the deep bilge sump, wet cockpit lockers, or engine compartment—and apply acrylic/silicone conformal coating (MG Chemicals 419D or 422B) to IP20 PCBs (Z370, PICO-BOX, buck boards) to prevent salt-mist corrosion:

| Location on a 26–40 ft Yacht | Dryness & Water Risk | Heat Escape & Thermal Behavior | Verdict for Battery, Electronics & Chubby Batch Vessels |
| :---- | :---- | :---- | :---- |
| **1\. Under Saloon Settee / Berth (Forward of Mast or Mid-Cabin, Above Bilge Sump)** | High (Good) — away from deep bilge water, cockpit locker rain/spray, and mast-step drips (if forward of the compression post/mast). | Moderate-to-High (Good with vent slots) — warm air naturally rises; adding low/high vent slots or a small quiet 12V exhaust fan venting into the main cabin moves heat out cleanly. | Best Primary Location for the Fogstar Drift 12V 280Ah battery (`380 × 190 × 245 mm`) \+ 500A shunt/busbars, strapped Chubby Apollo `30 L` (`~30 kg` full) batch vessels (dark, low & central), and heavy stores. |
| **2\. Dedicated Nav-Station Locker / Bench Bay (Below-Deck Chart Area)** | High (Very Good) — inside the main dry cabin, close to the HTNZIR HD156 15.6" touch display, GX1400GPS/E VHF, JM6 Pro \+ cabin speakers, and short cable runs. | Good with Upper Convection / Quiet Exhaust — warm air rises; a small upper vent or 12V whisper fan prevents heat buildup inside a closed cabinet; mount 5V 5A buck \< 0.5–1.0 m from Cubie box. | Best Home for Compute & Watchkeeping Bay (conformal-coated Z370 \+ GTX 1660 Ti 120W \+ X7-ATX-500 \+ RCNUN 24V 20A \+ Custom `IP65/IP67` Marine Container \~£12–£22 for **LOCKED-IN** Cubie A5E \+ **ORDERED** `256 GB` `BC711` `2230` `NVMe` \+ GX1400GPS/E; plus optional `Cubie A7S` companion container from same supplier). |
| **3\. Deep Bilge / Keel Sump** | Poor (Avoid) — collects condensation, stuffing-box drips, icebox/sink leaks, and sloshing water on heel. | Poor — cool at the bottom, but dampness and corrosion are severe; LiFePO4 terminals, DC-ATX boards, and unsealed provisions should never sit in standing bilge water. | Do Not Mount Electronics, Batteries, Chubby Vessels, or Food Stores Here (keep only a high-water bilge sensor). |
| **4\. Cockpit Lockers / Stern Lazarettes** | Poor (Avoid for Main Bay) — exposed to wet lines, fenders, hatch seals, cockpit scupper/drain leaks, and stern wave wash. | Variable / Sun-Baked — dark GRP lazarettes under a summer cockpit can trap heat or suffer dampness. | Avoid for Main Compute, Battery & Potable Batch Vessels (use only for sea-day sealed rubbish stowage and external windvane runs). |
| **5\. Engine Compartment / Soundbox** | Moderate-to-Poor — oil mist, vibration, and high ambient heat (50–70+ °C after motoring). | Hot — high heat soaks into adjacent lockers and harms LiFePO4 cycle life, electronics reliability, and food/water shelf life. | Keep Separate (maintain thermal/fire/fume separation; route only charging leads cleanly). |

---

## 7\. Pound-for-Pound Comparison vs. Commercial Marine Systems (2026 UK Pricing)

| Subsystem / Capability | Commercial Marine Equivalent (2026 UK Retail) | Your v5.57 \[AX\] \+ Cubie A5E (Piccolo-2go) \+ GX1400GPS/E \+ Hebridean & Autopilot Build *(Clean-Slate Purchase)* | Pound-for-Pound Verdict |
| :---- | :---- | :---- | :---- |
| **1\. Primary Touch Chartplotter (12"–15.6")** | **Raymarine Axiom 2 12** (£2,290–£2,620) or **Garmin GPSMAP 1223** (£1,780–£2,170) \+ Navionics+ / LightHouse charts (£198–£270 \+ annual renewals) | **HTNZIR HD156 15.6" 1080p 10-Point Touch** (£74.99) \+ used **GTX 1660 Ti** (\~£110–£140) on Z370 / i5-9600K \+ OpenCPN / AvNav (£0 open charts / oeSENC, off-grid mapplotting capped to P05) | **\~11× cheaper** (\~£200 vs. \~£2,200–£2,850) with a larger 15.6" screen, local AI (including docked provisioning/meal planning & GE50 RO hold), and QSV video—**trade-off:** dry cabin/nav-station mounting (IP20 conformal-coated vs. IPX6/IPX7). |
| **2\. Licensed VHF/DSC, Watchkeeping Sentinel, MF/HF SDR, Audio & NMEA Gateway** | Commercial Class D DSC VHF (\~£220–£350) \+ **Actisense NGT-1-USB** (\~£133–£196) \+ NAVTEX receiver (\~£350–£550) \+ marine audio (\~£1,000–£1,500 total) | **Standard Horizon GX1400GPS/E** (£148.46–£179.95) \+ optocoupled RS-422 adapter (\~£10) \+ **Radxa Cubie A5E (2GB, Piccolo-2go Marine — LOCKED IN)** (£51.63 shipped) \+ screwed-down **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe`** (£19.99 free delivery — **ORDERED**) in **Custom `IP65/IP67` Marine Container** (\~£12–£22 total; see Appendix F) \+ **1 × RTL-SDR V4L** (\~£30–£35) \+ **TOPGNSS GN-803G** (£24.25 shipped) \+ **JCALLY JM6 Pro** (\~£15–£22) \+ cabin speakers (\~£22–£26) \+ SEN0599 sonar \+ outdoor 24 GHz radar \+ top-6 IoT feeds \+ optional 7.5" Gicisky BLE e-paper (£72.79) \+ optional **Alpicool GE50 50L** (\~£142.49–£224.99) \+ optional `Cubie A7S` companion node/container | **\~3–4× cheaper** (\~£405–£495 core incl. `256 GB` `BC711` `2230` `NVMe` and custom `IP65/IP67` marine container) while adding IP65/IP67 protection on the watchkeeping node, full 518/490 kHz NAVTEX & HF Weatherfax via single V4L, `Z370` Core 0 `FLAC_AX` audio, and wired WoL \+ `AX_READY` orchestration. |
| **3\. Power Conditioning (12V LiFePO4 \-\> Compute)** | **Victron Orion-Tr Isolated DC-DC** (\~£150–£280) \+ ruggedized fanless marine PC (\~£800–£1,500) | **RCNUN 9–40V \-\> 24V 20A IP67** (£46.18 shipped) \+ **PICO-BOX X7-ATX-500** (£61.59) \+ two 5V 5A bucks (\~£20) | **\~8–12× cheaper** (\~£128 total), isolating the Z370 / 1660 Ti from 14.4V LiFePO4 charging spikes and delivering \~9W–11.5W watchkeeping. |
| **4\. Passage Self-Steering \+ Electronic Autopilot** | **Commercial Hydrovane** (£5,000–£7,000 new UK) or **Raymarine EV-200 Sail Pilot Pack** (£2,093–£3,795 \+ 15W–60W+ continuous draw) | **DIY Laser-Cut 316L Stainless Hebridean Wind Vane** (\~£420–£580 total, **0W draw** out at sea, with **Qty 2** ordered for wear/break items) \+ **Pypilot electronic autopilot** (\~£150–£300 DIY, mutually exclusive with active windvane; available when windvane is off / motoring / maneuvering) | **\~9–12× cheaper than a new Hydrovane** and **\~3.5–6× cheaper than an EV-200**, combining **0W offshore windvane steering** with **electronic autopilot backup/motoring capability**. |
| **5\. Direct 12V RO Watermaker \+ Chubby Apollo Batch Vessels \+ Taste Filter \+ Spares** | Commercial 12V/230V RO watermaker \+ installation (\~£3,500–£12,000+) | **Recommended 2-Cubby Apollo (`60 L`) Build:** Direct 12V `Pumptec 107SS` \+ `SEAFLO 51` \+ `21"` `SW30-2521` in `2.5" × 21"` `1,000 psi` FRP vessel \+ `316SS` fittings/relief \+ `DM-2` TDS \+ `LZM-6T` flowmeter \+ `10 psi` cut-off \+ carbon flush \+ **2 × Chubby Apollo 30L (`60 L`)** \+ post-tank `10"` carbon taste filter \+ spares (\~£1,558–£1,609; or \~£1,482–£1,533 for **1-Cubby `30 L`** smaller-boat/crew option) | **\~2.5–8× cheaper** than commercial desalinators with zero step-up conversion loss on your `12.8V` LiFePO4 bank, two-tank failover redundancy, and crisp post-tank drinking water taste. |
| **6\. Total Complete Vessel System *(Core Electronics \+ VHF/DSC \+ Windvane \+ Recommended 2-Cubby 60L Watermaker & Taste Filter, Clean-Slate Purchase)*** | **\~£12,700–£25,000+** | **\~£2,690–£3,085 total** *(\~£1,135–£1,475 excluding optional watermaker, Chubby batch vessels & taste filter; excl. existing Z370 & optional Cubie A7S companion)* | **\~5× to 9× better pound-for-pound value** across the entire vessel suite. |

---

## 8\. Consolidated C++20 Reference Header (`include/capsule_marine_final_spec.hpp`)

```c
#pragma once

#include <array>
#include <cmath>
#include <cstdint>

extern void set_gpu_pstate_p0_compute() noexcept;
extern void set_gpu_pstate_p05_mapplot() noexcept;
extern void set_gpu_pstate_p8_idle() noexcept;
extern void set_monitor_backlight_dim_watchkeeping() noexcept;
extern void set_monitor_backlight_alert_full() noexcept;
extern void set_touch_digitizer_enabled(bool enabled) noexcept;
extern bool send_cubie_wol_magic_packet(const std::array<uint8_t, 6>& target_mac) noexcept;
extern bool push_ble_epaper_status_frame(const char* status_summary) noexcept;

namespace ax::capsule::marine::final_spec {

enum class GpuProfile : uint8_t {
    Gtx1660Ti_MarineRec   = 0, // 120W Turing SM 7.5 (mainline recommended boat GPU; native FP16; P05-capped off-grid)
    Gtx1660Super_MarineAlt= 1, // 125W Turing SM 7.5 (mainline 1660-series option; native FP16; P05-capped off-grid)
    Gtx1660_MarineBase    = 2, // 120W Turing SM 7.5 (mainline 1660-series option; native FP16; P05-capped off-grid)
    Gtx980Ti_BenchAiCore  = 3  // 250W Maxwell SM 5.2 (Appendix C bench/AI profile; cap via nvidia-smi -pl; P05-capped off-grid)
};

enum class SteeringState : uint8_t {
    StandbyAtBoot = 0,
    Disarmed      = 1,
    Armed         = 2
};

enum class TideVerificationStatus : uint8_t {
    UnverifiedMissingData = 0,
    StaleData             = 1,
    Verified              = 2
};

enum class ChartGpuState : uint8_t {
    AutomatedP8   = 0,
    MapplotP05    = 1,
    InteractiveP0 = 2
};

enum class DisplayBacklightState : uint8_t {
    DimWatchkeeping = 0,
    AlertFullBright = 1
};

enum class VesselMotionState : uint8_t {
    Docked   = 0,
    Anchored = 1,
    Underway = 2
};

enum class MainAiPowerState : uint8_t {
    AwakeActive   = 0,
    DockedSleepS3 = 1,
    WakingViaWoL  = 2
};

enum class AlarmSensorSource : uint8_t {
    None           = 0,
    BilgeHighWater = 1,
    AnchorDrag     = 2,
    LowBatteryDc   = 3,
    ShallowDepth   = 4,
    HazardOrAccess = 5
};

enum class FridgeCoolingMode : uint8_t {
    IdleOrOff = 0,
    Eco45W    = 1, // Alpicool GE50 ECO mode (~45W)
    Max60W    = 2  // Alpicool GE50 MAX mode (~60W)
};

enum class WaterBatchMode : uint8_t {
    TwoCubby60LRec       = 0, // Recommended: 2 x Chubby Apollo 30L = 60L batch (21" SW30-2521; failover + easy fit)
    OneCubby30LCompact   = 1, // Smaller boat / smaller crew option: 1 x Chubby Apollo 30L = 30L batch
    MainTankNoCubbyAvoid = 2  // (Not Recommended): direct to main tank without Chubby batch isolation
};

enum CommonBoatIotBit : uint8_t {
    IotBilgeOrPump   = 1u << 0, // 1. Bilge high-water / bilge pump cycle sensor
    IotBatteryMon    = 1u << 1, // 2. House/starter battery voltage or shunt monitor
    IotAnchorFence   = 1u << 2, // 3. GPS geo-fence / anchor-drag watch
    IotCabinTempRh   = 1u << 3, // 4. Cabin/locker temperature & humidity sensor
    IotHatchContact  = 1u << 4, // 5. Hatch / companionway / locker contact switch
    IotTankLevel     = 1u << 5  // 6. Water / fuel / holding tank level sensor
};

struct alignas(8) MarineModeConfig {
    uint8_t  allow_nmea0183_out             = 0;
    uint8_t  allow_nmea2000_tx_pgn          = 0;
    uint8_t  allow_pypilot_steering         = 0;
    uint8_t  steering_state                 = static_cast<uint8_t>(SteeringState::StandbyAtBoot);
    uint8_t  send_initial_state_on_boot     = 0;
    uint8_t  allow_rem_actuation            = 0;
    uint8_t  allow_unauth_mqtt_cmd          = 0;
    uint8_t  low_power_watch_mode           = 0;
    uint8_t  optional_alarm_sensor_on       = 0;
    uint8_t  alarm_sensor_source            = static_cast<uint8_t>(AlarmSensorSource::None);
    uint8_t  alarm_sensor_verified_ok       = 0;
    uint8_t  wol_enabled                    = 1;
    uint8_t  scheduled_wol_enabled          = 1; // Enabled: wakes on received OR expected broadcast (-90 s)
    uint8_t  scheduled_wake_due             = 0;
    uint8_t  monitor_dim_when_idle          = 1;
    uint8_t  monitor_5v_buck_dedicated      = 1;
    uint8_t  monitor_touch_enabled          = 1;
    uint8_t  monitor_touch_locked           = 0;
    uint8_t  speaker_5v_buck_dedicated      = 1;
    uint8_t  cubie_weatherproof_ip65        = 1;
    uint8_t  ble_epaper_75_enabled          = 0;
    uint8_t  external_power_receiving       = 0;
    uint8_t  mapplot_require_dock_pwr       = 1;
    uint8_t  qsv_hw_decode_required         = 1;
    uint8_t  windvane_active                = 0; // Active primarily out at sea under wind; mutually exclusive with Pypilot steering
    uint8_t  windvane_wake_on_signal        = 1;
    uint8_t  ais_or_msi_signal_active       = 0;
    uint8_t  tide_status                    = static_cast<uint8_t>(TideVerificationStatus::UnverifiedMissingData);
    uint8_t  wgs84_datum_ok                 = 1;
    uint8_t  imu_calibrated_ok              = 0;
    uint8_t  gpu_power_cap_enforced         = 1;
    uint8_t  outdoor_24ghz_radar_on         = 0;
    uint8_t  chart_sync_on_dock_web         = 1; // Check/download latest relevant charts when Docked + online before route planning
    uint8_t  chart_stale_warning_active     = 0; // Set when any chart along planned route is older than threshold or unverified
    uint8_t  battery_telemetry_stale_flag   = 1; // Set when battery instrumentation timestamp/date is stale or missing
    uint8_t  alpicool_ge50_enabled          = 0; // Opt-in Alpicool GE50 50L 12V/24V fridge/freezer telemetry (-20C..20C)
    uint8_t  fridge_cooling_mode            = static_cast<uint8_t>(FridgeCoolingMode::IdleOrOff);
    uint8_t  fridge_batt_prot_level         = 2; // 0=Low, 1=Medium, 2=High battery protection
    uint8_t  fridge_telemetry_stale_flag    = 1; // Set when fridge timestamp/date is stale or missing
    uint8_t  iot_common_sensor_mask         = 0; // Bitmask of active top-6 boat IoT sensors (CommonBoatIotBit)
    uint8_t  iot_telemetry_stale_flag       = 1; // Set when boat IoT timestamp/date is stale or missing
    uint8_t  windvane_qty2_spares_ordered   = 1; // Order Qty 2 up front for control lines, blades, bushes/pins, brackets, vanes & fittings
    uint8_t  allow_p0_consolidation_offgrid   = 0; // Must remain 0: blocks gemini-ax P0 consolidation unless Docked + external_power_receiving
    uint8_t  vhf_dsc_opto_nmea_on           = 1; // Standard Horizon GX1400GPS/E optocoupled RS-422 $CDDSC/$CDDSE active
    uint8_t  single_v4l_mf_hf_on            = 1; // Single RTL-SDR Blog V4L (R828S) dedicated to 518/490 kHz NAVTEX & HF WFAX
    uint8_t  provisioning_ai_enabled        = 1; // Docked AI provisioning, water & galley meal-planning assistant
    uint8_t  provisioning_buffer_pct        = 30; // 25% to 30% extra food/water reserve for weather delays or calms
    uint8_t  tropical_climate_flag          = 0; // 0 = 3.0 L/person/day temperate; 1 = 3.5 L/person/day tropical
    uint8_t  seawater_galley_conserve_on    = 1; // Use seawater for washing up & boiling pasta/potatoes to conserve fresh water
    uint8_t  provisioning_galley_prep_ok    = 0; // 1 = cardboard stripped, tins marked, glass cushioned, bananas separated, rubbish plan set
    uint8_t  crew_count                     = 2; // Active passage crew count for ration/water calculations
    uint8_t  watermaker_12v_direct_enabled  = 0; // Direct 12V Pumptec 107SS + SEAFLO 51 RO watermaker (no 12V->24V step-up)
    uint8_t  watermaker_active              = 0; // Asserted when 12V watermaker current sense detects an active desalination run
    uint8_t  ge50_inhibit_during_ro         = 1; // Requests pre-chill/hold of Alpicool GE50 compressor while watermaker_active != 0
    uint8_t  ge50_compressor_running        = 0; // Tracks active Alpicool GE50 compressor state (ECO 45W / MAX 60W)
    uint8_t  tank_taste_filter_installed    = 1; // Post-tank 10" coconut-shell activated carbon drinking water taste filter fitted
    uint8_t  water_batch_mode               = static_cast<uint8_t>(WaterBatchMode::TwoCubby60LRec); // 2-Cubby 60L recommended
    uint8_t  chubby_apollo_count            = 2; // 2 x Chubby Apollo 30L (60L) recommended; 1 x 30L for smaller boats/crew
    uint8_t  cubie_a7s_companion_on         = 0; // Opt-in Radxa Cubie A7S (RS504 V1.10 / A733) companion node (MIPI CSI / 4Kp60 DP / NPU)
    uint8_t  cubie_a7s_shared_win_box       = 0; // Shared waterproof container w/ transparent window (same supplier as Cubie box)
    uint8_t  eth1_segregated_subnet_on      = 1; // Dedicated isolated telemetry/management/sensor subnet on second GbE port (eth1)
    uint8_t  nvme_pcie21_usb3_audited_ok    = 0; // Set after verifying PCIe 2.1 NVMe link + USB 3.0 shared bus stability
    uint8_t  batched_nvme_telemetry_on      = 1; // Periodic batched flight-recorder writes + watchdog/thermal health checks on NVMe
    uint16_t planned_passage_days           = 5; // Planned passage duration before applying 25-30% buffer
    uint16_t chart_max_age_days             = 30; // Flag charts older than 30 days as stale before finalizing route plan
    uint16_t battery_nominal_ah             = 280; // Fogstar Drift 12V 280Ah (3,584Wh nominal / ~2,867Wh @ 80% DoD)
    float    fridge_temp_c                  = 4.0f;  // Measured cavity temperature in Celsius
    float    fridge_target_c                = 4.0f;  // Active setpoint in Celsius (-20C..20C)
    float    fridge_pre_ro_saved_target_c   = 4.0f;  // Saved normal setpoint before pre-RO lower-target / hold sequence
    float    fridge_power_watts_est         = 0.0f;  // ~45W ECO / ~60W MAX when actively cooling, 0W when idle/off
    uint32_t battery_sample_age_sec         = 0; // Age in seconds of the latest battery telemetry reading
    uint32_t fridge_sample_age_sec          = 0; // Age in seconds of the latest fridge telemetry reading
    uint32_t iot_sample_age_sec             = 0; // Age in seconds of the latest top-6 boat IoT reading
    uint64_t battery_reported_epoch_sec     = 0; // UTC epoch timestamp/date recorded for battery instrumentation
    uint64_t fridge_reported_epoch_sec      = 0; // UTC epoch timestamp/date recorded for Alpicool GE50 telemetry
    uint64_t iot_reported_epoch_sec         = 0; // UTC epoch timestamp/date recorded for top-6 boat IoT telemetry
    GpuProfile gpu_profile                  = GpuProfile::Gtx1660Ti_MarineRec;
    VesselMotionState     motion_state       = VesselMotionState::Docked;
    MainAiPowerState      main_ai_state      = MainAiPowerState::AwakeActive;
    ChartGpuState         gpu_state          = ChartGpuState::AutomatedP8;
    DisplayBacklightState backlight_state    = DisplayBacklightState::DimWatchkeeping;
    uint8_t               pad1[3]{};
    std::array<uint8_t, 6> main_ai_mac{};
    uint8_t               pad2[2]{};
    std::array<char, 32> primary_gnss_model{"TOPGNSS_GN-803G"};
    std::array<char, 32> watch_node_model{"Radxa_Cubie_A5E_2G_Piccolo2go"};
    std::array<char, 32> watch_case_model{"Custom_IP65_IP67_Marine_Box"};
    std::array<char, 32> battery_bank_model{"Fogstar_Drift_12V_280Ah"};
    std::array<char, 32> monitor_model{"HTNZIR_HD156_15.6_Touch"};
    std::array<char, 32> dac_model{"JCALLY_JM6_Pro_CX31993"};
    std::array<char, 32> speaker_model{"Creative_Pebble_V2_35mm"};
    std::array<char, 32> secondary_epaper_model{"Gicisky_7.5_BLE_EPaper"};
    std::array<char, 32> windvane_model{"Hebridean_316L_LaserCut"};
    std::array<char, 32> sonar_sensor_model{"DFRobot_SEN0599_IP68"};
    std::array<char, 32> fridge_cooler_model{"Alpicool_GE50_50L_12V24V"};
    std::array<char, 32> primary_vhf_dsc_model{"Standard_Horizon_GX1400GPS_E"};
};
static_assert(sizeof(MarineModeConfig) == 512);

inline bool is_turing_low_tdp_marine_gpu(const MarineModeConfig& cfg) noexcept {
    return (cfg.gpu_profile == GpuProfile::Gtx1660Ti_MarineRec) ||
           (cfg.gpu_profile == GpuProfile::Gtx1660Super_MarineAlt) ||
           (cfg.gpu_profile == GpuProfile::Gtx1660_MarineBase);
}

inline bool gpu_supports_native_fp16(const MarineModeConfig& cfg) noexcept {
    return is_turing_low_tdp_marine_gpu(cfg);
}

inline bool should_attempt_chart_web_sync(const MarineModeConfig& cfg, bool web_reachable) noexcept {
    return (cfg.chart_sync_on_dock_web != 0) &&
           (cfg.motion_state == VesselMotionState::Docked) &&
           web_reachable;
}

inline bool can_run_docked_provisioning_ai(const MarineModeConfig& cfg) noexcept {
    return (cfg.provisioning_ai_enabled != 0) &&
           (cfg.motion_state == VesselMotionState::Docked);
}

inline bool should_hold_ge50_for_watermaker(const MarineModeConfig& cfg) noexcept {
    return (cfg.alpicool_ge50_enabled != 0) &&
           (cfg.ge50_inhibit_during_ro != 0) &&
           (cfg.watermaker_active != 0);
}

inline uint32_t compute_buffered_crew_days(const MarineModeConfig& cfg) noexcept {
    const uint32_t base_crew_days = static_cast<uint32_t>(cfg.crew_count) *
                                    static_cast<uint32_t>(cfg.planned_passage_days);
    const uint8_t clamped_buf = (cfg.provisioning_buffer_pct < 25u) ? 25u : cfg.provisioning_buffer_pct;
    return static_cast<uint32_t>(std::ceil(static_cast<double>(base_crew_days) *
                                           (1.0 + (static_cast<double>(clamped_buf) / 100.0))));
}

inline float compute_required_water_litres(const MarineModeConfig& cfg) noexcept {
    const float daily_litres = (cfg.tropical_climate_flag != 0) ? 3.5f : 3.0f;
    return static_cast<float>(compute_buffered_crew_days(cfg)) * daily_litres;
}

inline bool is_chart_stale(const MarineModeConfig& cfg,
                           uint64_t now_sec,
                           uint64_t chart_updated_sec,
                           bool chart_date_verified) noexcept
{
    if (!chart_date_verified || chart_updated_sec == 0 || chart_updated_sec > now_sec) {
        return true;
    }
    const uint64_t max_age_sec = static_cast<uint64_t>(cfg.chart_max_age_days) * 86400ULL;
    return (now_sec - chart_updated_sec) > max_age_sec;
}

inline bool is_battery_telemetry_fresh(const MarineModeConfig& cfg,
                                     uint64_t now_sec,
                                     uint32_t max_age_sec = 300u) noexcept
{
    if (cfg.battery_telemetry_stale_flag != 0 ||
        cfg.battery_reported_epoch_sec == 0 ||
        cfg.battery_reported_epoch_sec > (now_sec + 2ULL)) {
        return false;
    }
    return cfg.battery_sample_age_sec <= max_age_sec;
}

inline bool is_fridge_telemetry_fresh(const MarineModeConfig& cfg,
                                    uint64_t now_sec,
                                    uint32_t max_age_sec = 300u) noexcept
{
    if (cfg.alpicool_ge50_enabled == 0 ||
        cfg.fridge_telemetry_stale_flag != 0 ||
        cfg.fridge_reported_epoch_sec == 0 ||
        cfg.fridge_reported_epoch_sec > (now_sec + 2ULL)) {
        return false;
    }
    return cfg.fridge_sample_age_sec <= max_age_sec;
}

inline bool is_iot_telemetry_fresh(const MarineModeConfig& cfg,
                                 uint64_t now_sec,
                                 uint32_t max_age_sec = 300u) noexcept
{
    if (cfg.iot_common_sensor_mask == 0 ||
        cfg.iot_telemetry_stale_flag != 0 ||
        cfg.iot_reported_epoch_sec == 0 ||
        cfg.iot_reported_epoch_sec > (now_sec + 2ULL)) {
        return false;
    }
    return cfg.iot_sample_age_sec <= max_age_sec;
}

inline bool can_allow_high_power_mapplot(const MarineModeConfig& cfg) noexcept {
    if (cfg.mapplot_require_dock_pwr == 0) {
        return true;
    }
    return (cfg.motion_state == VesselMotionState::Docked) && (cfg.external_power_receiving != 0);
}

inline bool can_allow_p0_sleep_consolidation(const MarineModeConfig& cfg) noexcept {
    if (cfg.allow_p0_consolidation_offgrid != 0) {
        return true;
    }
    return (cfg.motion_state == VesselMotionState::Docked) && (cfg.external_power_receiving != 0);
}

inline ChartGpuState resolve_mapplot_gpu_state(const MarineModeConfig& cfg,
                                               bool mapplot_active,
                                               bool media_playback_active) noexcept
{
    if (!mapplot_active) {
        return ChartGpuState::AutomatedP8;
    }
    (void)media_playback_active;
    if (can_allow_high_power_mapplot(cfg)) {
        return ChartGpuState::InteractiveP0;
    }
    return ChartGpuState::MapplotP05;
}

inline bool can_execute_active_steering(const MarineModeConfig& cfg,
                                        uint64_t now_sec,
                                        uint64_t sample_sec,
                                        uint32_t gps_fix_age_ms,
                                        uint32_t nav_sensor_age_ms,
                                        uint32_t imu_age_ms,
                                        bool hardware_disengage_asserted) noexcept
{
    if (hardware_disengage_asserted || cfg.windvane_active != 0) {
        return false;
    }
    if (!cfg.allow_pypilot_steering ||
        (!cfg.allow_nmea0183_out && !cfg.allow_nmea2000_tx_pgn) ||
        cfg.steering_state != static_cast<uint8_t>(SteeringState::Armed)) {
        return false;
    }
    if (sample_sec == 0 || sample_sec > (now_sec + 2ULL)) {
        return false;
    }
    return (cfg.wgs84_datum_ok != 0) &&
           (cfg.imu_calibrated_ok != 0) &&
           (gps_fix_age_ms <= 5000u) &&
           (nav_sensor_age_ms <= 2000u) &&
           (imu_age_ms <= 2000u);
}

inline bool should_cubie_wake_main_ai(const MarineModeConfig& cfg, bool explicit_wake_req) noexcept {
    if (cfg.main_ai_state != MainAiPowerState::DockedSleepS3 || !cfg.wol_enabled) {
        return false;
    }
    const bool verified_alarm = (cfg.optional_alarm_sensor_on != 0) &&
                                (cfg.alarm_sensor_source != static_cast<uint8_t>(AlarmSensorSource::None)) &&
                                (cfg.alarm_sensor_verified_ok != 0);
    const bool scheduled_wake = (cfg.scheduled_wol_enabled != 0) &&
                                (cfg.scheduled_wake_due != 0);
    const bool windvane_signal_wake = (cfg.motion_state == VesselMotionState::Underway) &&
                                      (cfg.windvane_active != 0) &&
                                      (cfg.windvane_wake_on_signal != 0) &&
                                      (cfg.ais_or_msi_signal_active != 0 || cfg.scheduled_wake_due != 0);
    return explicit_wake_req || verified_alarm || scheduled_wake || windvane_signal_wake;
}

inline DisplayBacklightState resolve_target_backlight(const MarineModeConfig& cfg, bool alert_active) noexcept {
    if (alert_active || cfg.alarm_sensor_verified_ok != 0) {
        return DisplayBacklightState::AlertFullBright;
    }
    return (cfg.monitor_dim_when_idle != 0)
        ? DisplayBacklightState::DimWatchkeeping
        : DisplayBacklightState::AlertFullBright;
}

} // namespace ax::capsule::marine::final_spec
```

---

## Appendix A: Custom IP65/IP67 Marine Container (\~£12–£22 Total) & Piccolo-2go Marine OS Guide

This appendix gives a step-by-step guide to housing, wiring, and imaging the **locked-in Radxa Cubie A5E** (`8-core Arm Cortex-A55`, `Arm G57 MC1` GPU, `Dual GbE`, `Wi-Fi 6`, `BT 5.4`, `256 GB` SK hynix `BC711` `M.2 2230` `NVMe` **ORDERED**, `USB 3.0`, `40P GPIO`; cross-check the `V1.2` schematic in Drive and Radxa's `V1.20` hardware files/dimensions before drilling) inside a **Custom `IP65/IP67` Marine Container** (\~150 × 100 × 60 mm internal clearance, \~£12–£22 total for weatherproof box, bottom glands, and standoffs)—and notes ordering an additional custom waterproof container (including a transparent viewing window where housing a `Cubie A7S` companion node plus display) from the same supplier—across vessels from **32 ft to 40 ft** (**Bavaria 38 Cruiser**, **Jeanneau Sun Odyssey 35**, **Moody 35**, **Dufour 375 Grand Large**, **Contessa 32**, **Westsail 32**, and **Valiant 40**).

**Safety First:** Always disconnect the 12.8V battery / 5V buck feed before drilling enclosure holes, mounting standoffs, or plugging in cables, and never drill through the top lid gasket area. Do **not** take shortcuts with the open-port `Radxa Metal Case 7264` (`£11.59 + £7.74` shipping \= `£19.33` landed) even when screwed high inside the cabin—see **Appendix F** for why your **Custom `IP65/IP67` Marine Container (\~£12–£22 Total)** is both equal/cheaper landed and far safer against cabin condensation, spray, and cable pull. On heavy-displacement bluewater classics (Contessa 32, Westsail 32, Valiant 40), expect steeper heel/motion and tighter interior joinery than on wide-beam modern cruisers (Bavaria 38 Cruiser, Dufour 375 Grand Large, Jeanneau Sun Odyssey 35, Moody 35), so dry-fit and sea-trial the box before permanent fastening.

### A.1 Parts & Tools Checklist

- **Custom `IP65/IP67` Marine Container (\~£12–£22 Total):** Gasketed IP65/IP67 polycarbonate (or ABS) box (\~150 × 100 × 60 mm internal space; \~130 × 90 × 55 mm minimum) with silicone lid gasket and corner mounting ears; for an optional `Cubie A7S` (`50.8 × 50.8 mm`, `4 × Ø2.7 mm` holes) \+ companion display assembly, a custom waterproof container with a transparent viewing window can be ordered together from the same supplier with adequate volume and cooling (`FAN` `J7` / heatsink).  
- **Cable Glands & RF Feedthrough:** 3–4 waterproof compression glands (PG7 or M12 for 16 AWG power, optocoupled NMEA 0183, and sensor cables; PG9 or M16 for shielded `eth0`/`eth1` patch cables) plus a sealed SMA bulkhead pigtail for the dedicated MF/HF receive whip/loop (`1 × RTL-SDR Blog V4L`).  
- **Mounting & Cooling:** 4 × M2.5 standoffs (8–10 mm height) matched to your measured Cubie A5E mounting pattern (cross-checked against `V1.2` schematic and `V1.20` hardware files) \+ matching screws \+ M2 retention screw for your **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD** (`HFM256GD3GX013N BC`, `£19.99` free delivery — **ORDERED**), low-profile aluminum heatsink with thermal pad for the SoC, 15 cm shielded USB extension pigtail for the RTL-SDR V4L, and a small silica-gel desiccant pack.  
- **OS & Chart Media (Piccolo-2go Marine `aarch64` Buildroot on Screwed-Down `256 GB` `M.2 2230` `NVMe`):** Flash the headless **Piccolo-2go Marine** target (\< 140 MB read-only SquashFS zstd rootfs \+ rescue slot \+ 1024 MB LZ4 ZRAM, `/dev/watchdog` `RuntimeWatchdogSec=15s` \+ thermal/health self-checks, `Wi-Fi 6` `rfkill`\-blocked offshore, and \< 350 MB active RAM footprint) plus your multi-region `/mnt/charts` mirror (active corridor `ro` underway \+ archive/rollback \+ periodic batched `/mnt/telemetry-log` flight recorder) onto the screwed-down `256 GB` `M.2 2230` `NVMe` SSD—keeping the `microSD` slot empty in active duty given Radxa's `microSD Card > NVMe SSD > On-board eMMC` boot priority and referencing `GPT` images (`Balena Etcher` / `dd`), `FEL` tools (`PhoenixSuit` / `LiveSuit` / `PhoenixCard`), `radxa-pkg/u-boot-aw2501` (`make deb` in Dev Container), Tina OS / `gitlab.com/tina5.0_aiot/product/docs` (archived in Google Drive as a reference), and `ACUITY` / `vpm_run` / `nbinfo` / `G2D` on NPU-capable companion nodes as needed.

### A.2 Step-by-Step Weatherproof Assembly & Verification

1. **Measure the Physical Board, Check `V1.2` Schematic Populate Status (`NC/` Parts) & Position Bottom Glands:** Measure your physical Cubie A5E board and standoff holes in hand against the `V1.2` schematic (`AXP717C` \+ `AXP323`, `YT8531C_CA` dual GbE, `UU4` `GMA340` `PCIe`/`USB3`, `BOOT-SEL-ADC`, and `NC/` optional parts such as `U2` SPI flash / `U11` EEPROM / `OSC-32K` / `eMMC`) and `V1.20` hardware files, note whether your unit is the `T527` industrial version (`-40 to 85 °C`, `Vivante VIP9000` NPU `v2` `2 TOPS@INT8`) or standard `A527` variant (no NPU), mark gland holes along the **bottom wall** (never the top lid) clear of standoffs and lid gasket, drill pilot then gland-sized holes, and smooth all cut edges. *Verification:* Test-fit each gland in its hole and confirm the internal locknut tightens flat without touching the board or lid seal.  
2. **Mount the 5V 5A Buck Converter \< 0.5–1.0 m Away & Bolt the Cubie A5E \+ `256 GB` `M.2 2230` `NVMe` SSD:** Position the dedicated 12.8V \-\> 5.0V 5A buck converter within 0.5–1.0 m of the Custom `IP65/IP67` Marine Container (putting longer runs on the 12.8V 16 AWG side), install the four 8–10 mm M2.5 standoffs, bolt the Cubie A5E onto the standoffs, fit and screw down your **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD** (`HFM256GD3GX013N BC`), press the heatsink \+ thermal pad onto the SoC, connect the 1 × RTL-SDR V4L via its 15 cm shielded USB pigtail, leave the `microSD` slot empty in active duty (`microSD > NVMe > eMMC` boot priority), and place a silica-gel desiccant pack in a dry corner. *Verification:* Board sits level with at least 8 mm clearance beneath it, the `2230` `NVMe` SSD is screwed down securely, and zero port strain acts on the V4L dongle.  
3. **Route Cables Through Glands, Form External Drip Loops, and Seal Lid:** Feed the 16 AWG 5.0V power lead (fused at 3A–5A at the busbar), shielded `eth0` (`10.42.0.2`) and `eth1` (segregated subnet) cables, optocoupled RS-422 USB lead (Standard Horizon GX1400GPS/E White/Brown), TOPGNSS GN-803G, and SEN0599/24 GHz radar leads through their glands, leave a gentle internal slack loop with a tie-wrap strain anchor, tighten each gland nut snugly (hand-tight plus \~1/4 turn), form a **100–150 mm downward drip loop** outside each gland, and close the gasketed lid. *Verification:* Water running down any external cable drips off the bottom of its loop rather than reaching the gland seal.  
4. **Dry-Test Piccolo-2go Marine Boot, `PCIe 2.1` \+ `USB 3.0` Bus Stability, `AX_READY` Replay & Enclosure Warmth Before Sea Trial:** Verify clean boot from `NVMe` with `microSD` empty (\< 350 MB RAM), `PCIe 2.1` `NVMe` link \+ concurrent `USB 3.0`/`2.0` stability, `/dev/watchdog` \+ thermal/health self-checks, periodic batched `/mnt/telemetry-log` writes, `$CDDSC` NMEA injection from the GX1400GPS/E, 102-byte WoL wake to Z370 on `eth0`, `AX_READY` handshake before `tmpfs` replay, and steady watchkeeping draw (\~9W–11.5W with Z370 in S3), checking enclosure warmth after 30–60 minutes before sea trials. *Verification:* Cubie A5E stays online with zero link drops, `PCIe`/`USB` errors, or watchdog resets, and sea-trial movement confirms zero chafe or slack pull.

---

## Appendix B: Two LiFePO4 (Fogstar Drift 12V 280Ah) Battery & Marine Electronics Plans for Specific Yacht Models

This appendix lays out **two practical LiFePO4 (Fogstar Drift 12V 280Ah, 3,584 Wh nominal / \~2,867 Wh usable at 80% DoD, 380 × 190 × 245 mm, \~26 kg, M8 terminals, built-in Bluetooth BMS \+ 5 °C low-temp heating assist) \+ marine electronics plans** tailored to your target fleet (**Bavaria 38 Cruiser**, **Jeanneau Sun Odyssey 35**, **Moody 35**, **Dufour 375 Grand Large**, **Contessa 32**, **Westsail 32**, and **Valiant 40**).

**Battery & Hull Safety:** Always mount the Fogstar Drift 12V 280Ah battery above any bilge/hull water line on a non-slip tray with a 40A–45A ANL/MIDI primary fuse right at the positive busbar, keep charging above 0 °C (32 °F), conformal-coat IP20 PCBs (Z370, PICO-BOX, buck converters), and never exhaust warm workstation or engine-bay air directly onto the battery casing. Verify windvane transom clearance (600–1000 mm freeboard), order **Qty 2** of commonly broken/wear windvane items up front, and verify quick-release tiller/wheel linkages on your specific hull, testing during dry-fit and sea trials before final screw-down.

### Plan 1: Saloon Settee/Berth Battery Bay \+ Nav-Station Compute Bay *(Best Fit for Bavaria 38 Cruiser, Jeanneau Sun Odyssey 35, Moody 35 & Dufour 375 Grand Large)*

- **Battery & DC Busbar Zone (Under Saloon Settee / Berth, Above Bilge Sump):**  
  - Place the **Fogstar Drift 12V 280Ah** (380 × 190 × 245 mm) upright on a raised (\>= 50–100 mm) non-slip marine tray under a dry saloon settee or berth above any bilge/hull water line, well clear of mast-step drips and engine heat.  
  - Mount the 500A shunt, main 12.8V busbar, 40A–45A ANL/MIDI fuse for the Z370 (RCNUN 9–40V \-\> 24V 20A), 3A–5A blade fuses for the 5V 5A buck rails, dedicated VHF breaker/fuse (Standard Horizon GX1400GPS/E), dedicated `10 mm² (8 AWG)` 12V RO watermaker feed/breaker (never shared with Alpicool GE50), and dedicated Alpicool GE50 fused feed in an accessible dry spot with 100–150 mm drip loops.  
  - Provide guarded low/high ventilation slots into the saloon cabin so any gentle warming stays mild while the battery remains in a comfortable cabin temperature band.  
- **Compute, VHF/DSC & Watchkeeping Zone (Nav-Station Locker / Bench Bay):**  
  - House the conformal-coated Z370 (i5-9600K) \+ GTX 1660 Ti (P05 off-grid mapplotting cap & P0 consolidation lock unless `Docked` \+ `external_power_receiving == 1`), PICO-BOX X7-ATX-500 (24V into VIN1 & VIN2 via 14 AWG), RCNUN 24V 20A (10 AWG from busbar), 5V 5A bucks (\< 1.0 m from Cubie box), and the **Custom `IP65/IP67` Marine Container (\~£12–£22 Total)** holding the **LOCKED-IN** Radxa Cubie A5E (**ORDERED** `256 GB` `BC711` `M.2 2230` `NVMe` \+ 1 × RTL-SDR V4L; `microSD` slot empty in active duty) inside the nav-station locker with a high warm-air exhaust into the main cabin (plus an optional same-supplier transparent-window waterproof container for a `Cubie A7S` companion node \+ display).  
  - Flush-mount or bracket-mount the **Standard Horizon GX1400GPS/E** at the nav station (wiring White/Brown NMEA Out through the optocoupled RS-422 adapter into the Cubie A5E, and keeping its masthead VHF antenna \>= 2 m away from the V4L's MF/HF receive whip/loop), alongside the **HTNZIR HD156 15.6" touch display** and **JCALLY JM6 Pro** (`Z370` Core 0\) \+ cabin speakers.

### Plan 2: Forward/Mid-Cabin or Protected Berth Battery Bay \+ Ventilated Nav-Station Bay *(Best Fit for Contessa 32, Westsail 32 & Valiant 40 — or Tighter Lockers)*

- **Battery & DC Busbar Zone (Protected Berth / Mid-Cabin Locker Above Waterline):**  
  - Install the **Fogstar Drift 12V 280Ah** (380 × 190 × 245 mm) on a raised (\>= 50–100 mm) strapped marine tray inside a dry forward/mid-cabin berth or protected locker above the bilge line, well away from cockpit scupper/hatch drips and engine-bay heat.  
  - Run a fused 10 AWG (6 mm²) tinned marine feed (40A–45A ANL/MIDI fuse near the battery/busbar) with 100–150 mm drip loops to the nav-station power stage, keep dedicated separate circuits for the direct 12V RO watermaker (`10 mm² / 8 AWG`) and Alpicool GE50, and keep a silica-gel desiccant pack in a dry corner clear of terminals.  
- **Compute, VHF/DSC & Watchkeeping Zone (Ventilated Nav-Station Locker):**  
  - Keep the conformal-coated Z370 \+ GTX 1660 Ti, RCNUN 24V 20A \+ X7-ATX-500, 5V 5A bucks, and **Custom `IP65/IP67` Marine Container (\~£12–£22 Total)** holding the **LOCKED-IN** Radxa Cubie A5E (**ORDERED** `256 GB` `BC711` `M.2 2230` `NVMe` \+ 1 × RTL-SDR V4L; `microSD` slot empty in active duty) in the nav-station locker with **low cool-air intake and high warm-air exhaust** into the dry cabin so rising heat escapes freely without warming the battery compartment.  
  - Use the **0W laser-cut 316L Hebridean Wind Vane** primarily out at sea under wind while keeping Pypilot in `StandbyAtBoot` (`windvane_active == 1`), retain Pypilot arming whenever `windvane_active == 0` (such as motoring or close quarters), guard Ch 16 / Ch 70 DSC on the **Standard Horizon GX1400GPS/E**, and hold \~9W–11.5W watchkeeping on the **Cubie A5E (Piccolo-2go Marine)**—waking the Z370 only on real `$CDDSC`/AIS/NAVTEX alerts or exact scheduled forecast slots (`next_broadcast_epoch - 90 s`).

### B.1 Quick Selection & Verification Steps Across Your Target Boats

1. **Match Plan 1 or Plan 2 to Your Hull's Locker & Transom Geometry:** Use **Plan 1** on wider cruisers (**Bavaria 38 Cruiser**, **Jeanneau Sun Odyssey 35**, **Moody 35**, **Dufour 375 Grand Large**) where saloon settee/berth lockers are roomy and dry, or **Plan 2** on **Contessa 32**, **Westsail 32**, and **Valiant 40** (or any boat with crowded saloon lockers), while verifying transom freeboard (600–1000 mm), ordering **Qty 2** of commonly broken/wear windvane parts, and verifying quick-release tiller/wheel line geometry plus your electronic autopilot (Pypilot) fallback for motoring/harbors. *Verification:* Battery sits \>= 50–100 mm above hull/bilge water lines, clear of engine heat and cockpit/hatch drips, with unobstructed windvane swing, tiller/wheel release, spare pairs packed, and \>= 2 m antenna separation between masthead VHF TX and V4L MF/HF RX.  
2. **Verify Convection/Exhaust Path, Drip Loops, Circuit Separation & Primary Fuses:** Ensure warm air from the nav-station/compute bay can rise and exit into the dry cabin without blowing onto the LiFePO4 battery, confirm every cable has a 100–150 mm downward drip loop, verify the direct 12V watermaker and Alpicool GE50 have separate dedicated circuits/breakers, and verify all primary fuses are installed. *Verification:* Airflow openings are clear of stowed gear, and no water can wick or drip into enclosures or terminals.  
3. **Run a Timed Thermal, Watchkeeping, RO Hold & Sea-Trial Check:** Test `DockedSleepS3` / `UnderwayWindvaneS3` (\~9W–11.5W Cubie \+ V4L watchkeeping), P8 watchkeeping (\~62W–67W), P05 off-grid mapplotting (GTX 1660 / 1660 Super / 1660 Ti), and Alpicool GE50 pre-chill / `ge50_inhibit_during_ro` hold / setpoint restoration during a direct 12V RO watermaker run, checking temperatures on the battery (Fogstar Drift 12V 280Ah \+ `battery_reported_epoch_sec` instrumentation date), top-6 boat IoT feeds (`iot_reported_epoch_sec`), **Alpicool GE50 50L** (`fridge_reported_epoch_sec` / `fridge_temp_c` / `fridge_target_c`), RCNUN 24V 20A, X7-ATX-500, Z370, and Custom `IP65/IP67` Marine Container. *Verification:* Temperatures remain comfortable and steady with no heat trapping, breaker trips, voltage drop, or motion-induced cable/mount strain.

---

## Appendix C: Supplementary GTX 980 Ti Bench & AI Guide \+ 1660-Series Used-Boat Buyer Notes

This supplementary appendix covers your existing **NVIDIA GeForce GTX 980 Ti** (250W TDP, Maxwell SM 5.2, 580.196.11 legacy driver, FP32/Q4\_0/Q8\_0 only—FP16 disabled) for bench testing and local AI workloads, alongside practical guidance for builders shopping used 1660-series GPUs for boat deployment.

### C.1 Running Your GTX 980 Ti on the Bench Without Overloading DC Rails

- **Why 1660-Series Is the Mainline Boat Default:** A used GTX 1660 Ti (120W TDP, Turing SM 7.5, single 8-pin PCIe, native FP16 \+ INT8)—or GTX 1660 / GTX 1660 Super—cuts thermal and amp-hour load roughly in half compared to a 250W GTX 980 Ti (SM 5.2, dual 6+2-pin PCIe), making it much cleaner for off-grid sailing on a 3,584 Wh (\~2,867 Wh usable) LiFePO4 bank.  
- **Bench Power-Capping Workflow (`nvidia-smi`):** On your Z370 bench rig, inspect power bounds first (`nvidia-smi -q -d POWER`), enable persistence mode (`sudo nvidia-smi -pm 1`), and apply a conservative power ceiling (`sudo nvidia-smi -pl <watts>` within your card's VBIOS limits) before running sustained loads so you test realistic DC draw and thermal behavior without hitting full 250W peaks unexpectedly.  
- **Keep P05 Off-Grid Rules & UHD 630 Display Consistency:** Even when testing with `GpuProfile::Gtx980Ti_BenchAiCore`, keep off-grid mapplotting capped in P05 and `allow_p0_consolidation_offgrid = 0` enforced unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`, and keep Core 1 (Intel UHD 630\) handling KMS/DRM chart display and QSV decode (`mpv --hwdec=qsv`) so your boat display/audio path stays identical.

### C.2 Used-Buyer Checklist for GTX 1660 / 1660 Super / 1660 Ti Boat Cards

- **Cooling & Corrosion:** Check heatsink fins for salt/damp corrosion and spin fans by hand for bearing grit or wobble.  
- **Power & Slot Fit:** Confirm a clean single 8-pin PCIe power connector, intact shroud/bracket, and clearance inside your Z370 \+ PICO-BOX X7-ATX-500 locker layout before final boat mounting (applying conformal coating to exposed non-connector PCB areas before deployment).

---

## Appendix D: Docked AI Provisioning, Water Budgeting & Galley Meal-Planning Playbook

When `VesselMotionState::Docked` is active on the Z370 (`can_run_docked_provisioning_ai()`), `gemini-ax` / Mode 4 executes this structured provisioning workflow and saves the resulting manifest and stowage map to `AX_STM` (`Samsung 970 PRO`) and Google Drive (`/Piccolo-AX/`):

### D.1 Passage Readiness & Buffer Rules

1. **Calculate Buffered Crew-Days (`compute_buffered_crew_days()`):** Multiply `crew_count × planned_passage_days`, then add **25% to 30%** reserve (`provisioning_buffer_pct = 30` default) to cover headwinds, calms, or port-entry delays.  
2. **Budget Potable Water (`compute_required_water_litres()`):** Allocate **3.0 litres per person per day** in temperate/UK waters (**3.5 litres per person per day** in tropical climates) multiplied by the buffered crew-days. Configure galley routines to use seawater for washing up and boiling pasta or potatoes, rinsing with a splash of fresh water (`seawater_galley_conserve_on = 1`).  
3. **Map Stowage Low and Central:** Output a searchable stowage table (Item, Quantity, Expiry/Priority, Locker ID) placing heavy tins, water containers, and root vegetables low and near the keel/centerline to preserve yacht stability and trim.  
4. **Pre-Departure Gear & Spares Gate:** Cross-check watermaker filters/membranes, Chubby Apollo batch vessels, post-tank carbon taste filter spares, medical kit expiry dates, windvane `Qty 2` spares (`windvane_qty2_spares_ordered`), engine/rigging spares, and biodegradable/low-impact cleaning supplies before departure.

### D.2 Tiered Food, Water & Chilled-Chain Allocation

| Storage Tier & Shelf Life | Recommended Offshore Staples & Produce | Handling, Chilled-Chain & Galley Rules |
| :---- | :---- | :---- |
| **Tier 1: Chilled / Frozen (`Alpicool GE50 50L`, `12V/24V` DC)** | Pre-cooked rough-sea batch meals (vacuum-sealed stews, curries, pasta sauces), fresh meat/fish for Days 1–3, butter, soft dairy. | Cross-check `fridge_temp_c` (`-20 °C` to `20 °C`), `fridge_target_c`, `fridge_pre_ro_saved_target_c`, and `fridge_batt_prot_mode` (`H/M/L`); pre-chill and hold compressor cycles during RO runs (`ge50_inhibit_during_ro`). |
| **Tier 2: Hardy Fresh Produce (Unrefrigerated Ventilated Net/Hammock)** | Citrus (oranges, lemons, limes), apples, carrots, white/red cabbage, potatoes, sweet potatoes, onions, garlic, hard aged cheeses, unwashed fresh eggs. | Store in cool, dry, ventilated mesh/lockers; **keep bananas strictly separated** so ethylene gas does not prematurely ripen nearby apples, citrus, or tomatoes. |
| **Tier 3: Dry Staples & Tinned Stores (Low & Central Lockers)** | Rice, pasta, rolled oats, bread flour/yeast, dried lentils/beans/pulses, tinned tomatoes, tinned fish/meats, tinned fruit, nut butters, olive/cooking oils, UHT milk. | Vacuum-pack or double-bag dry goods in moisture-proof containers; strip all cardboard outer packaging ashore and label bare tins with an indelible marker. |

### D.3 Rough-Weather Meal Rotation & Galley Pest/Waste Hygiene

- **Flexible Meal Rotation Over Rigid Menus:** Schedule adaptable rotations (one-pot rice/lentil dishes, pasta with tinned fish/tomatoes, hearty stews, flatbreads, and fresh-catch slots) rather than fixed calendar menus, pre-cooking and vacuum-sealing 2–4 heavy-weather meals while docked so crew can reheat safely in a single gimballed pot during rough sea states.  
- **Pre-Sail Pest, Glass & Waste Checklist (`provisioning_galley_prep_ok`):**  
  - **Strip All Cardboard Ashore:** Remove corrugated cardboard boxes and sleeves before bringing stores aboard to cut stowage volume and prevent cockroach/silverfish eggs entering the bilge/joinery.  
  - **De-Label & Mark Tins:** Peel paper labels off cans (which rot and clog bilge pumps when damp) and write contents \+ best-before date on the lid in waterproof indelible marker.  
  - **Cushion Glass & Plan Sea-Day Rubbish:** Wrap any glass jars/bottles in socks, tea towels, or bubble wrap against heel/slamming, and designate a sealed, odour-tight rubbish locker for multi-day passages.

---

## Appendix E: Chubby Apollo (`30 L` / `60 L`) Batch Desalination & Taste-Filter Guide (`3.0 L/Person/Day`)

- **Recommended — 2-Cubby Apollo (`60 L`) Build (`2 × Chubby Apollo 30L` \+ `21"` `SW30-2521`):** Safer than a single tank (if one Chubby fails, the second still holds clean water as backup) and much easier to chock low and central than a tall/long `80 × 37 × 37 cm` single `60 L` vessel. Provides `~56–60 L` usable batch water (`~8–10 days` for 2 crew at `3.0 L/day` pre-buffer; `~7–7.5 days` with a `25–30%` buffer). Fill sequentially one `30 L` Chubby at a time (`0 bar` gas-post vented fill; `0.3–1.0 bar` / `5–15 psi` floating-dip-tube dispense) and pace runs across separate runs or midday solar/motoring charging windows.  
- **Option for Smaller Boats / Smaller Crew — 1-Cubby Apollo (`30 L`) Build (`1 × Chubby Apollo 30L`):** Best for tighter lockers (`Contessa 32`, `Westsail 32`, `Moody 35`, `Jeanneau Sun Odyssey 35`) or smaller/shorter-passage crews (`~4.5–5 days` for 2 crew or `~9–10 days` solo at `3.0 L/day` pre-buffer).  
- **(Not Recommended) — Option 3: Direct 12V RO to Main Tank Without Chubby Apollo:** Not recommended because it lacks dedicated batch isolation and floating-dip-tube control.  
- **Post-Tank Taste Filter (\~£25–£45):** Standard `10"` (`1/2"` BSP) coconut-shell activated carbon block (or remineralising carbon cartridge) downstream of the tank/dispense line before the galley drinking tap.

---

## Appendix F: Warning — Use Custom IP65/IP67 Marine Container (\~£12–£22 Total) and Do Not Take Shortcuts With Radxa Metal Case 7264

**Warning — Do Not Take Shortcuts With the Radxa Metal Case 7264:** Even if mounted high inside the cabin on a **26–40 ft** yacht (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, or `Valiant 40`), do **not** substitute the open-port **Radxa Metal Case 7264** (`£11.59 + £7.74` shipping \= `£19.33` landed) for your **Custom `IP65/IP67` Marine Container (\~£12–£22 Total)**:

1. **No Cost Advantage Landed:** At `£11.59` plus `£7.74` shipping (`£19.33` landed), the `Radxa Metal Case 7264` costs roughly the same as—or slightly more than—your **Custom `IP65/IP67` Marine Container (\~£12–£22 Total)** including bottom cable glands and `M2.5` standoffs.  
2. **Open Cutouts Expose Electronics High in the Cabin:** Being mounted high inside the cabin keeps the board out of standing bilge water, but cabin condensation drips, salt-laden air, companionway/hatch spray during knockdowns or heavy weather, and washdown mist can still enter open port cutouts and unsealed cable entries.  
3. **Why the Custom `IP65/IP67` Marine Container (\~£12–£22 Total) Is Required:** A gasketed `IP65/IP67` polycarbonate/ABS enclosure (\~150 × 100 × 60 mm) with bottom cable glands, `100–150 mm` external drip loops, `4 × M2.5` standoffs, SoC heatsink \+ thermal pad, and silica-gel desiccant protects your **LOCKED-IN** `Radxa Cubie A5E` and screwed-down **`256 GB` SK hynix `BC711` `M.2 2230` `NVMe` SSD** (`£19.99` free delivery — **ORDERED**) against moisture and cable strain without cutting corners.

---

## Reference Links (End of Specification)

1. [Reference Link 1](https://docs.google.com/document/d/1y3ocZiaur_JchX3GeKW4ywf1ty4ezTUwMNJUlLm5lyQ/edit)  
2. [Reference Link 2](https://docs.google.com/document/d/1u6xFcK-j0AlrwVxzTeKTm_Lj4diZZkCNb1oczFBestI/edit?tab=t.0#heading=h.55lmu8zgoah0)  
3. [Reference Link 3](https://docs.google.com/document/d/1NYjMdpQMIYOqERj22wJYWLObMbUSDjlXnY2eE3WBM-I/edit?tab=t.0#heading=h.6sv5ep739ry3)