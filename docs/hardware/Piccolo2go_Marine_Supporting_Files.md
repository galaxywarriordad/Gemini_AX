# **Piccolo-2go Marine — Radxa Cubie A5E (`Allwinner A527/T527`) Supporting Build, Isolation & Wake-Sync Files**

| Specification Parameter | Technical Configuration / Target Details |
| :---- | :---- |
| **Programme** | The Silicon Preservation Society (\[AX\]) — galaxywarriordad |
| **Target Hardware** | Radxa Cubie A5E (`A5E 2GB-A527`, Allwinner A527/T527 8-core Cortex-A55, `85.0 × 56.0 mm` PCB) \+ ASRock Z370 / i5-9600K (`Piccolo-AX` Mode 4\) |
| **Repository** | `galaxywarriordad/Piccolo-2go` |

# **1\. `configs/piccolo_cubie_a5e_marine_defconfig`**

```
# Piccolo-2go Marine — Headless aarch64 Buildroot Target for Radxa Cubie A5E (Allwinner A527/T527, 2GB LPDDR4x)
BR2_aarch64=y
BR2_cortex_a55=y
BR2_TOOLCHAIN_BUILDROOT_GLIBC=y
BR2_KERNEL_LATEST_VERSION=n
BR2_LINUX_KERNEL=y
BR2_LINUX_KERNEL_CUSTOM_VERSION=y
BR2_LINUX_KERNEL_CUSTOM_VERSION_VALUE="6.16.12"
BR2_LINUX_KERNEL_USE_CUSTOM_CONFIG=y
BR2_LINUX_KERNEL_CUSTOM_CONFIG_FILE="board/piccolo-cubie-a5e/linux-sun55i-marine.config"
BR2_LINUX_KERNEL_DTS_SUPPORT=y
BR2_LINUX_KERNEL_INTREE_DTS_NAME="allwinner/sun55i-t527-cubie-a5e"

# Stripped headless appliance (< 140 MB SquashFS zstd, no X11/Wayland/Mesa/FBNeo)
BR2_PACKAGE_XORG7=n
BR2_PACKAGE_WAYLAND=n
BR2_PACKAGE_MESA3D=n
BR2_PACKAGE_LIBDRM=y
BR2_PACKAGE_ALSA_UTILS=y
BR2_PACKAGE_LIBUSB=y
BR2_PACKAGE_RTL_SDR=y
BR2_PACKAGE_BLUEZ5_UTILS=y
BR2_PACKAGE_ETHERWAKE=y
BR2_PACKAGE_FLAC_AX=y
BR2_PACKAGE_PICCOLO_2GO_MARINE_WAKE=y

# Read-only SquashFS rootfs + FAT32 boot + persistent ext4 storage
BR2_TARGET_ROOTFS_SQUASHFS=y
BR2_TARGET_ROOTFS_SQUASHFS4_ZSTD=y
BR2_TARGET_ROOTFS_EXT2=n
BR2_ROOTFS_OVERLAY="board/piccolo-cubie-a5e/overlay"
BR2_ROOTFS_POST_IMAGE_SCRIPT="board/piccolo-cubie-a5e/post-image.sh"
```

# **2\. `board/piccolo-cubie-a5e/overlay/etc/init.d/S01piccolo-cubie-isolate`**

```
#!/bin/sh
# S01piccolo-cubie-isolate — 8-core Allwinner A527/T527 (Cortex-A55) watchkeeping isolation,
# 1024 MB LZ4 ZRAM, offshore Wi-Fi rfkill guard, and hardware /dev/watchdog setup.

set -eu

case "$1" in
  start)
    # 1. Pin kthreads/IRQs away from dedicated watchkeeping workers where supported
    if [ -d /proc/irq ]; then
      for irq_dir in /proc/irq/[0-9]*; do
        [ -f "$irq_dir/smp_affinity" ] || continue
        printf "01\n" > "$irq_dir/smp_affinity" 2>/dev/null || true
      done
    fi

    # 2. Set schedutil governor across online A55 cores (0..7)
    for gov in /sys/devices/system/cpu/cpu[0-7]/cpufreq/scaling_governor; do
      [ -w "$gov" ] && printf "schedutil\n" > "$gov" 2>/dev/null || true
    done

    # 3. Configure 1024 MB LZ4 ZRAM swap on RAM (avoids SD card flash wear)
    if [ -e /dev/zram0 ] && [ ! -s /sys/block/zram0/disksize ]; then
      modprobe zram 2>/dev/null || true
      if [ -w /sys/block/zram0/comp_algorithm ]; then
        printf "lz4\n" > /sys/block/zram0/comp_algorithm 2>/dev/null || true
      fi
      if [ -w /sys/block/zram0/disksize ]; then
        printf "%d\n" "$((1024 * 1024 * 1024))" > /sys/block/zram0/disksize
        mkswap /dev/zram0 >/dev/null 2>&1 || true
        swapon -p 100 /dev/zram0 2>/dev/null || true
      fi
    fi

    # 4. Block Wi-Fi 6 offshore to save ~0.5–1.0W and avoid 2.4 GHz BLE e-paper interference
    if command -v rfkill >/dev/null 2>&1; then
      rfkill block wifi 2>/dev/null || true
    fi

    # 5. Ensure /run/ax-marine tmpfs runtime directory exists
    mkdir -p /run/ax-marine
    chmod 0755 /run/ax-marine

    # 6. Open /dev/watchdog to keep hardware timer armed if userspace stalls
    if [ -c /dev/watchdog ]; then
      exec 9>/dev/watchdog
    fi
    ;;

  stop)
    # Cleanly disarm watchdog on intentional shutdown if supported
    if [ -e /proc/self/fd/9 ]; then
      printf "V" >&9 2>/dev/null || true
      exec 9>&-
    fi
    ;;

  restart|reload)
    "$0" stop
    "$0" start
    ;;
esac
```

# **3\. `package/piccolo-2go-marine-wake/ax-marine-wake-prep.cpp`**

```
#include <algorithm>
#include <array>
#include <arpa/inet.h>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <ctime>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <limits>
#include <span>
#include <string>
#include <sys/socket.h>
#include <unistd.h>

namespace fs = std::filesystem;

namespace ax::capsule::marine::wake_sched {

enum class PassageProfile : uint8_t {
    CoastalUk = 0,
    Offshore  = 1
};

enum class BroadcastServiceKind : uint8_t {
    None                 = 0,
    BbcShippingForecast  = 1,
    BbcInshoreWaters     = 2,
    HmCoastguardVhfMsi   = 3,
    Navtex518Or490Khz    = 4,
    HfWeatherfaxOrRtty   = 5
};

struct BroadcastSlot {
    BroadcastServiceKind service      = BroadcastServiceKind::None;
    uint8_t              hour_utc     = 0;
    uint8_t              minute_utc   = 0;
    uint8_t              coastal_on   = 1;
    uint8_t              offshore_on  = 1;
    uint32_t             freq_khz     = 0;
    uint16_t             duration_sec = 600;
};

struct ScheduledWakePlan {
    uint64_t             broadcast_epoch_sec = 0;
    uint64_t             wake_epoch_sec      = 0;
    BroadcastServiceKind service             = BroadcastServiceKind::None;
    uint32_t             freq_khz            = 0;
    uint16_t             duration_sec        = 0;
    bool                 valid               = false;
};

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

inline constexpr std::array<BroadcastSlot, 12> kDefaultUkBroadcastSlots{{
    {BroadcastServiceKind::BbcShippingForecast,  0, 48, 1, 1,  93500, 720},
    {BroadcastServiceKind::BbcShippingForecast,  5, 20, 1, 1,  93500, 720},
    {BroadcastServiceKind::BbcShippingForecast, 12,  1, 1, 1,  93500, 420},
    {BroadcastServiceKind::BbcShippingForecast, 17, 54, 1, 1,  93500, 420},
    {BroadcastServiceKind::BbcInshoreWaters,     0, 48, 1, 0,  93500, 480},
    {BroadcastServiceKind::BbcInshoreWaters,     5, 35, 1, 0,  91300, 480},
    {BroadcastServiceKind::Navtex518Or490Khz,    0, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,    4, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,    8, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   12, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   16, 40, 1, 1,    518, 600},
    {BroadcastServiceKind::Navtex518Or490Khz,   20, 40, 1, 1,    518, 600}
}};

// Approximate distance (NM) to southern/western UK offshore reference point (50.0 N, 5.5 W)
inline double approx_uk_offshore_nm(double lat_deg, double lon_deg) noexcept {
    constexpr double kRefLat = 50.0;
    constexpr double kRefLon = -5.5;
    constexpr double kDegToRad = 3.14159265358979323846 / 180.0;
    const double dlat = (lat_deg - kRefLat) * kDegToRad;
    const double dlon = (lon_deg - kRefLon) * kDegToRad;
    const double mean_lat = ((lat_deg + kRefLat) * 0.5) * kDegToRad;
    const double x = dlon * std::cos(mean_lat);
    const double y = dlat;
    return std::sqrt((x * x) + (y * y)) * 3440.065;
}

inline PassageProfile select_profile(bool force_offshore,
                                     bool has_gnss,
                                     double lat_deg,
                                     double lon_deg) noexcept {
    if (force_offshore) {
        return PassageProfile::Offshore;
    }
    if (has_gnss && approx_uk_offshore_nm(lat_deg, lon_deg) > 25.0) {
        return PassageProfile::Offshore;
    }
    return PassageProfile::CoastalUk;
}

inline uint32_t compute_crc32c(const AxScheduledWakeSyncFrame& frame) noexcept {
    const auto* bytes = reinterpret_cast<const uint8_t*>(&frame);
    constexpr size_t kPayloadLen = sizeof(AxScheduledWakeSyncFrame) - sizeof(frame.crc32c);
    uint32_t crc = 0xFFFFFFFFu;
    for (size_t i = 0; i < kPayloadLen; ++i) {
        crc ^= bytes[i];
        for (int b = 0; b < 8; ++b) {
            const uint32_t mask = static_cast<uint32_t>(-(static_cast<int32_t>(crc & 1u)));
            crc = (crc >> 1) ^ (0x82F63B78u & mask);
        }
    }
    return ~crc;
}

inline const char* service_kind_name(BroadcastServiceKind kind) noexcept {
    switch (kind) {
        case BroadcastServiceKind::BbcShippingForecast: return "BbcShippingForecast";
        case BroadcastServiceKind::BbcInshoreWaters:    return "BbcInshoreWaters";
        case BroadcastServiceKind::HmCoastguardVhfMsi:  return "HmCoastguardVhfMsi";
        case BroadcastServiceKind::Navtex518Or490Khz:   return "Navtex518Or490Khz";
        case BroadcastServiceKind::HfWeatherfaxOrRtty:  return "HfWeatherfaxOrRtty";
        default:                                        return "None";
    }
}

inline ScheduledWakePlan compute_next_scheduled_broadcast_wake(
    uint64_t now_sec,
    PassageProfile profile,
    std::span<const BroadcastSlot> slots = kDefaultUkBroadcastSlots,
    uint64_t pre_wake_lead_sec = 90ULL) noexcept
{
    ScheduledWakePlan best{};
    uint64_t best_epoch = std::numeric_limits<uint64_t>::max();
    const uint64_t day0_midnight = (now_sec / 86400ULL) * 86400ULL;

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

static bool send_sync_frame_udp(const std::string& peer_ip,
                                  uint16_t port,
                                  PassageProfile profile,
                                  const ScheduledWakePlan& plan) noexcept {
    int fd = ::socket(AF_INET, SOCK_DGRAM | SOCK_CLOEXEC, 0);
    if (fd < 0) {
        return false;
    }

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_port = htons(port);
    if (::inet_pton(AF_INET, peer_ip.c_str(), &addr.sin_addr) != 1) {
        ::close(fd);
        return false;
    }

    AxScheduledWakeSyncFrame frame{};
    frame.passage_profile     = static_cast<uint8_t>(profile);
    frame.service_kind        = static_cast<uint8_t>(plan.service);
    frame.broadcast_epoch_sec = plan.broadcast_epoch_sec;
    frame.wake_epoch_sec      = plan.wake_epoch_sec;
    frame.freq_khz            = plan.freq_khz;
    frame.duration_sec        = plan.duration_sec;
    frame.crc32c              = compute_crc32c(frame);

    const ssize_t sent = ::sendto(fd, &frame, sizeof(frame), 0,
                                  reinterpret_cast<const sockaddr*>(&addr), sizeof(addr));
    ::close(fd);
    return sent == static_cast<ssize_t>(sizeof(frame));
}

} // namespace ax::capsule::marine::wake_sched

int main(int argc, char* argv[]) {
    using namespace ax::capsule::marine::wake_sched;

    std::string eth_peer = "10.42.0.2";
    std::string out_path = "/run/ax-marine/scheduled_wake.env";
    uint16_t peer_port = 4158;
    bool dry_run = false;
    bool force_offshore = false;
    bool has_gnss = false;
    double lat_deg = 0.0;
    double lon_deg = 0.0;

    for (int i = 1; i < argc; ++i) {
        const std::string arg = argv[i];
        if (arg == "--eth-peer" && i + 1 < argc) {
            eth_peer = argv[++i];
        } else if (arg == "--out" && i + 1 < argc) {
            out_path = argv[++i];
        } else if (arg == "--port" && i + 1 < argc) {
            peer_port = static_cast<uint16_t>(std::stoi(argv[++i]));
        } else if (arg == "--dry-run") {
            dry_run = true;
        } else if (arg == "--offshore") {
            force_offshore = true;
        } else if (arg == "--lat" && i + 1 < argc) {
            lat_deg = std::stod(argv[++i]);
            has_gnss = true;
        } else if (arg == "--lon" && i + 1 < argc) {
            lon_deg = std::stod(argv[++i]);
            has_gnss = true;
        }
    }

    const uint64_t now_sec = static_cast<uint64_t>(std::time(nullptr));
    const PassageProfile profile = select_profile(force_offshore, has_gnss, lat_deg, lon_deg);
    const ScheduledWakePlan plan = compute_next_scheduled_broadcast_wake(now_sec, profile);

    if (!plan.valid) {
        std::cerr << "ax-marine-wake-prep: no valid broadcast slot computed\n";
        return 1;
    }

    if (dry_run) {
        std::cout << "PASSAGE_PROFILE=" << (profile == PassageProfile::Offshore ? "Offshore" : "CoastalUk") << "\n"
                  << "SERVICE_KIND=" << service_kind_name(plan.service) << "\n"
                  << "FREQ_KHZ=" << plan.freq_khz << "\n"
                  << "BROADCAST_EPOCH_SEC=" << plan.broadcast_epoch_sec << "\n"
                  << "WAKE_EPOCH_SEC=" << plan.wake_epoch_sec << "\n"
                  << "LEAD_SEC=" << (plan.broadcast_epoch_sec - plan.wake_epoch_sec) << "\n";
        return 0;
    }

    std::error_code ec;
    fs::create_directories(fs::path(out_path).parent_path(), ec);
    const std::string tmp_path = out_path + ".tmp";
    {
        std::ofstream out(tmp_path, std::ios::trunc);
        if (!out.is_open()) {
            std::cerr << "ax-marine-wake-prep: failed to write " << tmp_path << "\n";
            return 1;
        }
        out << "BROADCAST_EPOCH_SEC=" << plan.broadcast_epoch_sec << "\n"
            << "WAKE_EPOCH_SEC=" << plan.wake_epoch_sec << "\n"
            << "SERVICE_KIND=" << service_kind_name(plan.service) << "\n"
            << "FREQ_KHZ=" << plan.freq_khz << "\n";
        out.flush();
    }
    fs::rename(tmp_path, out_path, ec);

    // Best-effort sync of the 40-byte frame over eth0 to Cubie A5E (Z370 RTC remains fallback)
    (void)send_sync_frame_udp(eth_peer, peer_port, profile, plan);
    return 0;
}
```

