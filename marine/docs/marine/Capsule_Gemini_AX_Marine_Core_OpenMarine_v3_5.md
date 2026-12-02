# Capsule & `gemini-ax` — Marine Core & OpenMarine Expansion Specification (v3.5)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`) across the 9-repository `[AX]` ecosystem (`ax-sdk`, `Piccolo-AX`, `Piccolo-2go`, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz` performance governor, `intel_pstate=disable`, `processor.max_cstate=1`), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `P8` `135 MHz` idle \<-\> `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled), `Intel UHD Graphics 630` (KMS/DRM console \+ `iHD` VA-API `NV12` `dma_buf` capture & JPEG encode), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro` `2.0 Vrms` / `1.3 Vrms` \+ `ES9281PRO`) or other specified DAC via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Akai MPK Mini MK3` (`MPKmini3`), `Neat Bumblebee` USB mic, `MacroSilicon MS2130S` USB 3.0 HDMI capture, `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`), optional `Zigbee` USB coordinator \+ `ESP32-C3` nodes, optional `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` upconverter, `4.5V/180 mA` Bias Tee, `FLAC_AX_BUILD_SDR=OFF` default), and USB GPS / NMEA 0183 & NMEA 2000 adapters

---

## 1\. Aligning Marine (`Mode 4` / BBN Marine OS) With the OpenMarine Stack

**OpenMarine** (`openmarine.net`) centers on open-source software and hardware for small- and medium-vessel navigation aids—most notably **OpenPlotter** (and modular OpenPlotter À la Carte / Signal K / chartplotter tooling) paired with open hardware gateways like the **MacArthur HAT** for marine NMEA/serial/sensor interfacing. In **Capsule** and **`gemini-ax`**, **Mode 4 (`ax.mode=marine`, `2:3:1`)** and **BBN Marine OS** sit alongside **Signal K**, **OpenCPN** / **AVNav**, and **OpenPlotter / MacArthur HAT**\-style open-marine telemetry & gateway workflows—while keeping every component strictly deterministic, offline-resilient, and safety-locked.

---

## 2\. Expanded Inputs, Outputs & Applications for the Marine Core (`Mode 4` / BBN Marine / OpenMarine)

### 2.1 High-Value Additional Inputs for Marine (`Mode 4` \-\> `Mode 1` Read-Only Digests)

- **OpenPlotter / Signal K Vessel & Gateway Telemetry (`MarineNavBucket`, `MarineHydroWeatherBucket`, `MarineTrafficPowerBucket`):**  
  - Position, `SOG`, `COG`, true/magnetic heading, rate of turn (`ROT`), vessel roll/pitch attitude, and GPS fix age (`<= 5000 ms` threshold).  
  - Depth below transducer/keel, water temperature, salinity/conductivity trends, apparent/true wind speed & angle, barometric pressure & `3-hour` pressure tendency (`baro_delta_3h_hpa`), air temperature, and relative humidity (`<= 2000 ms` nav/depth/wind freshness window).  
  - Nearest AIS target range, minimum `TCPA`, active AIS target count (`<= 600000 ms` freshness), anchor/geofence/hazard proximity, active chart scale (`chart_scale_k`), and house/starter battery voltage, current, `SoC`, power source flags (alternator/solar/shore), and bilge/tank level buckets.  
- **MacArthur HAT / Serial / CAN Gateway & Optional SDR/RF Context:**  
  - Read-only status and bus health from NMEA 0183 serial, NMEA 2000 / CAN bus (`listen-only` / `O_RDONLY`), and `MacArthur HAT`\-style gateway sensors (1-Wire/I2C/serial environmental/power/switch telemetry), plus optional `R828S` (`BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR` behind `FLAC_AX_BUILD_SDR=OFF`) RF/AIS/weather side-channel summaries when isolated on a separate xHCI controller from the DAC.

### 2.2 High-Value Additional Outputs for Marine (`Mode 4`)

- **High-Contrast Bridge Status & Staleness Banners (`Core 1` KMS/DRM):**  
  - Explicit `STALE / NO FIX` visual indicators whenever GPS age exceeds `5.0 s`, speed/depth/wind exceeds `2.0 s`, or AIS exceeds `600 s`, paired with clear **Backup Navigation Aid Only** labeling.  
- **Audible Bridge Alarms & Tone Alerts (`Core 0` `SCHED_FIFO 80` via `/run/lock/ax-dac.lock`):**  
  - Low-jitter alarm tones and alert cues for shallow water, anchor drag/geofence drift, barometric drop, battery/bilge thresholds, or stale sensor dropouts—arbitrated cleanly via `ScopedDacLock`.  
- **Read-Only Marine Digests & Offline Logbook Checkpoints:**  
  - Rate-limited buckets written to `mode_4_marine` `episodic.wal` on the internal SSD (`Samsung 970 PRO` NVMe `AX_STM`), coalesced to `AX_MTM` and committed as immutable `AX_LTM` epochs on the `128 GB` USB drive—with **zero outbound NMEA/autopilot control sentences (`NO_AUTOPILOT_WRITE`)**.

### 2.3 Helpful Apps & Open-Marine Tools for the Marine Core

- **Chartplotters & Navigation Suites:** `OpenCPN` and `AVNav` running over KMS/DRM with offline ENC/raster charts on NVMe/USB.  
- **Marine Telemetry & Gateway Layer:** `Signal K` server (bound to `127.0.0.1` or an isolated vessel link with token authentication and runtime plugin lockdown) and `OpenPlotter` / `MacArthur HAT` gateway adapters for structured NMEA/sensor multiplexing without cloud dependency.  
- **Offline Drill & Replay Companion (`Mode 1` REM / `Mode 4` Bench Testing):** Recorded or synthetic NMEA/Signal K tracks so you can rehearse sensor loss, AIS congestion, or weather shifts offline before heading out.

---

## 3\. Non-Negotiable Marine Safety & Hardware Invariants

- **Strict Read-Only Bus & Autopilot Block (`NO_AUTOPILOT_WRITE`):** Outbound NMEA 0183 (`APB`, `RMB`, `XTE`, etc.) and NMEA 2000 / CAN control frames (such as heading/track control PGNs) are blocked (`is_nmea_outbound_allowed() == false`), keeping marine hardware strictly listen-only/telemetry-safe.  
- **Staleness & Clock-Skew Guardrails:** Enforces `5.0 s` max GPS fix age, `2.0 s` max navigation/depth/wind age, `600 s` max AIS age, and `kMaxClockSkewSec` / `kMaxClockSkewMs` checks so frozen or future-skewed readings never masquerade as live fixes.  
- **Backup-Aid & USB-Wear Discipline:** Explicitly operates as a secondary/backup navigation and telemetry aid (never replacing primary certified marine gear or visual/auditory lookout), while keeping high-rate WAL/chart churn on `RAM`/SSD and minimizing `128 GB` USB flash writes.