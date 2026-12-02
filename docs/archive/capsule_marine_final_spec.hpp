#pragma once

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>

extern void set_gpu_pstate_p0_compute() noexcept;
extern void set_gpu_pstate_p05_mapplot() noexcept;
extern void set_gpu_pstate_p8_idle() noexcept;
extern void set_monitor_backlight_dim_watchkeeping() noexcept;
extern void set_monitor_backlight_alert_full() noexcept;
extern void set_touch_digitizer_enabled(bool enabled) noexcept;
extern bool send_cubie_wol_magic_packet(const std::array<uint8_t, 6>& target_mac) noexcept;
extern bool push_ble_epaper_status_frame(const char* status_summary) noexcept;

namespace ax::capsule::marine::final_spec {

// Default marine profile is the 70W RTX 3050 6GB (Ampere SM 8.6, 6 GB GDDR6),
// while GTX 980 Ti (build/bench profile) and GTX 1660-series remain supported
// across the wider [AX] repository stack.
enum class GpuProfile : uint8_t {
    Rtx3050_6Gb_70W_Rec   = 0,
    Gtx1660Ti_MarineAlt   = 1,
    Gtx1660Super_MarineAlt= 2,
    Gtx1660_MarineBase    = 3,
    Gtx980Ti_BenchAiCore  = 4
};

enum class SteeringState : uint8_t {
    StandbyAtBoot = 0,
    Disarmed      = 1,
    Armed         = 2
};

enum class TideVerificationStatus : uint8_t {
    UnverifiedMissingData = 0,
    StaleData             = 1,
    Verified              = 2
};

enum class ChartGpuState : uint8_t {
    AutomatedP8   = 0,
    MapplotP05    = 1,
    InteractiveP0 = 2
};

enum class DisplayBacklightState : uint8_t {
    DimWatchkeeping = 0,
    AlertFullBright = 1
};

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

enum class AlarmSensorSource : uint8_t {
    None           = 0,
    BilgeHighWater = 1,
    AnchorDrag     = 2,
    LowBatteryDc   = 3,
    ShallowDepth   = 4,
    HazardOrAccess = 5
};

enum class FridgeCoolingMode : uint8_t {
    IdleOrOff = 0,
    Eco45W    = 1,
    Max60W    = 2
};

enum class WaterBatchMode : uint8_t {
    TwoCubby60LRec       = 0,
    OneCubby30LCompact   = 1,
    MainTankNoCubbyAvoid = 2
};

enum CommonBoatIotBit : uint8_t {
    IotBilgeOrPump   = 1u << 0,
    IotBatteryMon    = 1u << 1,
    IotAnchorFence   = 1u << 2,
    IotCabinTempRh   = 1u << 3,
    IotHatchContact  = 1u << 4,
    IotTankLevel     = 1u << 5
};

struct alignas(8) MarineModeConfig {
    uint8_t  allow_nmea0183_out             = 0;
    uint8_t  allow_nmea2000_tx_pgn          = 0;
    uint8_t  allow_pypilot_steering         = 0;
    uint8_t  steering_state                 = static_cast<uint8_t>(SteeringState::StandbyAtBoot);
    uint8_t  send_initial_state_on_boot     = 0;
    uint8_t  allow_rem_actuation            = 0;
    uint8_t  allow_unauth_mqtt_cmd          = 0;
    uint8_t  low_power_watch_mode           = 0;
    uint8_t  optional_alarm_sensor_on       = 0;
    uint8_t  alarm_sensor_source            = static_cast<uint8_t>(AlarmSensorSource::None);
    uint8_t  alarm_sensor_verified_ok       = 0;
    uint8_t  wol_enabled                    = 1;
    uint8_t  scheduled_wol_enabled          = 1;
    uint8_t  scheduled_wake_due             = 0;
    uint8_t  monitor_dim_when_idle          = 1;
    uint8_t  monitor_5v_buck_dedicated      = 1;
    uint8_t  monitor_touch_enabled          = 1;
    uint8_t  monitor_touch_locked           = 0;
    uint8_t  speaker_5v_buck_dedicated      = 1;
    uint8_t  cubie_weatherproof_ip65        = 1;
    uint8_t  ble_epaper_75_enabled          = 0;
    uint8_t  external_power_receiving       = 0;
    uint8_t  mapplot_require_dock_pwr       = 1;
    uint8_t  qsv_hw_decode_required         = 1;
    uint8_t  windvane_active                = 0;
    uint8_t  windvane_wake_on_signal        = 1;
    uint8_t  ais_or_msi_signal_active       = 0;
    uint8_t  tide_status                    = static_cast<uint8_t>(TideVerificationStatus::UnverifiedMissingData);
    uint8_t  wgs84_datum_ok                 = 1;
    uint8_t  imu_calibrated_ok              = 0;
    uint8_t  gpu_power_cap_enforced         = 1;
    uint8_t  outdoor_24ghz_radar_on         = 0;
    uint8_t  chart_sync_on_dock_web         = 1;
    uint8_t  chart_stale_warning_active     = 0;
    uint8_t  battery_telemetry_stale_flag   = 1;
    uint8_t  freezer_65l_enabled            = 1;
    uint8_t  fridge_cooling_mode            = static_cast<uint8_t>(FridgeCoolingMode::Eco45W);
    uint8_t  fridge_batt_prot_level         = 2;
    uint8_t  fridge_telemetry_stale_flag    = 1;
    uint8_t  iot_common_sensor_mask         = 0;
    uint8_t  iot_telemetry_stale_flag       = 1;
    uint8_t  windvane_qty2_spares_ordered   = 1;
    uint8_t  allow_p0_consolidation_offgrid   = 0;
    uint8_t  vhf_dsc_opto_nmea_on           = 1;
    uint8_t  single_v4l_mf_hf_on            = 1;
    uint8_t  provisioning_ai_enabled        = 1;
    uint8_t  provisioning_buffer_pct        = 30;
    uint8_t  tropical_climate_flag          = 0;
    uint8_t  seawater_galley_conserve_on    = 1;
    uint8_t  provisioning_galley_prep_ok    = 0;
    uint8_t  crew_count                     = 2;
    uint8_t  watermaker_12v_direct_enabled  = 0;
    uint8_t  watermaker_active              = 0;
    uint8_t  freezer_inhibit_during_ro      = 1;
    uint8_t  freezer_compressor_running     = 0;
    uint8_t  tank_taste_filter_installed    = 1;
    uint8_t  water_batch_mode               = static_cast<uint8_t>(WaterBatchMode::TwoCubby60LRec);
    uint8_t  chubby_apollo_count            = 2;
    uint8_t  cubie_a7s_companion_on         = 0;
    uint8_t  cubie_a7s_shared_win_box       = 0;
    uint8_t  eth1_segregated_subnet_on      = 1;
    uint8_t  nvme_pcie21_usb3_audited_ok    = 0;
    uint8_t  batched_nvme_telemetry_on      = 1;
    uint8_t  powered_fridge_enabled         = 0; // Unpowered 0 W coolbox used for Day 1 & Day 2+ defrost
    uint8_t  coolbox_unpowered_0w           = 1;
    uint8_t  coolbox_day2_defrost_active    = 0;
    uint8_t  chubby1_warm_ready             = 0;
    uint8_t  chubby1_manual_foot_pump_on    = 1;
    uint8_t  cabin_only_display_and_ip20    = 1;
    uint8_t  cubie_docked_audio_offload_on  = 0;
    uint8_t  crew_audio_alert_enabled       = 1;
    uint8_t  crew_alert_active              = 0;
    uint16_t planned_passage_days           = 5;
    uint16_t chart_max_age_days             = 30;
    uint16_t battery_nominal_ah             = 280;
    float    fridge_temp_c                  = 5.5f;
    float    fridge_target_c                = 5.5f;
    float    fridge_pre_ro_saved_target_c   = 5.5f;
    float    fridge_power_watts_est         = 0.0f;
    float    freezer_65l_temp_c             = -18.0f;
    float    freezer_65l_target_c           = -18.0f;
    float    chubby1_seawater_temp_c        = 18.0f;
    float    chubby2_fresh_fill_pct         = 100.0f;
    float    chubby1_seawater_fill_pct      = 0.0f;
    uint32_t battery_sample_age_sec         = 0;
    uint32_t fridge_sample_age_sec          = 0;
    uint32_t iot_sample_age_sec             = 0;
    uint64_t battery_reported_epoch_sec     = 0;
    uint64_t fridge_reported_epoch_sec      = 0;
    uint64_t iot_reported_epoch_sec         = 0;
    GpuProfile gpu_profile                  = GpuProfile::Rtx3050_6Gb_70W_Rec;
    VesselMotionState     motion_state       = VesselMotionState::Docked;
    MainAiPowerState      main_ai_state      = MainAiPowerState::AwakeActive;
    ChartGpuState         gpu_state          = ChartGpuState::AutomatedP8;
    DisplayBacklightState backlight_state    = DisplayBacklightState::DimWatchkeeping;
    uint8_t               pad1[3]{};
    std::array<uint8_t, 6> main_ai_mac{};
    uint8_t               pad2[2]{};
    std::array<char, 32> primary_gnss_model{"TOPGNSS_GN-803G"};
    std::array<char, 32> watch_node_model{"Radxa_Cubie_A5E_2G_Piccolo2go"};
    std::array<char, 32> watch_case_model{"Custom_IP65_IP67_Marine_Box"};
    std::array<char, 32> battery_bank_model{"Fogstar_Drift_12V_280Ah"};
    std::array<char, 32> monitor_model{"HTNZIR_HD156_15.6_Touch"};
    std::array<char, 32> dac_model{"JCALLY_JM6_Pro_CX31993"};
    std::array<char, 32> speaker_model{"Creative_Pebble_V2_35mm"};
    std::array<char, 32> secondary_epaper_model{"Gicisky_7.5_BLE_EPaper"};
    std::array<char, 32> windvane_model{"Hebridean_316L_LaserCut"};
    std::array<char, 32> sonar_sensor_model{"DFRobot_SEN0599_IP68"};
    std::array<char, 32> fridge_cooler_model{"Unpowered_Coolbox_0W_Defrost"};
    std::array<char, 32> primary_vhf_dsc_model{"Standard_Horizon_GX1400GPS_E"};
};
static_assert(sizeof(MarineModeConfig) == 512);
static_assert(offsetof(MarineModeConfig, freezer_65l_temp_c) == 104);
static_assert(offsetof(MarineModeConfig, freezer_65l_target_c) == 108);
static_assert(offsetof(MarineModeConfig, gpu_profile) == 148);

inline bool can_allow_cubie_docked_audio(const MarineModeConfig& cfg) noexcept {
    return (cfg.cubie_docked_audio_offload_on != 0) &&
           (cfg.motion_state == VesselMotionState::Docked) &&
           (cfg.watermaker_active == 0) &&
           (cfg.crew_alert_active == 0);
}

inline bool should_sound_crew_alert(const MarineModeConfig& cfg) noexcept {
    return (cfg.crew_audio_alert_enabled != 0) && (cfg.crew_alert_active != 0);
}

inline bool should_purify_chubby1_to_chubby2(const MarineModeConfig& cfg, float optimal_temp_c = 18.0f) noexcept {
    const bool warm_ready = (cfg.chubby1_warm_ready != 0) || (cfg.chubby1_seawater_temp_c >= optimal_temp_c);
    const bool half_empty = (cfg.chubby2_fresh_fill_pct <= 50.0f);
    return (cfg.watermaker_active == 0) && (warm_ready || half_empty);
}

} // namespace ax::capsule::marine::final_spec
