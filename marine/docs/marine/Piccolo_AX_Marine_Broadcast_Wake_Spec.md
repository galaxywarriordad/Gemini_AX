# **Piccolo-AX Marine Mode (Mode 4 / ax.mode=marine) — Schedule-Aligned Broadcast Wake & RTC Fallback Specification (v5.39)**

**Programme:** The Silicon Preservation Society (\[AX\]) — galaxywarriordad  
**Subsystem:** Event-Driven & Schedule-Aligned Watchkeeping Wake Orchestration (Z370 \+ Radxa Cubie A5E Piccolo-2go Marine)  
**Target Appliance & SDK:** Piccolo-AX (\< 512 MB toram EROFS lz4hc,9, Linux 6.12-rt PREEMPT\_RT, NO\_HZ\_FULL, rcu\_nocbs, cgroup v2) \+ Piccolo-2go Marine (\< 140 MB headless aarch64 SquashFS zstd \+ 1024 MB LZ4 ZRAM) \+ ax-sdk (v1\_36\_2 / libax\_core / ax::core)

# **1\. Architectural Contract: Received-Signal OR Expected-Broadcast Wakes**

When the main ASRock Z370 / i5-9600K workstation suspends into hardware S3 sleep (\~2.5W) at berth (`DockedSleepS3`) or under Hebridean Wind Vane passage (`UnderwayWindvaneS3`), it never wakes on arbitrary fixed polling intervals. Instead, wake transitions into P8 low-power watchkeeping (\~60W–68W) occur strictly under two deterministic conditions:

1. **Unscheduled Signal Reception (Immediate WoL via Radxa Cubie A5E):** The always-on Radxa Cubie A5E (\~9W–11.5W total vessel draw) monitors VHF Ch 70 DSC (156.525 MHz) & Ch 16 via the optocoupled Standard Horizon GX1400GPS/E (`$CDDSC`/`$CDDSE`), AIS, 518/490 kHz NAVTEX via the single RTL-SDR Blog V4L, and debounced hull/bilge/IoT sensors continuously. Upon receiving any distress, urgency, gale warning (Sécurité), or proximity alert, it fires a 102-byte wired WoL magic packet over `eth0` immediately.  
2. **Expected Scheduled Broadcast Window (`next_broadcast_epoch - 90 s`):** Before entering S3 sleep, the Z370 computes the exact next expected maritime forecast or weatherfax transmission for the active passage profile (`CoastalUk` vs. `Offshore`, auto-switching at 25 nm from the UK coastline), synchronises that target epoch with the Cubie A5E over `eth0`, and programs `/sys/class/rtc/rtc0/wakealarm` as an independent hardware fallback.

# **2\. Maritime Broadcast Timetable & Passage Profiles**

*(Note: BBC Radio 4 198 kHz Long Wave ended in June 2026; BBC schedules below target FM / DAB / Radio 3 alongside HM Coastguard VHF, NAVTEX, and HF Weatherfax).*

| Service / Broadcast | Frequency / Channel | Scheduled Transmission Times | Coastal UK Profile | Offshore Profile |
| :---- | :---- | :---- | :---- | :---- |
| **BBC Radio 4 Shipping Forecast** | FM (92–95 MHz) / DAB | 00:48, 05:20, 12:01, 17:54 (UK Local / UTC) | Enabled | Enabled (within VHF/FM range) |
| **BBC Inshore Waters Forecast** | Radio 4 FM (00:48) / Radio 3 FM (05:35) | 00:48 (R4) and 05:35 (R3) | Enabled | Disabled (\> 12 nm) |
| **HM Coastguard VHF MSI & Gale Warnings** | VHF Ch 62, 63, 64, 10 (Ch 16 announcement) | 4-hourly per local MRCC timetable (configurable UTC minute offsets) | Enabled | Disabled (\> 30 nm) |
| **NAVTEX (International & National)** | 518 kHz (English) & 490 kHz (UK inshore) | 4-hourly 10-minute station UTC slots (e.g., Niton, Portpatrick, Cullercoats) | Enabled | Enabled (\~270 nm range) |
| **HF Weatherfax & RTTY** | Northwood UK (GYA) / DWD Offenbach (DDH/DDK) | Published daily UTC synoptic chart & surface-analysis schedules | Optional | Enabled |

# **3\. Three-Stage Pre-S3 Sleep & Wake Execution Sequence**

## **Step 1: Compute Next Broadcast Epoch (`compute_next_scheduled_broadcast_wake()`)**

* Query the active `PassageProfile` (`CoastalUk` or `Offshore`, automatically selecting `Offshore` when TOPGNSS GN-803G distance from the UK coast exceeds 25 nm) and enabled station/MRCC timetables (`MarineBroadcastSchedule`).  
* Evaluate all upcoming daily UTC/local broadcast slots for the current day and next day (+86400 s), filtering out any slot starting within the minimum 90 s boot-and-lock margin (`slot_epoch <= now_sec + 90`).  
* Select the minimum valid `next_broadcast_epoch` and record the matching `BroadcastServiceKind` and channel/frequency metadata so Cores 2–4 (0x1C) know which receiver profile to tune immediately on wake.

## **Step 2: Program `/sys/class/rtc/rtc0/wakealarm` on the Z370**

* Flush pending `episodic.wal` (CRC32C) buffers to `AX_STM` (Samsung 970 PRO) via `sync` before suspend.  
* Clear any stale RTC alarm (`echo 0 > /sys/class/rtc/rtc0/wakealarm`).  
* Write `wake_target_epoch = next_broadcast_epoch - 90` to `/sys/class/rtc/rtc0/wakealarm` so the Z370 wakes from S3 into P8 watchkeeping 90 seconds before transmission start (allowing PCIe/USB enumerations, RTL-SDR V4L / FM tuner lock, and Core 0 audio routing to settle).  
* Upon resume from S3 (whether triggered by Cubie WoL or RTC fallback), clear `/sys/class/rtc/rtc0/wakealarm` (`0`), assert `MarineModeConfig::scheduled_wake_due = 1` when `now_sec >= wake_target_epoch`, emit `AX_READY` on `eth0` once Signal K is listening, and hand off immediately to Cores 2–4 (0x1C) and Core 0 (0x01).

## **Step 3: Synchronise Target Epoch With Radxa Cubie A5E Over `eth0`**

* Prior to entering S3, send a signed/checksummed 40-byte `AxScheduledWakeSyncFrame` over the dedicated shielded `eth0` link (`10.42.0.1 <-> 10.42.0.2`) to the Radxa Cubie A5E (Piccolo-2go Marine).  
* Both nodes now share the exact same `next_broadcast_epoch` and `wake_target_epoch`:  
  * **Normal Path:** At `next_broadcast_epoch - 90`, the Cubie A5E asserts `scheduled_wake_due = 1` inside `should_cubie_wake_main_ai()` and dispatches its 102-byte wired WoL magic packet over `eth0`.  
  * **Resilience Fallback:** If the Cubie A5E is mid-reboot or the `eth0` link is momentarily interrupted, the Z370's hardware RTC alarm fires at the exact same `next_broadcast_epoch - 90` timestamp so no scheduled Shipping Forecast, NAVTEX slot, or HF Weatherfax chart is ever missed.

# **4\. C++20 Reference Implementation (`include/capsule_marine_broadcast_wake.hpp`)**

```
#pragma once

#include <algorithm>
#include <array>
#include <cstdint>
#include <cstdio>
#include <ctime>
#include <fstream>
#include <limits>
#include <span>
#include <string>

namespace ax::capsule::marine::wake_sched {

enum class PassageProfile : uint8_t {
    CoastalUk = 0, // <= 12-30 nm: Shipping Forecast, Inshore Waters, MRCC VHF MSI, NAVTEX
    Offshore  = 1  // > 30 nm: Shipping Forecast (in range), NAVTEX (518/490 kHz), HF Weatherfax/RTTY
};

enum class BroadcastServiceKind : uint8_t {
    None                 = 0,
    BbcShippingForecast  = 1, // FM / DAB (00:48, 05:20, 12:01, 17:54)
    BbcInshoreWaters     = 2, // R4 FM 00:48, R3 FM 05:35
    HmCoastguardVhfMsi   = 3, // Local MRCC 4-hourly VHF working channels (Ch 62, 63, 64, 10)
    Navtex518Or490Khz    = 4, // 4-hourly 10-min UTC station slots (518 kHz / 490 kHz)
    HfWeatherfaxOrRtty   = 5  // Northwood (GYA) / DWD Offenbach (DDH/DDK) UTC chart schedule
};

struct BroadcastSlot {
    BroadcastServiceKind service      = BroadcastServiceKind::None;
    uint8_t              hour_utc     = 0;   // 0..23 UTC
    uint8_t              minute_utc   = 0;   // 0..59 UTC
    uint8_t              coastal_on   = 1;   // Active in CoastalUk profile
    uint8_t              offshore_on  = 1;   // Active in Offshore profile
    uint32_t             freq_khz     = 0;   // e.g., 518, 490, 93500 (FM), 156100 (VHF Ch 62)
    uint16_t             duration_sec = 600; // Expected broadcast window length
};

struct ScheduledWakePlan {
    uint64_t             broadcast_epoch_sec = 0; // Exact start of next expected broadcast
    uint64_t             wake_epoch_sec      = 0; // broadcast_epoch_sec - lead_sec (default 90 s)
    BroadcastServiceKind service             = BroadcastServiceKind::None;
    uint32_t             freq_khz            = 0;
    uint16_t             duration_sec        = 0;
    bool                 valid               = false;
};

// 40-byte wire frame sent over eth0 to Radxa Cubie A5E before Z370 enters S3 sleep
struct alignas(8) AxScheduledWakeSyncFrame {
    uint32_t magic               = 0x4158574Bu; // "AXWK"
    uint16_t version             = 1;
    uint8_t  passage_profile     = 0;
    uint8_t  service_kind        = 0;
    uint64_t broadcast_epoch_sec = 0;
    uint64_t wake_epoch_sec      = 0;
    uint32_t freq_khz            = 0;
    uint16_t duration_sec        = 0;
    uint16_t pad                 = 0;
    uint32_t crc32c              = 0;
};
static_assert(sizeof(AxScheduledWakeSyncFrame) == 40);

// Default UK UTC timetable (BBC Shipping/Inshore + example Niton NAVTEX 518 kHz + Northwood WFAX)
inline constexpr std::array<BroadcastSlot, 12> kDefaultUkBroadcastSlots{{
    // BBC Radio 4 Shipping Forecast (UTC baseline; adjust for BST if desired via tz offset)
    {BroadcastServiceKind::BbcShippingForecast,  0, 48, 1, 1,  93500, 720},
    {BroadcastServiceKind::BbcShippingForecast,  5, 20, 1, 1,  93500, 720},
    {BroadcastServiceKind::BbcShippingForecast, 12,  1, 1, 1,  93500, 420},
    {BroadcastServiceKind::BbcShippingForecast, 17, 54, 1, 1,  93500, 420},
    // BBC Inshore Waters Forecast (R4 00:48, R3 05:35)
    {BroadcastServiceKind::BbcInshoreWaters,     0, 48, 1, 0,  93500, 480},
    {BroadcastServiceKind::BbcInshoreWaters,     5, 35, 1, 0,  91300, 480},
    // NAVTEX 518 kHz (Example Station E - Niton 4-hourly UTC slots: 00:40, 04:40, 08:40, 12:40, 16:40, 20:40)
    {BroadcastServiceKind::Navtex518Or490Khz,    0, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,    4, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,    8, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   12, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   16, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   20, 40, 1, 1,    518, 600}
}};

inline uint64_t utc_midnight_epoch(uint64_t now_sec) noexcept {
    return (now_sec / 86400ULL) * 86400ULL;
}

inline ScheduledWakePlan compute_next_scheduled_broadcast_wake(
    uint64_t now_sec,
    PassageProfile profile,
    std::span<const BroadcastSlot> slots = kDefaultUkBroadcastSlots,
    uint64_t pre_wake_lead_sec = 90ULL) noexcept
{
    ScheduledWakePlan best{};
    uint64_t best_epoch = std::numeric_limits<uint64_t>::max();
    const uint64_t day0_midnight = utc_midnight_epoch(now_sec);

    // Search today (day_offset = 0) and tomorrow (day_offset = 1) in UTC
    for (uint64_t day_offset = 0; day_offset <= 1; ++day_offset) {
        const uint64_t base_midnight = day0_midnight + (day_offset * 86400ULL);
        for (const auto& slot : slots) {
            if (slot.service == BroadcastServiceKind::None) {
                continue;
            }
            const bool enabled = (profile == PassageProfile::CoastalUk)
                ? (slot.coastal_on != 0)
                : (slot.offshore_on != 0);
            if (!enabled) {
                continue;
            }

            const uint64_t slot_epoch = base_midnight +
                (static_cast<uint64_t>(slot.hour_utc) * 3600ULL) +
                (static_cast<uint64_t>(slot.minute_utc) * 60ULL);

            // Must leave at least pre_wake_lead_sec (90 s) before broadcast begins
            if (slot_epoch <= (now_sec + pre_wake_lead_sec)) {
                continue;
            }

            if (slot_epoch < best_epoch) {
                best_epoch               = slot_epoch;
                best.broadcast_epoch_sec = slot_epoch;
                best.wake_epoch_sec      = slot_epoch - pre_wake_lead_sec;
                best.service             = slot.service;
                best.freq_khz            = slot.freq_khz;
                best.duration_sec        = slot.duration_sec;
                best.valid               = true;
            }
        }
    }
    return best;
}

inline bool program_z370_rtc_wakealarm(const ScheduledWakePlan& plan,
                                       const char* rtc_wakealarm_path = "/sys/class/rtc/rtc0/wakealarm") noexcept
{
    if (!plan.valid || plan.wake_epoch_sec == 0) {
        return false;
    }

    // 1. Clear any stale RTC alarm first (kernel requires writing "0" before a new epoch)
    {
        std::ofstream clear_out(rtc_wakealarm_path, std::ios::trunc);
        if (!clear_out.is_open()) {
            return false;
        }
        clear_out << "0\n";
        clear_out.flush();
        if (!clear_out.good()) {
            return false;
        }
    }

    // 2. Program exact wake_epoch_sec (next_broadcast_epoch - 90)
    {
        std::ofstream arm_out(rtc_wakealarm_path, std::ios::trunc);
        if (!arm_out.is_open()) {
            return false;
        }
        arm_out << plan.wake_epoch_sec << "\n";
        arm_out.flush();
        return arm_out.good();
    }
}

inline bool clear_z370_rtc_wakealarm(const char* rtc_wakealarm_path = "/sys/class/rtc/rtc0/wakealarm") noexcept {
    std::ofstream clear_out(rtc_wakealarm_path, std::ios::trunc);
    if (!clear_out.is_open()) {
        return false;
    }
    clear_out << "0\n";
    clear_out.flush();
    return clear_out.good();
}

} // namespace ax::capsule::marine::wake_sched
```

# **5\. Pre-S3 Sleep & Post-Resume Hook (`/usr/lib/systemd/system-sleep/ax-marine-wake-sync`)**

For Piccolo-AX (Mode 4 / `ax.mode=marine`), install the following executable hook so every S3 suspend automatically computes next\_broadcast\_epoch, syncs the 40-byte AxScheduledWakeSyncFrame to the Radxa Cubie A5E over eth0, and arms `/sys/class/rtc/rtc0/wakealarm`:

```
#!/bin/sh
# /usr/lib/systemd/system-sleep/ax-marine-wake-sync
# Invoked with $1 = pre|post and $2 = suspend|hibernate|hybrid-sleep

STATE_FILE="/run/ax-marine/scheduled_wake.env"
RTC_ALARM="/sys/class/rtc/rtc0/wakealarm"

case "$1/$2" in
  pre/suspend)
    # 1. Flush episodic.wal buffers on AX_STM before entering S3
    sync

    # 2. Compute next_broadcast_epoch, sync 40B AxScheduledWakeSyncFrame to Cubie A5E (eth0),
    #    and write wake_epoch_sec (next_broadcast_epoch - 90) into $STATE_FILE
    /usr/bin/ax-marine-wake-prep --eth-peer 10.42.0.2 --out "$STATE_FILE"

    if [ -f "$STATE_FILE" ]; then
      . "$STATE_FILE"
      if [ -n "$WAKE_EPOCH_SEC" ] && [ "$WAKE_EPOCH_SEC" -gt 0 ] 2>/dev/null; then
        echo 0 > "$RTC_ALARM"
        echo "$WAKE_EPOCH_SEC" > "$RTC_ALARM"
      fi
    fi
    ;;

  post/suspend)
    # 1. Disarm RTC alarm immediately on wake (whether woken by Cubie WoL or RTC fallback)
    echo 0 > "$RTC_ALARM" 2>/dev/null || true

    # 2. If woken on or after scheduled window, assert scheduled_wake_due = 1 for Cores 2-4
    NOW_SEC=$(date -u +%s)
    if [ -f "$STATE_FILE" ]; then
      . "$STATE_FILE"
      if [ -n "$WAKE_EPOCH_SEC" ] && [ "$NOW_SEC" -ge "$WAKE_EPOCH_SEC" ] 2>/dev/null; then
        printf "scheduled_wake_due=1\nbroadcast_epoch_sec=%s\nservice=%s\nfreq_khz=%s\n" \
          "$BROADCAST_EPOCH_SEC" "$SERVICE_KIND" "$FREQ_KHZ" > /run/ax-marine/wake_reason.state
        kill -USR1 "$(pidof ax-marine-daemon)" 2>/dev/null || true
      fi
    fi
    ;;
esac
```

# **6\. Verification Checklist (v5.39)**

1. **Schedule Accuracy Check:** Run `ax-marine-wake-prep --dry-run` in both `CoastalUk` and `Offshore` profiles and confirm `wake_epoch_sec == broadcast_epoch_sec - 90` matches the exact upcoming Shipping Forecast, Inshore Waters, MRCC VHF MSI, NAVTEX, or Weatherfax slot.  
2. **RTC Alarm Persistence Check:** Verify `cat /sys/class/rtc/rtc0/wakealarm` populates cleanly prior to S3 entry and resets to empty/0 immediately upon resume.  
3. **Dual-Path Failover & `AX_READY` Replay Check:** Test waking Z370 from S3 first via a Cubie A5E 102-byte WoL packet (verifying early wake on an unscheduled `$CDDSC`/MSI alert and `AX_READY` handshake before `tmpfs` replay) and second with the Cubie `eth0` cable unplugged (verifying exact `broadcast_epoch_sec - 90` wake via `/sys/class/rtc/rtc0/wakealarm` and immediate `scheduled_wake_due = 1` assertion).

