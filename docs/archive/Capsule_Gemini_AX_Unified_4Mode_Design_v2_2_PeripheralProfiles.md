# **Capsule & `gemini-ax` — Unified 4-Mode Deterministic Architecture Specification**

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` EROFS, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`)  
**Base Silicon Baseline:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz`), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `P8` `135 MHz` idle / `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled), `Intel UHD Graphics 630` (KMS/DRM \+ `iHD` VA-API `dma_buf`), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro`) or other specified DAC via `/run/lock/ax-dac.lock` (`ScopedDacLock`), and `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`).

# **1\. Four Supported Hardware Profiles (`ax.hw_profile=...`)**

| Profile ID | Hardware Composition | Zigbee State | SDR (R828S) State | Runtime & USB Bus Rules |
| :---- | :---- | :---- | :---- | :---- |
| **1\. `BASIC`** | `i5-9600K` \+ `GTX 980 Ti` \+ `32 GB RAM` \+ `HiBy FC3` (or other specified DAC) \+ `Wi-Fi 6 (802.11ax)` or better | **Disabled (OFF)** | **Disabled (OFF) (Phase 0 nl80211/iw survey \+ .cu8/.wav I/Q replay available at £0)** | Cleanest baseline; zero Zigbee or `librtlsdr` dependencies; `Core 0` (`SCHED_FIFO 80`) dedicated to DAC (`ScopedDacLock`) or `1:1:4` ring/wake watchdog. |
| **2\. `BASIC_PLUS_ZIGBEE`** | `(BASIC)` \+ `Zigbee` USB coordinator & mesh nodes | **Enabled (OPT-IN)** | **Disabled (OFF)** | Zigbee mesh I/O pinned to housekeeping `Core 5` (`0x20` in `2:3:1`) or `Core 1` (`1:1:4`), isolated onto a separate xHCI controller from the DAC, and guarded by `CapsuleSafetyGuard` (`policy_validator.cpp`). |
| **3\. `BASIC_PLUS_SDR`** | `(BASIC)` \+ `RTL-SDR Blog V4L (R828S)` (`FLAC_AX_BUILD_SDR`) | **Disabled (OFF)** | **Enabled (OPT-IN)** | `R828S` I/Q capture pinned to `Core 5` (`0x20` in `2:3:1`) on a separate xHCI controller from the DAC; DSP on `Cores 2–4`; manual RF gain & urban FM overload awareness. |
| **4\. `BASIC_PLUS_ZIGBEE_SDR`** | `(BASIC)` \+ `Zigbee` coordinator \+ `RTL-SDR Blog V4L (R828S)` | **Enabled (OPT-IN)** | **Enabled (OPT-IN)** | Both Zigbee and `R828S` active on isolated housekeeping I/O (`Core 5` in `2:3:1` / `Core 1` in `1:1:4`) across separate xHCI ports/controllers from the DAC so neither interferes with `Core 0` DAC timing. |

# **2\. C++20 Hardware Profile Selector (`include/capsule_hw_profiles.hpp`)**

```
#pragma once
#include <cstdint>

enum class CapsuleHwProfile : uint8_t {
    Basic               = 1, // 9600K + GTX 980 Ti + 32GB RAM + HiBy FC3/DAC + 802.11ax+
    BasicPlusZigbee     = 2, // Basic + Zigbee coordinator/mesh
    BasicPlusSdr        = 3, // Basic + RTL-SDR Blog V4L (R828S)
    BasicPlusZigbeeSdr  = 4  // Basic + Zigbee + RTL-SDR Blog V4L (R828S)
};

struct HwProfileCapabilities {
    CapsuleHwProfile profile;
    bool has_wifi6_or_better;
    bool has_dac;
    bool zigbee_enabled;
    bool sdr_r828s_enabled;
    bool requires_separate_xhci_from_dac;
};

constexpr HwProfileCapabilities GetProfileCapabilities(CapsuleHwProfile p) noexcept {
    switch (p) {
        case CapsuleHwProfile::Basic:
            return {CapsuleHwProfile::Basic, true, true, false, false, false};
        case CapsuleHwProfile::BasicPlusZigbee:
            return {CapsuleHwProfile::BasicPlusZigbee, true, true, true, false, true};
        case CapsuleHwProfile::BasicPlusSdr:
            return {CapsuleHwProfile::BasicPlusSdr, true, true, false, true, true};
        case CapsuleHwProfile::BasicPlusZigbeeSdr:
            return {CapsuleHwProfile::BasicPlusZigbeeSdr, true, true, true, true, true};
    }
    return {CapsuleHwProfile::Basic, true, true, false, false, false};
}
```

# **3\. Preserved Core, Storage & Safety Invariants Across All 4 Profiles**

* **4-Mode Execution (`ax.mode=ai|coder|av|marine`):** `Mode 1` (`1:1:4`, global read across `Modes 1–4` into `ro,nosuid,nodev,noexec` `global_corpus` \+ synthesis write to `mode_1_ai` \+ `256`\-entry `Ebbinghaus` curiosity log) and `Modes 2–4` (`2:3:1`, domain-locked memory per mode).  
* **USB-Lifespan-First Storage:** `4 GB` DDR4-3600 `tmpfs` (`Tier 0`), internal SSD (`Samsung 970 PRO` NVMe) default for `AX_STM` (`Tier 1`) with USB fallback only when no SSD is detected, coalesced `AX_MTM` checkpoints (`Tier 2A`), and immutable append-only Merkle-DAG epochs (`65,536` synaptic cap) \+ `HKDF-SHA256` vault on `AX_LTM` (`Tier 2B`), with `S99`/`S98` \-\> `S10piccolo-sync` delta WAL flush \-\> `S03piccolo-memory` \-\> `umount -a -r` shutdown ordering.  
* **Sub-Millisecond Preemption & Guardrails:** `<= 1024`\-vector `2x` CUDA `SM 5.2` micro-batches (`normalize_l2_inplace()` \+ `cudaStreamQuery` on `g_wake_requested` `< 1 ms` \+ `P8` `135 MHz` \<-\> `P0` `1190 / 3505 MHz`), `CapsuleSafetyGuard` IoT allowlists/cooldowns/`30 s` `ESP32-C3` watchdog/no-REM-actuation, and `Mode 4` read-only NMEA/autopilot isolation (`NO_AUTOPILOT_WRITE`), `127.0.0.1` `Signal K` security, and staleness timeouts (`5.0 s` GPS, `2.0 s` nav/depth/wind, `600 s` AIS).

