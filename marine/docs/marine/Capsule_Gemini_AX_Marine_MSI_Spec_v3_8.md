# Capsule & `gemini-ax` — Marine MSI, Weather, NAVTEX, VHF/DSC & EGC Integration Specification (v3.8)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`) across the 9-repository `[AX]` ecosystem (`ax-sdk`, `Piccolo-AX`, `Piccolo-2go`, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz` performance governor, `intel_pstate=disable`, `processor.max_cstate=1`; also supporting `i5-8600K` and LGA1200 Comet/Rocket Lake non-SMT/active-iGPU rules), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `nvidia-drm.modeset=0`, `nvidia_uvm` loaded, `P8` `135 MHz` idle \<-\> `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled; `5.50 GiB` VRAM ceiling / `5.00 GiB` async prune trigger / `<= 128 MiB` BAR1 staging inside `256 MiB` WC BAR1), `Intel UHD Graphics 630` (KMS/DRM console \+ `iHD` VA-API `NV12` `dma_buf` capture & JPEG encode), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro` `2.0 Vrms` / `1.3 Vrms` \+ `ES9281PRO`) or other specified DAC (`TRN Black Pearl`, `FiiO KA11`, `Moondrop Dawn Pro 2`, `JCALLY JM6 Pro`, `HiBy D1`) via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Akai MPK Mini MK3` (`MPKmini3`), `Neat Bumblebee` USB mic, `MacroSilicon MS2130S` USB 3.0 HDMI capture, `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`), optional `Zigbee` USB coordinator \+ `ESP32-C3` nodes, optional `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` upconverter, `4.5V/180 mA` Bias Tee, `FLAC_AX_BUILD_SDR=OFF` default), and USB GPS / NMEA 0183 & NMEA 2000 adapters (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`, `MacArthur HAT`, `MAIANA`)  
**Architectural Boundary Notice:** `gemini-ax` (`ax.mode=ai`) is an opt-in bootloader mode inside `Piccolo-AX` (`BR2_PACKAGE_GEMINI_AX`, default `OFF` in standard console/audio builds so `< 512 MB` `Piccolo-AX` console/audio modes carry zero background AI/ML daemons; `ax_doctor` remains strictly a read-only, on-demand pre-flight/diagnostic tool).

---

## 1\. Marine MSI, Weather, Navigational Warnings & Safety Traffic Architecture

In **Mode 4 (`ax.mode=marine`, `2:3:1`)**, the marine station ingests, normalizes, timestamps, and buckets Maritime Safety Information (MSI), weather forecasts/warnings, navigational warnings, distress/urgency/safety traffic, and port/VTS/inter-ship context for offline bridge awareness and read-only cross-domain synthesis in **Mode 1 (`ax.mode=ai`, `1:1:4`)**.

### 1.1 Supported MSI, Forecast & Safety Traffic Categories

- **Weather Forecasts & Warnings:** Met Office Shipping Forecasts (31 UK/approaching forecast areas, 24-hour outlooks, and extended 3-day outlooks), Inshore Waters forecasts, Strong Wind Warnings (Beaufort Force 6, 22+ knots), Gale Warnings (Beaufort Force 8, 34+ knots), Storm Warnings (Beaufort Force 10, 48+ knots), and METAREA I North Atlantic High Seas forecasts (13 deep-water areas).  
- **Navigational Warnings:** UKHO / MCA WZ and NAVAREA I warnings covering urgent hazards, channel changes, off-station buoys/aids to navigation, or maritime operations/exercises.  
- **Distress, Urgency & Safety Calls:** VHF Channel 16 (`156.800 MHz` voice) / VHF Channel 70 (`156.525 MHz` DSC) and MF/HF (`2182 kHz` / `2187.5 kHz` and HF GMDSS bands) alerts ordered by priority: **Mayday** (grave and imminent danger), **Pan-Pan** (urgency), and **Sécurité** (navigation or weather safety).  
- **Port, VTS & Inter-Ship Traffic:** Harbour instructions, Vessel Traffic Service (VTS) advisories, and bridge-to-bridge traffic coordination (`Channel 13` / working channels).

### 1.2 Bearer Channels & UK / Offshore Reception Context

- **VHF Line-of-Sight (`~20–30 NM` typical, Sea Area A1):** Coastal Coastguard/MSI broadcasts, port/VTS traffic, and safety/distress watches.  
- **NAVTEX:** Automated GMDSS text broadcasts on **518 kHz** (international MSI) and **490 kHz** (national coastal forecasts/warnings/actuals—noting regional service changes such as French domestic 490 kHz Niton broadcasts ceasing from 1 January 2027).  
- **MF / HF & Satellite (EGC):** Longer coastal and ocean ranges (Sea Areas A2–A4) and Enhanced Group Call (Inmarsat SafetyNet / Iridium SafetyCast) for offshore MSI.  
- **Broadcast Radio Supplement:** Scheduled BBC Radio 4 Shipping Forecasts and weather warnings supplementing coastal/NAVTEX/SAT feeds.

---

## 2\. Core Partitioning, Hardware Profiles & USB-Lifespan Storage for Marine MSI

- **Core 0 (`0x01`, `SCHED_FIFO` Priority 80):** Exclusive real-time bridge alarm tones, voice/alert cues, and optional `flac_ax` / `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro`) playback via `/run/lock/ax-dac.lock` (`ScopedDacLock`). Never shares a USB controller with SDR or serial/CAN receivers when audio/alarms run.  
- **Core 1 (`0x02`):** Renders chartplotter (`OpenCPN` / `AVNav` over KMS/DRM), active weather/gale/storm/NAVAREA/NAVTEX/VTS alerts, and explicit staleness/priority banners (`Mayday` \> `Pan-Pan` \> `Sécurité` \> `NAVAREA/WZ` \> `Forecast/VTS`).  
- **Cores 2–4 (`0x1C`):** Runs `Signal K` (`127.0.0.1` \+ auth \+ runtime plugin lockdown), NMEA/NAVTEX/EGC/AIS parser & deduplicator, `Pypilot` (when steering is explicitly armed; otherwise standby), and dead-reckoning.  
- **Core 5 (`0x20`):** Handles persistent-alias serial/NMEA 0183, NMEA 2000 / CAN (`Actisense NGT-1`, `slcand`, `MCP2515` / `MCP251xfd`), NAVTEX (`518 kHz` / `490 kHz`), and optional `RTL-SDR Blog V4L` (`R828S`, `FLAC_AX_BUILD_SDR=OFF` default under `BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR` on a separate xHCI controller), writing bucketed records to `RAM` (`4 GB` `tmpfs`) and internal SSD (`Samsung 970 PRO` `AX_STM`), coalescing `AX_MTM`, and committing immutable `AX_LTM` epochs on the `128 GB` USB drive.

---

## 3\. C++20 Marine MSI & Safety Telemetry Schema (`include/capsule_marine_msi_schema.hpp`)

```c
#pragma once

#include <array>
#include <cstdint>

namespace ax::capsule::telemetry::marine_msi {

enum class MsiPriorityClass : uint8_t {
    RoutineForecast = 0,
    PortVtsAdvisory = 1,
    SecuriteNavWarn = 2,
    PanPanUrgency   = 3,
    MaydayDistress  = 4
};

enum class MsiBearerChannel : uint8_t {
    Unknown        = 0,
    VhfLineOfSight = 1,
    Navtex518Khz   = 2,
    Navtex490Khz   = 3,
    MfHfGmdss      = 4,
    SatEgc         = 5,
    BroadcastRadio = 6,
    SignalKLocal   = 7
};

enum class MsiCategory : uint8_t {
    ShippingForecast  = 1,
    InshoreForecast   = 2,
    HighSeasForecast  = 3,
    WindGaleStormWarn = 4,
    NavWarnWzNavarea1 = 5,
    DistressUrgency   = 6,
    PortVtsInterShip  = 7
};

struct alignas(8) MarineMsiBucket {
    uint64_t timestamp_sec          = 0;
    uint32_t msi_seq_count          = 0;
    uint16_t age_sec                = 0;
    uint8_t  highest_priority       = static_cast<uint8_t>(MsiPriorityClass::RoutineForecast);
    uint8_t  active_bearer          = static_cast<uint8_t>(MsiBearerChannel::Unknown);
    uint8_t  category               = static_cast<uint8_t>(MsiCategory::ShippingForecast);
    uint8_t  beaufort_max_force     = 0;
    uint8_t  stale_or_unverified    = 1;
    uint8_t  advisory_only          = 1;
    uint8_t  reserved[4]{};
    std::array<char, 32> area_or_station_code{}; // e.g., "CULLERCOATS_G", "NITON_E", "NAVAREA_I"
    std::array<char, 96> summary{};                // Concise bulletin / warning summary
};
static_assert(sizeof(MarineMsiBucket) == 152);

constexpr uint16_t kDefaultMsiMaxAgeSec = 14400u; // 4 hours default staleness guard for broadcast MSI

inline bool is_msi_bucket_fresh(const MarineMsiBucket& b,
                                uint64_t now_sec,
                                uint16_t max_age_sec = kDefaultMsiMaxAgeSec) noexcept
{
    if (b.timestamp_sec == 0 || b.timestamp_sec > (now_sec + 2ULL)) {
        return false;
    }
    const uint64_t age = now_sec - b.timestamp_sec;
    return (!b.stale_or_unverified) && (age <= static_cast<uint64_t>(max_age_sec));
}

} // namespace ax::capsule::telemetry::marine_msi
```

