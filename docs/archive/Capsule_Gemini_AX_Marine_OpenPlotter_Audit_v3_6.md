# Capsule & `gemini-ax` — Marine Core, OpenPlotter v4 Audit & Unified Architecture Specification (v3.6)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`) across the 9-repository `[AX]` ecosystem (`ax-sdk`, `Piccolo-AX`, `Piccolo-2go`, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz` performance governor, `intel_pstate=disable`, `processor.max_cstate=1`; also supporting `i5-8600K` and LGA1200 Comet/Rocket Lake non-SMT/active-iGPU rules), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `nvidia-drm.modeset=0`, `nvidia_uvm` loaded, `P8` `135 MHz` idle \<-\> `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled; `5.50 GiB` VRAM ceiling / `5.00 GiB` async prune trigger / `<= 128 MiB` BAR1 staging inside `256 MiB` WC BAR1), `Intel UHD Graphics 630` (KMS/DRM console \+ `iHD` VA-API `NV12` `dma_buf` capture & JPEG encode), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro` `2.0 Vrms` / `1.3 Vrms` revisions \+ `ES9281PRO`) or other specified DAC (`TRN Black Pearl`, `FiiO KA11`, `Moondrop Dawn Pro 2`, `JCALLY JM6 Pro`, `HiBy D1`) via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Akai MPK Mini MK3` (`MPKmini3`), `Neat Bumblebee` USB mic, `MacroSilicon MS2130S` USB 3.0 HDMI capture, `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`), optional `Zigbee` USB coordinator \+ `ESP32-C3` nodes, optional `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` upconverter, `4.5V/180 mA` Bias Tee, `FLAC_AX_BUILD_SDR=OFF` default), and USB GPS / NMEA 0183 & NMEA 2000 adapters  
**Architectural Boundary Notice:** `gemini-ax` (`ax.mode=ai`) is an opt-in bootloader mode inside `Piccolo-AX` (`BR2_PACKAGE_GEMINI_AX`, default `OFF` in standard console/audio builds so `< 512 MB` `Piccolo-AX` console/audio modes carry zero background AI/ML daemons; `ax_doctor` remains strictly a read-only, on-demand pre-flight/diagnostic tool).

---

## 1\. OpenPlotter v4 Documentation Audit: Errors, Hazards & Design Constraints

Reviewing the OpenPlotter v4 documentation set (`OpenPlotter-v4-docs.zip` and the extracted files in Drive root) highlights several gaps and security/safety pitfalls that must be accounted for when integrating OpenPlotter / Signal K / `Pypilot` / `MAIANA` concepts into **Capsule** and **`gemini-ax`**:

### 1.1 Incomplete / Stub Chapters & Outdated Hardware References

- **Placeholder / Stub Chapters:** Multiple chapters in the v4 docs are stubs or placeholders—including `notifications_app.md`, `telegram.md`, `lorawan.md`, `i2c_app.md`, `gpio_app.md`, `digital.md`, `pulses.md`, `seatalk.md`, `wiring.md`, `dashboards_app.md`, and `sdr-vhf_app.md`—leaving gaps if treated as complete standalone specifications.  
- **Discontinued CAN Hardware Reference:** `connecting.md` still lists the discontinued `OpenMarine CAN USB Stick` alongside active/supported paths (`Actisense NGT-1`, `slcand`, and `MCP2515` / `MCP251xfd`), so `Piccolo-AX` / `Mode 4` configurations should target active interfaces (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`) rather than relying on discontinued USB CAN sticks.

### 1.2 Dangerous Default / Remote Actuation Paths

- **Unencrypted Remote MQTT Commands (`mqtt.md`):** `mqtt.md` documents exposing remote commands on `mqtt/command/+` (including examples such as `gpio6` or `REBOOT` / `SHUTDOWN`) over `mqtt.openmarine.net` (`port 1883`, `SSL: No`) via `IoT MQTT Panel`. Exposing remote system or actuator commands over plaintext MQTT (`port 1883`, no TLS) or leaving default `pi` / `raspberry` / AP credentials active is incompatible with a hardened vessel or workbench appliance.  
- **GPIO Autopilot Engagement Pitfalls (`examples_actions.md` & `autopilot.md`):** Engaging or disengaging `Pypilot` via GPIO switches carries startup and state-ambiguity risks—specifically why the docs warn against enabling *Send initial state* (so a closed switch does not engage steering on power-up) and note that a two-state switch can become confusing across a reboot.  
- **Strict Alignment With `Mode 4` (`ax.mode=marine`):** Leaving remote MQTT commands or autopilot engagement active conflicts with `Mode 4`'s read-only/advisory marine posture (`NO_AUTOPILOT_WRITE`) and local-only `Signal K` security (`127.0.0.1` binding, authentication enabled, runtime plugin lockdown).

### 1.3 Hardware, Calibration & Serial Enumeration Constraints

- **IMU Calibration Prerequisites (`imu.md` & `calibration.md`):** Running `Pypilot` in *IMU Only* mode (for `ICM-20948`, `MPU-9250`, and `MPU-9255`) requires accelerometer bias calibration, level alignment, and 2D/3D compass calibration (with heading offset and physical clearance from magnets, current-carrying wires, and steel/iron) before heading, roll/pitch (`heel`/`trim`) data can be trusted as reliable.  
- **Volatile `/dev/tty*` Device Names & UART Trade-Offs (`serial_app.md` & `connectingGPS.md`):** Linux `/dev/ttyUSB*` and `/dev/ttyACM*` assignments can shift across reboots, making persistent aliases (by vendor/product/serial or port) essential; additionally, enabling `UART0` on Raspberry Pi 3/4 disables Bluetooth.  
- **MAIANA R\&D & Dual TX Switch Rules (`maiana_app.md` & `configuring.md`):** `MAIANA` is an R\&D kit shipped with transmission (`TX`) disabled by default and dual hardware \+ software `TX` switches where the physical hardware switch overrides the software switch.

---

## 2\. Marine & AI Core Opportunities for `Capsule` & `gemini-ax`

- **IMU Attitude & Calibration State in `MarineNavBucket`:** Feed heading, roll/pitch (`heel`/`trim`), and a calibration-valid flag from *IMU Only* telemetry (`ICM-20948`, `MPU-9250`, `MPU-9255`) into `MarineNavBucket` so `Mode 4` and `Mode 1` (`1:1:4` read-only digest) gain attitude awareness without enabling outbound steering (`NO_AUTOPILOT_WRITE`).  
- **Persistent Device Aliases & Self-Check Alignment in `ax_doctor`:** Mirror persistent serial/bus alias checks (avoiding assumptions that `/dev/ttyUSB*` or `/dev/ttyACM*` numbers are static across reboots) and startup self-checks inside your read-only `ax_doctor` pre-flight tool.  
- **`IoB` / MQTT Disabled by Default in Offline Marine Mode:** Keep `IoB` and external MQTT brokers off by default on `Mode 4` unless explicitly configured for isolated/authenticated telemetry, while keeping high-rate WAL/index work on `RAM` (`4 GB` `tmpfs`) and internal SSD (`Samsung 970 PRO` NVMe `AX_STM`), coalescing `AX_MTM` checkpoints, committing immutable `AX_LTM` epochs (`65,536` synaptic cap, 50-vector golden gate) to the `128 GB` USB drive, and running `<= 1024`\-vector `2x` CUDA `SM 5.2` micro-batches with `< 1 ms` wake preemption (`g_wake_requested`) and `P8` (`135 MHz`) \<-\> `P0` (`1190 / 3505 MHz`) gating.

---

## 3\. Updated Schema Additions for IMU Attitude & Calibration (`include/capsule_telemetry_schema.hpp`)

```c
#pragma once

#include <cstdint>

namespace ax::capsule::telemetry::marine_ext {

enum class ImuCalibrationFlags : uint8_t {
    None             = 0x00u,
    AccelBiasValid   = 0x01u,
    LevelAlignValid  = 0x02u,
    Compass2dValid   = 0x04u,
    Compass3dValid   = 0x08u,
    HeadingOffsetSet = 0x10u
};

struct alignas(8) MarineAttitudeSample {
    uint64_t timestamp_sec       = 0;
    float    heading_deg         = 0.0f; // Magnetic or true heading (deg)
    float    heel_roll_deg       = 0.0f; // Roll / heel angle (deg)
    float    trim_pitch_deg      = 0.0f; // Pitch / trim angle (deg)
    uint16_t age_ms              = 0;
    uint8_t  calibration_flags   = 0;    // ImuCalibrationFlags bitmask
    uint8_t  autopilot_write_blk = 1;    // Always 1 under NO_AUTOPILOT_WRITE
};
static_assert(sizeof(MarineAttitudeSample) == 24);

inline bool is_imu_attitude_reliable(const MarineAttitudeSample& s, uint16_t max_age_ms = 2000u) noexcept {
    constexpr uint8_t kMinRequired = static_cast<uint8_t>(ImuCalibrationFlags::AccelBiasValid) |
                                     static_cast<uint8_t>(ImuCalibrationFlags::LevelAlignValid) |
                                     static_cast<uint8_t>(ImuCalibrationFlags::Compass2dValid);
    return (s.age_ms <= max_age_ms) && ((s.calibration_flags & kMinRequired) == kMinRequired);
}

} // namespace ax::capsule::telemetry::marine_ext
```

