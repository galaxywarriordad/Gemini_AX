# Capsule & `gemini-ax` — Marine Core (`Mode 4` / `ax.mode=marine`) Detailed Design Specification (v4.2)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`) across the 9-repository `[AX]` ecosystem (`ax-sdk`, `Piccolo-AX`, `Piccolo-2go`, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz` performance governor, `intel_pstate=disable`, `processor.max_cstate=1`; also supporting `i5-8600K` and LGA1200 Comet/Rocket Lake non-SMT/active-iGPU rules), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `nvidia-drm.modeset=0`, `nvidia_uvm` loaded, `P8` `135 MHz` idle \<-\> `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled; `5.50 GiB` VRAM ceiling / `5.00 GiB` async prune trigger / `<= 128 MiB` BAR1 staging inside `256 MiB` WC BAR1), `Intel UHD Graphics 630` (KMS/DRM console \+ `iHD` VA-API `NV12` `dma_buf` capture & JPEG encode), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro` `2.0 Vrms` / `1.3 Vrms` \+ `ES9281PRO`) or other specified DAC (`TRN Black Pearl`, `FiiO KA11`, `Moondrop Dawn Pro 2`, `JCALLY JM6 Pro`, `HiBy D1`) via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Akai MPK Mini MK3` (`MPKmini3`), `Neat Bumblebee` USB mic, `MacroSilicon MS2130S` USB 3.0 HDMI capture, `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`), optional `Zigbee` USB coordinator \+ `ESP32-C3` nodes, optional `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` upconverter, `4.5V/180 mA` Bias Tee, `FLAC_AX_BUILD_SDR=OFF` default), and GNSS/NMEA/CAN/AIS/RF sources (`TOPGNSS GN-803G` primary recommended GNSS puck `£22.39` \+ `£1.86` shipping; `VK-172` `£3.04` \+ `£3.35` shipping for testing-only; `Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`, `MacArthur HAT`, `MAIANA`)  
**Architectural Boundary Notice:** `gemini-ax` (`ax.mode=ai`) is an opt-in bootloader mode inside `Piccolo-AX` (`BR2_PACKAGE_GEMINI_AX`, default `OFF` in standard console/audio builds so `< 512 MB` `Piccolo-AX` console/audio modes carry zero background AI/ML daemons; `ax_doctor` remains strictly a read-only, on-demand pre-flight/diagnostic tool).

---

## 1\. Purpose, Scope & Design Changes in `v4.2` (`Mode 4` / `ax.mode=marine`)

`v4.2` serves as the canonical design reference for **Marine Mode (`ax.mode=marine`, `Mode 4`, `2:3:1`)** on **Piccolo-AX** (`Linux 6.12-rt`) and **ax-sdk** (`v1_36_2`). It removes `NO_AUTOPILOT_WRITE` for `Mode 4` while enforcing safe default-off outbound flags until `SteeringState::Armed`, explicit per-stream staleness tracking across GNSS, AIS, IMU, and MSI feeds, and read-only `ax_doctor` / `udev` alias validation.

### 1.1 Applied Quality Improvements in `v4.2`

- **Default-Off Outbound Control Flags Until Armed:** `Mode4ControlPolicy` now initializes `allow_nmea0183_out = 0`, `allow_nmea2000_tx_pgn = 0`, and `allow_pypilot_steering = 0` until `SteeringState::Armed` is explicitly entered and all freshness, `WGS84` datum, and IMU calibration prerequisites pass—keeping `NO_AUTOPILOT_WRITE` removed for `Mode 4` without enabling unguarded bus or steering writes at boot or during `StandbyAtBoot`.  
- **Explicit Per-Feed Staleness & Source Alias Tracking:** `Mode4TelemetrySummary` now tracks separate age/validity fields for GNSS (`<= 5000 ms`), navigation/IMU (`<= 2000 ms`), AIS (`<= 600000 ms` / `600 s`), and MSI/NAVTEX/DSC bulletins alongside `data_source_alias`, preventing a single timestamp or fresh GPS fix from masking stale AIS, IMU, or MSI feeds.  
- **Canonical Spec Consolidation & `ax_doctor` / `udev` Alias Preflight:** Establishes `v4.2` as the single top-level reference for `Mode 4` (retiring older `v3.x–v4.1` marine drafts to archive) and pairs startup with a read-only `ax_doctor` check confirming persistent serial/CAN aliases (`TOPGNSS GN-803G` or `VK-172` testing-only, NMEA 0183/RS422, CAN `Actisense NGT-1` / `slcand` / `MCP2515` / `MCP251xfd`, and `Pypilot`), separate USB controller isolation from `Core 0` (`/run/lock/ax-dac.lock`), and `AX_STM` placement on the internal SSD (`Samsung 970 PRO` NVMe).

---

## 2\. `2:3:1` Core Partitioning, Full NMEA/CAN/AIS/GPS/Pypilot & Storage Hygiene

- **Core 0 (`0x01`, `SCHED_FIFO` Priority `80`):** Exclusive real-time bridge audio alarms/tones and DAC output (`HiBy FC3` / `ES9281AC Pro` or designated DAC) via `/run/lock/ax-dac.lock` (`ScopedDacLock`) on a dedicated USB host controller isolated from GNSS, serial/RS422, CAN, `Zigbee`, and `R828S` SDR devices.  
- **Core 1 (`0x02`):** **Intel UHD 630** KMS/DRM display rendering `OpenCPN` / `AvNav` chartplotter layers, `WGS84` datum status, `HDOP`/`PDOP` and cabin/wheelhouse obstruction indicators, explicit `UnverifiedMissingData` tide banners when tides are unverified, `StandbyAtBoot` vs. `Armed` steering indicators, and priority MSI alerts (`Mayday` \> `Pan-Pan` \> `Sécurité` \> `NAVAREA/WZ` \> `Forecast/VTS`).  
- **Cores 2–4 (`0x1C`):** `Signal K` (`127.0.0.1` local bind \+ auth \+ runtime plugin lockdown; `IoB`/remote MQTT disabled by default in offline marine mode), NMEA 0183 / NMEA 2000 / AIS / DSC / NAVTEX / EGC parsing & deduplication, waypoint/bearing/distance/TTW/ETA calculation, and `Pypilot` (`Compass`, `GPS`, `NAV`, `Wind`, `True Wind`, tack) with IMU calibration (`accel` bias, level alignment, 2D/3D compass heading offset, clearance from magnets/current/steel) and immediate hardware disengage support.  
- **Core 5 (`0x20`):** Persistent-alias serial/NMEA 0183, NMEA 2000 / CAN (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`—avoiding the discontinued OpenMarine CAN USB Stick), GNSS (`TOPGNSS GN-803G` `£22.39` \+ `£1.86` shipping primary; `VK-172` `£3.04` \+ `£3.35` shipping testing-only), optional `R828S` (`BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR`, `FLAC_AX_BUILD_SDR=OFF` default), and bucketed `episodic.wal` (`CRC32C`) writes to `4 GB` `tmpfs` (`Tier 0`) and internal SSD (`Samsung 970 PRO` `AX_STM`, `Tier 1`), coalescing `AX_MTM` (`Tier 2A`) and committing immutable `AX_LTM` epochs (`Tier 2B`) on the `128 GB` USB drive.

---

## 3\. Low-Power Marine Mode (`Mode 4` Eco / Watchkeeping Profile) Opportunities

Because **Mode 4** is designed to run as a rugged backup/advisory or extended-watchkeeping station on a vessel where battery/shore power budgets can tighten, introducing an opt-in **Low-Power Marine Watchkeeping Mode** (`ax.marine.low_power=1`) inside `Mode 4` can trim power draw without sacrificing safety or corrupting storage:

1. **Display Backlight & Chartplotter Frame-Rate Throttling on `Core 1` (`0x02`):**  
   - Dim or blank the chartplotter/KMS display after an idle/helm timeout (waking immediately on input or a `Mayday`/`Pan-Pan`/`Sécurité`/CPA/anchor/bilge/depth/low-voltage alarm), reduce chart refresh/panning rate when underway on a steady leg, and rely on `OpenPlotter` / `Piccolo-AX` headless audio cues (`Core 0`) or remote/secondary views when bridge screens aren't actively watched.  
2. **Adaptive GNSS Fix Rate & Selective Sensor Polling on `Core 5` (`0x20`):**  
   - Lower GNSS update rate from high-rate bursts (`10 Hz`) to `1 Hz` during steady cruise or anchor watch (while keeping `<= 5000 ms` fix-age tracking and `WGS84`/`DOP` checks active), suspend non-essential high-rate logging when anchored or docked (`VesselMotionState::Docked` / `Anchored`), and keep optional `R828S` SDR (`BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR`) and `IoB`/network radios powered down or duty-cycled when not needed.  
3. **Coalesced SSD/MTM Checkpoints & `Core 0` DAC Power-Down Between Alarms:**  
   - Widen `AX_STM` \-\> `AX_MTM` checkpoint intervals during quiet watchkeeping (while keeping `episodic.wal` `CRC32C` frames in `RAM`/SSD `AX_STM` and flushing cleanly on shutdown), release or idle `/run/lock/ax-dac.lock` (`ScopedDacLock`) when no bridge alarm or audio stream is active so USB DACs/amplifiers aren't held awake continuously, and keep `Pypilot` in `StandbyAtBoot` / power-save state whenever steering isn't actively required.

---

## 4\. Updated C++20 Reference Definitions (`include/capsule_mode4_marine.hpp`)

```c
#pragma once

#include <array>
#include <cstdint>

namespace ax::capsule::marine {

enum class SteeringState : uint8_t {
    StandbyAtBoot = 0, // Safe default on startup
    Disarmed      = 1,
    Armed         = 2
};

enum class TideVerificationStatus : uint8_t {
    UnverifiedMissingData = 0,
    StaleData             = 1,
    Verified              = 2
};

struct alignas(8) Mode4ControlPolicy {
    uint8_t allow_nmea0183_out         = 0; // Enabled only when Armed (NO_AUTOPILOT_WRITE removed for Mode 4)
    uint8_t allow_nmea2000_tx_pgn      = 0; // Enabled only when Armed + bus rules satisfied
    uint8_t allow_pypilot_steering     = 0; // Enabled only when Armed; starts in StandbyAtBoot
    uint8_t steering_state             = static_cast<uint8_t>(SteeringState::StandbyAtBoot);
    uint8_t send_initial_state_on_boot = 0; // Must remain 0 to prevent boot auto-engage
    uint8_t allow_rem_actuation        = 0; // Must remain 0; REM is strictly advisory
    uint8_t allow_unauth_mqtt_cmd      = 0; // Must remain 0; Signal K local/authed
    uint8_t low_power_watch_mode       = 0; // Opt-in Mode 4 low-power watchkeeping mode
};
static_assert(sizeof(Mode4ControlPolicy) == 8);

struct alignas(8) Mode4TelemetrySummary {
    uint64_t timestamp_sec          = 0;
    uint32_t gps_fix_age_ms         = 0;
    uint32_t nav_sensor_age_ms      = 0;
    uint32_t imu_age_ms             = 0;
    uint32_t ais_target_age_ms      = 0;
    uint32_t msi_age_sec            = 0;
    float    hdop                   = 99.9f;
    float    pdop                   = 99.9f;
    float    bearing_to_wpt_deg     = 0.0f;
    float    distance_to_wpt_nm     = 0.0f;
    uint32_t time_to_wpt_sec        = 0;
    uint64_t eta_epoch_sec          = 0;
    uint8_t  wgs84_datum_ok         = 1;
    uint8_t  imu_calibrated_ok      = 0;
    uint8_t  ais_fresh_ok           = 0;
    uint8_t  msi_fresh_ok           = 0;
    uint8_t  msi_highest_priority   = 0;
    uint8_t  tide_status            = static_cast<uint8_t>(TideVerificationStatus::UnverifiedMissingData);
    uint8_t  reserved[2]{};
    std::array<char, 32> primary_gnss_model{"TOPGNSS_GN-803G"};
    std::array<char, 32> data_source_alias{"ttyOP_gnss_primary"};
};
static_assert(sizeof(Mode4TelemetrySummary) == 128);

inline bool can_execute_active_steering(const Mode4ControlPolicy& p,
                                        const Mode4TelemetrySummary& t,
                                        uint64_t now_sec,
                                        bool hardware_disengage_asserted) noexcept
{
    if (hardware_disengage_asserted) {
        return false;
    }
    if (!p.allow_pypilot_steering ||
        (!p.allow_nmea0183_out && !p.allow_nmea2000_tx_pgn) ||
        p.steering_state != static_cast<uint8_t>(SteeringState::Armed)) {
        return false;
    }
    if (t.timestamp_sec == 0 || t.timestamp_sec > (now_sec + 2ULL)) {
        return false;
    }
    return (t.wgs84_datum_ok != 0) &&
           (t.imu_calibrated_ok != 0) &&
           (t.gps_fix_age_ms <= 5000u) &&
           (t.nav_sensor_age_ms <= 2000u) &&
           (t.imu_age_ms <= 2000u);
}

} // namespace ax::capsule::marine
```

