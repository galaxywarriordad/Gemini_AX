# Piccolo-AX Marine Docked Sleep & Radxa Cubie A5E Wake-on-LAN Architecture (v1.3)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Watchkeeping Node:** **Radxa Cubie A5E** (`A5E 2GB-A527`, `Allwinner A527` / `T527` 8-core ARM SoC, `2GB` LPDDR4x, dual Gigabit Ethernet with PoE HAT support on one port, `M.2` M-Key `PCIe 2.1` `2230` NVMe slot, `USB 3.0` \+ `USB 2.0` Type-C, `HDMI 2.0`, `40-pin` GPIO, powered via regulated `12 V -> 5 V` marine DC-DC converter)  
**Main Marine AI Workstation:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz`), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11`, `P0` `1190 / 3505 MHz` active chartplotting/AI \<-\> `P8` `135 MHz` idle/watchkeeping), `Intel UHD Graphics 630` (KMS/DRM), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro`) or designated DAC via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`), and `4 GB` `tmpfs` (`Tier 0`) \-\> internal SSD (`Samsung 970 PRO` `AX_STM`, `Tier 1`) \-\> `AX_MTM` (`Tier 2A`) \-\> `AX_LTM` (`Tier 2B` on `128 GB` USB drive)  
**Architectural Boundary Notice:** `gemini-ax` (`ax.mode=ai`) is an opt-in bootloader mode inside `Piccolo-AX` (`BR2_PACKAGE_GEMINI_AX`, default `OFF` in standard console/audio builds so `< 512 MB` `Piccolo-AX` console/audio modes carry zero background AI/ML daemons; `ax_doctor` remains strictly a read-only, on-demand pre-flight/diagnostic tool).

---

## 1\. Docked Sleep & Radxa Cubie A5E Wake-on-LAN Workflow

When the vessel is **docked** (`VesselMotionState::Docked`), the main **Marine AI** workstation (`i5-9600K` \+ `GTX 980 Ti`) transitions into **sleep (`S3`)** to save battery/solar amp-hours (`Ah`), while the **Radxa Cubie A5E** stays awake on its `12 V -> 5 V` marine DC-DC rail as a low-power watchkeeping and wake controller over a wired Ethernet link.

1. **Docked Entry & Main AI Sleep (`S3`):** Once `VesselMotionState::Docked` is confirmed (and no active steering/passage task is in progress), checkpoints coalesce cleanly to `AX_MTM` (`Tier 2A`) and `episodic.wal` (`CRC32C`) flushes to `RAM`/`tmpfs` (`Tier 0`) and internal SSD (`Samsung 970 PRO` `AX_STM`, `Tier 1`) before the main workstation enters `S3` sleep—avoiding write churn on the `128 GB` USB flash drive and keeping the `250 W`\-class `GTX 980 Ti` out of active compute draw.  
2. **Watchkeeping & Wake Triggers on the Cubie A5E:** While docked, the **Radxa Cubie A5E** monitors vessel/telemetry/alert state and can send a **Wake-on-LAN (WoL) Magic Packet** over wired Ethernet (`wakeonlan` / `etherwake` targeting the main workstation's Ethernet MAC address) on explicit operator wake request or high-priority vessel/safety/alarm conditions.  
3. **Post-Wake Safety & Boot Invariants:** Upon waking, the main workstation boots/resumes with `Pypilot` in `StandbyAtBoot` (outbound NMEA/CAN/Pypilot flags remain `0` until explicitly armed; `NO_AUTOPILOT_WRITE` removed for `Mode 4`, immediate hardware disengage available, and REM/unauthenticated MQTT actuation blocked), keeps `Core 0` (`SCHED_FIFO 80`, `/run/lock/ax-dac.lock` via `ScopedDacLock`) isolated from bulk/noisy serial/CAN/SDR adapters, and checks `WGS84` datum, `DOP`, per-feed staleness, and `UnverifiedMissingData` tide status when tides aren't verified.

---

## 2\. Firmware, NIC & Watchkeeping Guardrails for Reliable WoL

- **UEFI/BIOS & NIC Readiness:** Enable Wake-on-LAN / PCI-E power wake in the main workstation's UEFI/BIOS, disable `ErP` / deep standby power cutoffs that drop `+5V` standby power to the wired NIC, enable Magic Packet wake on the Ethernet interface (`ethtool` `Wake-on: g` on Linux or Windows NIC power properties with **Fast Startup** disabled if waking from power-off), and keep both the Cubie A5E and main workstation on the same wired Layer-2 Ethernet segment.  
- **Battery / Solar Budget Discipline:** Account for standby power draw during long dock stays—if shore power is unavailable and dock stays stretch for days or weeks on solar/battery alone, compare quiescent `+5V` standby draw against solar recharge so a dormant high-wattage rig doesn't slowly drain the house bank.

---

## 3\. C++20 Docked Sleep & Cubie WoL State Machine (`include/capsule_docked_wol.hpp`)

```c
#pragma once

#include <array>
#include <cstdint>

extern bool send_cubie_wol_magic_packet(const std::array<uint8_t, 6>& target_mac) noexcept;

namespace ax::capsule::marine::wol {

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

struct alignas(8) DockedWakeController {
    VesselMotionState motion_state     = VesselMotionState::Docked;
    MainAiPowerState  main_ai_state    = MainAiPowerState::AwakeActive;
    uint8_t           wol_enabled      = 1;
    uint8_t           explicit_wake_req= 0;
    uint8_t           critical_alarm   = 0;
    uint8_t           steering_armed   = 0; // Must be 0 before entering DockedSleepS3
    uint8_t           reserved[2]{};
    std::array<uint8_t, 6> main_ai_mac{};

    bool can_enter_docked_sleep() const noexcept {
        return (motion_state == VesselMotionState::Docked) &&
               (steering_armed == 0) &&
               (main_ai_state == MainAiPowerState::AwakeActive);
    }

    void enter_docked_sleep() noexcept {
        if (can_enter_docked_sleep()) {
            main_ai_state = MainAiPowerState::DockedSleepS3;
            explicit_wake_req = 0;
        }
    }

    bool poll_wake_from_cubie() noexcept {
        if (main_ai_state != MainAiPowerState::DockedSleepS3 || !wol_enabled) {
            return false;
        }
        if (explicit_wake_req || critical_alarm) {
            main_ai_state = MainAiPowerState::WakingViaWoL;
            const bool sent = send_cubie_wol_magic_packet(main_ai_mac);
            explicit_wake_req = 0;
            critical_alarm = 0;
            return sent;
        }
        return false;
    }
};
static_assert(sizeof(DockedWakeController) == 24);

} // namespace ax::capsule::marine::wol
```

