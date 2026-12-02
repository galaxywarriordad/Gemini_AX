# Piccolo-AX Marine Node (`ax.mode=marine`, `2:3:1`) — Adaptive GPU & Watchkeeping Design (v4.3)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz`), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11`, `P8` `135 MHz` \<-\> `P0` `1190 / 3505 MHz`), `Intel UHD Graphics 630` (KMS/DRM), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro`) via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `TOPGNSS GN-803G` (`£22.39` \+ `£1.86` shipping primary; `VK-172` `£3.04` \+ `£3.35` shipping testing-only), `Signal K`, `OpenCPN` / `AvNav`, `Pypilot`, and `RAM` (`4 GB` `tmpfs`) \-\> internal SSD (`Samsung 970 PRO` `AX_STM`) \-\> `AX_MTM` \-\> `AX_LTM` (`128 GB` USB).

---

## 1\. Best-of-Both-Worlds Chartplotting GPU Policy (`P0` Interactive vs. `P8` Automated Watchkeeping)

- **Active User Chartplotting (`P0` `1190 / 3505 MHz`):** When the operator actively pans, zooms, edits waypoints/routes, or manipulates dense chart/overlay layers on the **GTX 980 Ti** (`SM 5.2`), invoke `P0` (`set_gtx980ti_pstate_p0_compute()`) so UI responsiveness stays crisp and lag-free.  
- **Automated / Idle Chartplotting (`P8` `135 MHz` \+ `Intel UHD 630` KMS/DRM):** Once interactive chart manipulation stops (or during automated track/AIS/MSI watchkeeping), step the **GTX 980 Ti** back to `P8` (`135 MHz`, `set_gtx980ti_pstate_p8_idle()`) and let **Intel UHD 630** KMS/DRM drive routine chart/status rendering on **Core 1** (`0x02`) to conserve battery and solar energy.  
- **Instant Wake Preemption:** Any new user input or priority safety/distress/collision event immediately preempts idle/low-power states and restores interactive responsiveness without disturbing **Core 0** (`SCHED_FIFO 80`, `/run/lock/ax-dac.lock` via `ScopedDacLock`) on a separate USB controller.

---

## 2\. Marine Node Topology, Control & Storage Rules

- **`2:3:1` Core Allocation:** `Core 0` (`0x01`, `SCHED_FIFO 80`) handles bridge audio alarms/DAC via `/run/lock/ax-dac.lock`; `Core 1` (`0x02`) drives **Intel UHD 630** KMS/DRM (`OpenCPN` / `AvNav`) and `P0`/`P8` chartplotting handoff; `Cores 2–4` (`0x1C`) run `Signal K` (`127.0.0.1` \+ auth \+ runtime plugin lockdown), NMEA 0183 / NMEA 2000 / AIS / DSC / NAVTEX / EGC / GNSS processing, and `Pypilot`; `Core 5` (`0x20`) handles persistent-alias serial/CAN/GNSS/RF I/O and `AX_STM` WAL writes.  
- **Steering & Tide Guardrails:** `NO_AUTOPILOT_WRITE` is removed for `Mode 4`, with outbound NMEA/CAN/Pypilot flags starting off (`0`) until `SteeringState::Armed` (`StandbyAtBoot` default, no boot auto-engage, immediate hardware disengage, REM/unauthenticated MQTT actuation blocked) and unverified tides explicitly marked `UnverifiedMissingData`.  
- **USB Lifespan Hygiene:** Keep high-rate WAL/index churn in `4 GB` `tmpfs` (`Tier 0`) and on internal SSD (`Samsung 970 PRO` `AX_STM`, `Tier 1`), coalescing `AX_MTM` (`Tier 2A`) and committing immutable `AX_LTM` epochs (`Tier 2B`) on the `128 GB` USB drive.

---

## 3\. C++20 Adaptive Chartplotting State Machine (`include/capsule_marine_gpu_governor.hpp`)

```c
#pragma once

#include <cstdint>

extern void set_gtx980ti_pstate_p0_compute() noexcept;
extern void set_gtx980ti_pstate_p8_idle() noexcept;

namespace ax::capsule::marine::gpu {

enum class ChartGpuState : uint8_t {
    AutomatedP8 = 0, // Low-power P8 (135 MHz) + UHD 630 KMS/DRM automated/watch view
    InteractiveP0 = 1 // High-clock P0 (1190/3505 MHz) during active chartplotting
};

struct MarineChartGpuGovernor {
    ChartGpuState state = ChartGpuState::AutomatedP8;
    uint64_t last_interactive_sec = 0;
    uint64_t hold_window_sec = 10; // Keep P0 active briefly after last pan/zoom/input

    void apply_state(ChartGpuState next) noexcept {
        if (next == state) {
            return;
        }
        state = next;
        if (state == ChartGpuState::InteractiveP0) {
            set_gtx980ti_pstate_p0_compute();
        } else {
            set_gtx980ti_pstate_p8_idle();
        }
    }

    void on_user_chart_interaction(uint64_t now_sec) noexcept {
        last_interactive_sec = now_sec;
        apply_state(ChartGpuState::InteractiveP0);
    }

    void tick(uint64_t now_sec, bool urgent_alert_active) noexcept {
        if (urgent_alert_active) {
            last_interactive_sec = now_sec;
            apply_state(ChartGpuState::InteractiveP0);
            return;
        }
        if (state == ChartGpuState::InteractiveP0 &&
            now_sec >= last_interactive_sec &&
            (now_sec - last_interactive_sec) >= hold_window_sec) {
            apply_state(ChartGpuState::AutomatedP8);
        }
    }
};

} // namespace ax::capsule::marine::gpu
```

