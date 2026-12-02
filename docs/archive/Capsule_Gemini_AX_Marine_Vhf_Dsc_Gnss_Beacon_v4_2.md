# **Capsule & gemini-ax — Complete Marine AI VHF/DSC/AIS/GNSS/Beacon & Telemetry Specification (v4.2)**

**Programme:** The Silicon Preservation Society (\[AX\]) — galaxywarriordad  
**Target Appliance & SDK:** Piccolo-AX (\< 512 MB toram EROFS lz4hc,9, Linux 6.12-rt PREEMPT\_RT, NO\_HZ\_FULL, rcu\_nocbs, cgroup v2) \+ Piccolo-2go Marine (\< 140 MB headless aarch64 SquashFS zstd \+ 1024 MB LZ4 ZRAM on Radxa Cubie A5E) \+ ax-sdk (v1\_36\_2 / libax\_core / ax::core, hardware\_profiles.json schema\_version: 2.1, ax\_engine.ini) across the 9-repository \[AX\] ecosystem (ax-sdk, Piccolo-AX, Piccolo-2go, piccolo-ax-desktop, FLAC\_AX, Amiberry-AX, Generation-X-AX, Eden-Espresso-Wave-AX, Cemu-Latte-AX)  
**Reference Silicon:** Intel Core i5-9600K (6C/6T, HT disabled, locked 4.3 GHz performance governor, intel\_pstate=disable, processor.max\_cstate=1), 32 GB DDR4-3600, NVIDIA GeForce GTX 1660 Ti (120W Turing SM 7.5 mainline marine GPU, P05-capped off-grid unless Docked \+ external\_power\_receiving \== 1; GTX 980 Ti 6 GB Maxwell SM 5.2 580.196.11 legacy driver, nvidia-drm.modeset=0, nvidia\_uvm loaded, P8 135 MHz idle \<-\> P0 1190 / 3505 MHz compute, FP32 / Q4\_0 / Q8\_0 only—FP16 disabled on bench/AI core; 5.50 GiB VRAM ceiling / 5.00 GiB async prune trigger / \<= 128 MiB BAR1 staging inside 256 MiB WC BAR1), Intel UHD Graphics 630 (KMS/DRM console \+ iHD VA-API NV12 dma\_buf capture & QSV decode), Radxa Cubie A5E (Allwinner A527/T527 8-core ARM, 2 GB LPDDR4x, 85.0 × 56.0 mm PCB in gasketed IP65/IP67 box, dual GbE, /dev/watchdog), Standard Horizon GX1400GPS/E (25W Class D DSC VHF with internal 66-ch WAAS GPS & optocoupled NMEA 0183 White/Brown `$CDDSC`/`$CDDSE` output into Cubie A5E), 1 × RTL-SDR Blog V4L (Lite) (R828S / RTL2832U, 1 PPM TCXO, 28.8 MHz upconverter, 4.5V/180 mA Bias Tee, hosted 24/7 on the Radxa Cubie A5E on a separate MF/HF receive antenna for 518/490 kHz NAVTEX & HF Weatherfax, FLAC\_AX\_BUILD\_SDR=OFF default), JCALLY JM6 Pro (CX31993 \+ MAX97220 USB-C DAC) or HiBy FC3 (VID 0x32BB, ES9281AC Pro 2.0 Vrms / 1.3 Vrms \+ ES9281PRO) via `/run/lock/ax-dac.lock` (ScopedDacLock), Akai MPK Mini MK3 (MPKmini3), Neat Bumblebee USB mic, MacroSilicon MS2130S USB 3.0 HDMI capture, Wi-Fi 6 (802.11ax) (nl80211 / iw, rfkill-blocked offshore on Cubie to protect BLE), optional Zigbee USB coordinator \+ ESP32-C3 nodes, and GNSS/NMEA/CAN/AIS/RF sources (TOPGNSS GN-803G primary recommended GNSS puck £22.39 \+ £1.86 shipping; VK-172 £3.04 \+ £3.35 shipping for testing-only; Actisense NGT-1, slcand, MCP2515 / MCP251xfd, MacArthur HAT, MAIANA)  
**Architectural Boundary Notice:** `gemini-ax` (`ax.mode=ai`) is an opt-in bootloader mode inside Piccolo-AX (`BR2_PACKAGE_GEMINI_AX`, default OFF in standard console/audio builds so \< 512 MB Piccolo-AX console/audio modes carry zero background AI/ML daemons; `ax_doctor` remains strictly a read-only, on-demand pre-flight/diagnostic tool). Off-grid P0 GPU consolidation is strictly blocked unless `VesselMotionState::Docked` and `external_power_receiving == 1`.

# **1\. Marine AI Ingestion & Processing Scope: VHF/DSC, Single-V4L MF/HF, Scheduled Forecasts, AIS, Beacons & GNSS**

In **Mode 4 (`ax.mode=marine`, 2:3:1)**, the marine station receives, normalizes, validates, buckets, and exposes structured read-only digests to Mode 1 (ax.mode=ai, 1:1:4) across all requested radio, safety, AIS, forecast-schedule, and GNSS domains:

* **VHF Marine Radio (Standard Horizon GX1400GPS/E, 25W Fixed / 1W Low-Power, \~20–30 NM Line-of-Sight):**  
  * Tracks radio metadata, channel activity, and UK/Ofcom licensing/registration context (noting UK operation requires an Ofcom Ship Radio Licence / Ship Portable Radio Licence and RYA Short Range Certificate (SRC), though anyone may transmit in an emergency).  
  * Continuously guards **Channel 16** (156.800 MHz international distress, urgency, safety, and initial hailing channel) via the yacht's primary masthead VHF antenna and distinguishes **working & pleasure channels** (such as HM Coastguard MSI working channels 62, 63, 64, 10, small-craft safety Ch 67, marina/harbour working channels Ch 80 / M / M1, or intership/pleasure channels 68, 69, 71, 72, or 78 per local UK port/harbour rules) once contact is established.  
* **DSC (Digital Selective Calling — Channel 70 156.525 MHz via Optocoupled NMEA 0183):**  
  * Uses the Standard Horizon GX1400GPS/E's dedicated second Channel 70 DSC receiver wired via White (NMEA Out \+) and Brown (NMEA Out \-) through an optocoupled RS-422-to-USB adapter (4800 baud) into the Radxa Cubie A5E.  
  * Parses XOR-checksum-verified `$CDDSC` and `$CDDSE` NMEA 0183 sentences (MMSI, alert priority Distress/Urgency/Safety/Routine, and linked live GNSS coordinates/timestamp), firing a 102-byte wired WoL packet over `eth0` immediately on incoming alerts while eliminating any need for a second SDR dongle or risky coaxial TX/RX relay.  
* **Single RTL-SDR Blog V4L (R828S) MF/HF & Schedule-Aligned Forecast Reception (Received OR Expected):**  
  * With VHF Ch 16 and Ch 70 DSC handled by the GX1400GPS/E, the single RTL-SDR Blog V4L (R828S) on the Cubie A5E connects to a separate MF/HF receive whip/loop (\>= 2 m from the masthead VHF antenna) and uses its built-in 28.8 MHz upconverter to decode 518 kHz (English) & 490 kHz (national/inshore) NAVTEX and HF Weatherfax / RTTY (Northwood GYA, DWD Offenbach).  
  * Wakes the Z370 workstation from S3 sleep (\~2.5W) to P8 watchkeeping (\~60W–68W) strictly when maritime data is either **received** (unscheduled `$CDDSC`/`$CDDSE`, AIS CPA, NAVTEX, or debounced sensor alert via Cubie WoL) or **expected to be received** (`next_broadcast_epoch - 90 s` synchronised over `eth0` and armed in `/sys/class/rtc/rtc0/wakealarm` as a hardware fallback):  
    * **BBC Radio 4 Shipping Forecast (FM 92–95 MHz / DAB, noting 198 kHz LW ended June 2026):** 00:48 and 05:20 (FM & LW/DAB), plus 12:01 and 17:54 (DAB/online/LW legacy slots), covering gale warnings (Force 8+ / 43+ kt gusts), general synopsis, sea-area forecasts, and coastal station reports.  
    * **BBC Inshore Waters Forecast (\<= 12 nm offshore):** 00:48 on Radio 4 FM and 05:35 on Radio 3 FM.  
    * **HM Coastguard VHF MSI & Gale Warnings:** 4-hourly working-channel broadcasts (announced on Ch 16, preceded by Sécurité for Gale Force 8+ and Strong Wind Force 6+ warnings).  
    * **NAVTEX (518 kHz & 490 kHz, \~270 nm) & HF Weatherfax:** 4-hourly 10-minute station UTC slots and daily synoptic chart schedules.  
* **AIS (Automatic Identification System):**  
  * Processes received/local AIS traffic (vessel identity/MMSI, position, SOG, COG, CPA / TCPA, and own-vessel station parameters when configured), flagging stale AIS targets (\> 600000 ms / 600 s).  
* **406 MHz Distress Beacons (EPIRB / PLB) vs. Boat Trackers:**  
  * Models 406 MHz satellite-linked emergency beacon alerts (EPIRB / PLB) distinctly from everyday cellular (4G near UK coasts/marinas) or satellite boat trackers used for mooring/movement monitoring—explicitly noting that local 406 MHz monitoring is for situational/self-test awareness only and general boat/GPS trackers never substitute for Cospas-Sarsat 406 MHz distress beacons or summon rescue services.  
* **Multi-Constellation GNSS & Waypoint Navigation Telemetry:**  
  * Supports multi-constellation GNSS (GPS, Galileo, GLONASS, BeiDou) via TOPGNSS GN-803G with **WGS84 chart datum** verification, NMEA 0183 / NMEA 2000 bus provenance, **DOP** (dilution of precision) and cabin/wheelhouse obstruction/interference indicators, and core navigation metrics: `lat_deg` / `lon_deg`, SOG, COG, bearing to waypoint, distance to waypoint, time to waypoint (TTW), and ETA.

# **2\. Dual-Node Core Topology, Bus Isolation & Flash-Wear Storage Rules**

* **Always-On Watchkeeping Sentinel — Radxa Cubie A5E (Piccolo-2go Marine `aarch64`, \< 140 MB Read-Only SquashFS zstd \+ 1024 MB LZ4 ZRAM):**  
  * Runs 24/7 inside a gasketed IP65/IP67 enclosure (`85.0 × 56.0 mm` PCB on M2.5 standoffs, bottom glands \+ 100–150 mm drip loops, \~9W–11.5W total vessel draw with Z370 in S3), hosting TOPGNSS GN-803G, optocoupled Standard Horizon GX1400GPS/E NMEA 0183 (`$CDDSC`/`$CDDSE`), 1 × RTL-SDR Blog V4L (R828S) (518/490 kHz NAVTEX / HF Weatherfax), SEN0599 sonar, 24 GHz air radar, `/dev/watchdog`, and optional docked FLAC\_AX audio offload (\~9W).  
  * Buffers received NMEA/AIS/DSC/NAVTEX frames in `tmpfs` while the Z370 sleeps, fires a 102-byte wired WoL magic packet over `eth0` on immediate alerts or `next_broadcast_epoch - 90 s`, and waits for an explicit `AX_READY` handshake from Signal K / `ax-marine-daemon` (`10.42.0.1`) post-resume before draining its `tmpfs` replay queue.  
* **Main Marine Workstation (ASRock Z370 \+ i5-9600K 2:3:1 Core Map — Awake on Alert/Broadcast or Pilotage):**  
  * **Core 0 (`0x01`, `SCHED_FIFO` Priority 80):** Exclusive real-time bridge audio alarms/tones and FLAC\_AX DAC playback (JCALLY JM6 Pro / HiBy FC3) via `/run/lock/ax-dac.lock` (`ScopedDacLock`) on a separate USB controller from touch/GNSS/serial/CAN adapters.  
  * **Core 1 (`0x02`):** Renders OpenCPN / AVNav chartplotter views (P05-capped off-grid on GTX 1660 Ti / 980 Ti unless `Docked` \+ `external_power_receiving == 1`), QSV video decode, and high-contrast WGS84 / DOP / staleness / stale-chart / priority banners on Intel UHD 630 KMS/DRM.  
  * **Cores 2–4 (`0x1C`):** Runs Signal K (`127.0.0.1` \+ auth \+ runtime plugin lockdown), pre-plan chart currency check, NMEA 0183 / NMEA 2000 / AIS / DSC / NAVTEX / GNSS / waypoint calculators, Pypilot (with `NO_AUTOPILOT_WRITE` removed for Mode 4 when explicitly armed, while keeping `StandbyAtBoot`, locking disarmed whenever `windvane_active == 1`, and blocking REM counterfactuals from actuating hardware), and dead-reckoning.  
  * **Core 5 (`0x20`):** Handles VBUS-isolated touch HID, persistent serial/CAN aliases (Actisense NGT-1, slcand, MCP2515 / MCP251xfd), and writes bucketed records to 4 GB `tmpfs` (Tier 0\) and internal SSD (Samsung 970 PRO `AX_STM`, Tier 1 — flushed via `sync` prior to S3 suspend), coalescing `AX_MTM` (Tier 2A) and committing immutable `AX_LTM` epochs (Tier 2B) on the 128 GB USB drive.

## **Hardware & Power Topology Overview**

| Component | Hardware Unit | Interface / Bus | Power State / Allocation |
| :---- | :---- | :---- | :---- |
| **Sentinel Node** | Radxa Cubie A5E (Allwinner A527/T527) | Dual GbE, USB 2.0/3.0, `/dev/watchdog` | 24/7 Always-On (\~9W–11.5W total draw) |
| **Primary Radio** | Standard Horizon GX1400GPS/E | Optocoupled RS-422 to USB (4800 baud) | 25W Fixed / 1W Low-Power (Masthead VHF) |
| **SDR Receiver** | RTL-SDR Blog V4L (R828S) | USB 2.0 (28.8 MHz Upconverter) | 4.5V / 180 mA Bias Tee (MF/HF Loop) |
| **GNSS Puck** | TOPGNSS GN-803G | USB / NMEA 0183 (WGS84 Verified) | Continuous Sentinel Tracking |
| **Workstation** | ASRock Z370 \+ i5-9600K | PCIe 3.0, Direct GbE Link (`eth0`) | S3 Sleep (\~2.5W) \<-\> P8/P0 Awake (\~60W+) |
| **Primary GPU** | NVIDIA GTX 1660 Ti / 980 Ti | PCIe 3.0 x16 | P05 Off-Grid / P0 Docked External Power |
| **Console Display** | Intel UHD Graphics 630 | iHD VA-API NV12 / KMS DRM | Core 1 Rendering |

# **3\. C++20 Marine VHF/DSC/AIS/GNSS/Beacon & Broadcast Wake Schema (`include/capsule_marine_extended_schema.hpp`)**

```
#pragma once

#include <array>
#include <charconv>
#include <cstdint>
#include <cstring>
#include <string_view>

namespace ax::capsule::telemetry::marine_v2 {

enum class VhfChannelRole : uint8_t {
    Unknown        = 0,
    Channel16      = 1, // 156.800 MHz distress, urgency, safety & hailing (Standard Horizon GX1400GPS/E)
    DscChannel70   = 2, // 156.525 MHz DSC digital calling/distress (GX1400GPS/E NMEA 0183 $CDDSC/$CDDSE)
    WorkingHarbour = 3, // Harbour/marina working channel (e.g., Ch 80 / M / M1)
    PleasureInter  = 4, // Pleasure/intership (e.g., Ch 68, 69, 71, 72, 78 per UK local rules)
    CoastguardMsi  = 5  // HM Coastguard 4-hourly MSI & gale warnings (Ch 62, 63, 64, 10, 67)
};

enum class DscAlertPriority : uint8_t {
    None     = 0,
    Routine  = 1,
    Safety   = 2, // Sécurité (e.g., Gale Force 8+ / Strong Wind Force 6+ warnings)
    Urgency  = 3, // Pan-Pan
    Distress = 4  // Mayday
};

enum class BeaconOrTrackerKind : uint8_t {
    None            = 0,
    Epirb406Mhz     = 1, // Satellite-linked EPIRB distress beacon (local situational/self-test awareness only)
    Plb406Mhz       = 2, // Personal 406 MHz distress beacon (local situational/self-test awareness only)
    Cellular4gTrack = 3, // Coastal/marina 4G boat tracker (non-rescue)
    SatBoatTrack    = 4  // Offshore satellite boat tracker (non-rescue)
};

enum class WakeTriggerSource : uint8_t {
    None                 = 0,
    ReceivedDscOrVhf     = 1, // $CDDSC / $CDDSE NMEA 0183 frame from Standard Horizon GX1400GPS/E
    ReceivedNavtexOrMsi  = 2, // Incoming 518/490 kHz NAVTEX or HF Weatherfax via single RTL-SDR V4L
    ReceivedAisOrSensor  = 3, // AIS CPA/proximity alert or debounced bilge/anchor/radar sensor
    ScheduledBroadcast   = 4  // Exact expected Shipping/Inshore/NAVTEX/Weatherfax window (-90 s)
};

struct alignas(8) MarineGnssNavExtended {
    uint64_t timestamp_sec          = 0;
    double   lat_deg                = 0.0;
    double   lon_deg                = 0.0;
    float    sog_knots              = 0.0f;
    float    cog_deg                = 0.0f;
    float    bearing_to_wpt_deg     = 0.0f;
    float    distance_to_wpt_nm     = 0.0f;
    uint32_t time_to_wpt_sec        = 0;
    uint64_t eta_epoch_sec          = 0;
    float    hdop                   = 99.9f;
    float    pdop                   = 99.9f;
    uint32_t gps_fix_age_ms         = 0;
    uint8_t  constellation_mask     = 0; // Bit 0: GPS, Bit 1: Galileo, Bit 2: GLONASS, Bit 3: BeiDou
    uint8_t  datum_wgs84_confirmed  = 1; // 1 = WGS84 datum verified
    uint8_t  cabin_obstruction_flag = 0; // High DOP / wheelhouse or cabin obstruction flag
    uint8_t  reserved[5]{};              // Explicit zero-init padding (67 + 5 = 72 bytes)
};
static_assert(sizeof(MarineGnssNavExtended) == 72);

struct alignas(8) MarineRadioDscBeaconBucket {
    uint64_t timestamp_sec          = 0;
    uint32_t dsc_mmsi               = 0;
    double   dsc_lat_deg            = 0.0;
    double   dsc_lon_deg            = 0.0;
    uint16_t vhf_channel            = 16;
    uint8_t  channel_role           = static_cast<uint8_t>(VhfChannelRole::Channel16);
    uint8_t  power_watts_mode       = 25; // 25W fixed (GX1400GPS/E) or 1W low-power mode
    uint8_t  dsc_alert_received     = 0;
    uint8_t  beacon_tracker_kind    = static_cast<uint8_t>(BeaconOrTrackerKind::None);
    uint8_t  ofcom_licensed_flag    = 1;
    uint8_t  stale_flag             = 1;
    uint8_t  dsc_priority           = static_cast<uint8_t>(DscAlertPriority::None);
    uint8_t  wake_trigger_source    = static_cast<uint8_t>(WakeTriggerSource::None);
    uint8_t  reserved[2]{};              // Explicit zero-init padding (38 + 2 + 64 = 104 bytes)
    std::array<char, 64> notes{};
};
static_assert(sizeof(MarineRadioDscBeaconBucket) == 104);

struct alignas(8) MarineBroadcastWakeBucket {
    uint64_t broadcast_epoch_sec    = 0; // Exact expected start of Shipping/Inshore/NAVTEX/WFAX slot
    uint64_t rtc_wake_epoch_sec     = 0; // broadcast_epoch_sec - 90 s (/sys/class/rtc/rtc0/wakealarm)
    uint32_t freq_khz               = 0; // e.g., 518, 490, 93500 (FM), 156800 (Ch 16)
    uint16_t window_duration_sec    = 0;
    uint8_t  wake_trigger_source    = static_cast<uint8_t>(WakeTriggerSource::None);
    uint8_t  cubie_wol_synced       = 0; // 1 = synced over eth0 to Cubie A5E before S3 suspend
    uint8_t  rtc_fallback_armed     = 0; // 1 = /sys/class/rtc/rtc0/wakealarm programmed
    uint8_t  gale_or_strong_wind    = 0; // 1 = Force 6+ / Force 8+ warning active
    uint8_t  ax_ready_ack_received  = 0; // 1 = Z370 Signal K acknowledged post-S3 wake before Cubie tmpfs flush
    uint8_t  reserved[5]{};              // Explicit zero-init padding (27 + 5 = 32 bytes)
};
static_assert(sizeof(MarineBroadcastWakeBucket) == 32);

// Verify NMEA 0183 XOR checksum (*HH) on incoming $CDDSC / $CDDSE lines from GX1400GPS/E
inline bool verify_nmea0183_checksum(std::string_view sentence) noexcept {
    if (sentence.size() < 6 || sentence.front() != '$') {
        return false;
    }
    const size_t star = sentence.find('*');
    if (star == std::string_view::npos || (star + 3) > sentence.size()) {
        return false;
    }
    uint8_t calc = 0;
    for (size_t i = 1; i < star; ++i) {
        calc ^= static_cast<uint8_t>(sentence[i]);
    }
    uint8_t expected = 0;
    const auto res = std::from_chars(sentence.data() + star + 1, sentence.data() + star + 3, expected, 16);
    return (res.ec == std::errc{}) && (calc == expected);
}

// Parse $CDDSC category field (field 2: "12"=Distress, "14"=Urgency, "16"=Safety, "00"=Routine)
inline DscAlertPriority parse_cddsc_priority(std::string_view sentence) noexcept {
    if (!verify_nmea0183_checksum(sentence) || !sentence.starts_with("$CDDSC,")) {
        return DscAlertPriority::None;
    }
    const size_t f1_end = sentence.find(',', 7);
    if (f1_end == std::string_view::npos) {
        return DscAlertPriority::None;
    }
    const size_t f2_end = sentence.find(',', f1_end + 1);
    const std::string_view cat = (f2_end == std::string_view::npos)
        ? sentence.substr(f1_end + 1)
        : sentence.substr(f1_end + 1, f2_end - (f1_end + 1));

    if (cat == "12") return DscAlertPriority::Distress;
    if (cat == "14") return DscAlertPriority::Urgency;
    if (cat == "16") return DscAlertPriority::Safety;
    if (cat == "00" || cat == "20") return DscAlertPriority::Routine;
    return DscAlertPriority::None;
}

inline bool is_gnss_fix_fresh_and_wgs84(const MarineGnssNavExtended& g,
                                        uint64_t now_sec,
                                        uint32_t max_fix_age_ms = 5000u) noexcept
{
    if (g.timestamp_sec == 0 || g.timestamp_sec > (now_sec + 2ULL)) {
        return false;
    }
    return (g.datum_wgs84_confirmed != 0) && (g.gps_fix_age_ms <= max_fix_age_ms);
}

inline bool is_non_rescue_tracker(uint8_t beacon_tracker_kind) noexcept {
    return (beacon_tracker_kind == static_cast<uint8_t>(BeaconOrTrackerKind::Cellular4gTrack)) ||
           (beacon_tracker_kind == static_cast<uint8_t>(BeaconOrTrackerKind::SatBoatTrack));
}

inline bool requires_immediate_bridge_alarm(const MarineRadioDscBeaconBucket& b) noexcept {
    if (b.beacon_tracker_kind == static_cast<uint8_t>(BeaconOrTrackerKind::Epirb406Mhz) ||
        b.beacon_tracker_kind == static_cast<uint8_t>(BeaconOrTrackerKind::Plb406Mhz)) {
        return true;
    }
    return (b.dsc_alert_received != 0) &&
           (b.dsc_priority >= static_cast<uint8_t>(DscAlertPriority::Safety));
}

} // namespace ax::capsule::telemetry::marine_v2
```

