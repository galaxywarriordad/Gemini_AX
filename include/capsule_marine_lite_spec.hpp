#pragma once

#include <array>
#include <cmath>
#include <cstdint>

namespace ax::capsule::marine::lite_spec {

enum class PrimaryComputeCpu : uint8_t {
  IntelCoreI5_7500_Primary = 0,
  IntelCoreI5_8600K_Alt     = 1,
  IntelCoreI5_9600K_Alt     = 2
};

enum class StarlinkActivationPolicy : uint8_t {
  OnDemandOnly_OffByDefault = 0,
  Disabled                  = 1
};

enum class VesselMotionState : uint8_t {
  Docked   = 0,
  Anchored = 1,
  Underway = 2
};

enum class ZeroBootMode : uint8_t {
  MarineTransitDualMonitor = 0,
  DockedMode3CleanP2Go     = 1
};

enum class Monitor2TransitView : uint8_t {
  Mode1ExclusiveAisCatcher = 0,
  Mode2InstAisRadarWeather = 1,
  TransitSingleAppMovies   = 2,
  TransitSingleAppMusic    = 3
};

enum class DockedMode3SubView : uint8_t {
  Docked3AP2GoAndGenXEngines = 0,
  Docked3BCleanAudioVideo    = 1,
  Docked3CCleanLightDesktop  = 2
};

enum class CabinSpeakerProfile : uint8_t {
  Tier1_JblCharge6_FwdCentralSpace = 0,
  Tier2_SonyUltField3_MustSecure   = 1,
  Tier3_SonyPairOfXps_Used25Each   = 2,
  Tier4_CreativePebbleV2_Glued     = 3
};

enum class AlertPriorityTier : uint8_t {
  None               = 0,
  AdvisoryWeatherMsi = 1,
  WatchZoneCaution   = 2,
  CollisionCpaOrIoT  = 3,
  DistressDscMayday  = 4
};

enum Docked3AEngineMask : uint8_t {
  EngineP2GoCore   = 1u << 0,
  EngineRmg        = 1u << 1,
  EngineBlastEm    = 1u << 2,
  EngineCannonball = 1u << 3,
  EngineEDuke32    = 1u << 4,
  EngineFrontier   = 1u << 5,
  EngineFlycast    = 1u << 6
};

constexpr uint8_t kDefaultDocked3AEngineMask =
    EngineP2GoCore | EngineRmg | EngineBlastEm | EngineCannonball |
    EngineEDuke32 | EngineFrontier | EngineFlycast;

enum class SteeringState : uint8_t {
  StandbyAtBoot = 0,
  Disarmed      = 1,
  Armed         = 2
};

enum class WaterBatchMode : uint8_t {
  TwoCubby60LRec       = 0,
  OneCubby30LCompact   = 1,
  MainTankNoCubbyAvoid = 2
};

struct alignas(8) MarineLiteConfig {
  uint8_t one_way_udp_ais_enabled      = 1;
  uint8_t dual_monitor_active_transit  = 1;
  uint8_t untiled_single_focus_docked  = 1;
  uint8_t zero_clean_p2go_when_docked  = 1;
  uint8_t games_locked_in_transit      = 1;
  uint8_t docked_3a_engine_mask        = kDefaultDocked3AEngineMask;
  uint8_t monitor_dim_when_idle        = 1;
  uint8_t separate_5v_buck_rails_count = 3;
  uint8_t logic_3v3_strict_boundary    = 1;
  uint8_t cubie_microsd_empty_active   = 1;
  uint8_t cubie_wifi_rfkill_offshore   = 1;
  uint8_t vhf_dsc_opto_nmea_on         = 1;
  uint8_t single_v4l_mf_hf_on          = 1;
  uint8_t windvane_active              = 0;
  uint8_t allow_pypilot_steering       = 0;
  uint8_t steering_state               = static_cast<uint8_t>(SteeringState::StandbyAtBoot);
  uint8_t wgs84_datum_ok               = 1;
  uint8_t alpicool_ge50_enabled        = 0;
  uint8_t ge50_inhibit_during_ro       = 1;
  uint8_t watermaker_active            = 0;
  uint8_t tank_taste_filter_installed  = 1;
  uint8_t water_batch_mode             = static_cast<uint8_t>(WaterBatchMode::TwoCubby60LRec);
  uint8_t chubby_apollo_count          = 2;
  uint8_t provisioning_buffer_pct      = 30;
  uint8_t tropical_climate_flag        = 0;
  uint8_t crew_count                   = 2;
  uint8_t udp_stream_stale_flag        = 0;
  uint8_t ocharts_home_region_licensed = 1;
  uint16_t planned_passage_days        = 5;
  uint16_t chart_max_age_days          = 30;
  uint16_t battery_nominal_ah          = 280;
  uint16_t udp_ais_max_age_sec         = 600;
  VesselMotionState motion_state       = VesselMotionState::Docked;
  ZeroBootMode zero_boot_mode          = ZeroBootMode::DockedMode3CleanP2Go;
  Monitor2TransitView mon2_transit     = Monitor2TransitView::Mode1ExclusiveAisCatcher;
  DockedMode3SubView docked3_view      = DockedMode3SubView::Docked3AP2GoAndGenXEngines;
  AlertPriorityTier active_alert_tier  = AlertPriorityTier::None;
  CabinSpeakerProfile speaker_profile  = CabinSpeakerProfile::Tier1_JblCharge6_FwdCentralSpace;
  PrimaryComputeCpu primary_cpu        = PrimaryComputeCpu::IntelCoreI5_7500_Primary;
  uint8_t starlink_always_on_forbidden = 1;
  uint8_t starlink_active_requested    = 0;
  uint8_t stepup_high_eff_enforced     = 1;
  uint8_t ocharts_purchased_regions    = 1;
  uint8_t pad1[1]{};
};
static_assert(sizeof(MarineLiteConfig) == 48);

inline bool can_energize_starlink(const MarineLiteConfig& cfg) noexcept {
  return (cfg.starlink_always_on_forbidden != 0) &&
         (cfg.starlink_active_requested != 0) &&
         (cfg.stepup_high_eff_enforced != 0);
}

inline uint32_t compute_buffered_crew_days(const MarineLiteConfig& cfg) noexcept {
  const uint32_t base = static_cast<uint32_t>(cfg.crew_count) *
                        static_cast<uint32_t>(cfg.planned_passage_days);
  const uint8_t buf = (cfg.provisioning_buffer_pct < 25u) ? 25u : cfg.provisioning_buffer_pct;
  return static_cast<uint32_t>(
      std::ceil(static_cast<double>(base) * (1.0 + (static_cast<double>(buf) / 100.0))));
}

inline float compute_required_water_litres(const MarineLiteConfig& cfg) noexcept {
  const float daily = (cfg.tropical_climate_flag != 0u) ? 3.5f : 3.0f;
  return static_cast<float>(compute_buffered_crew_days(cfg)) * daily;
}

} // namespace ax::capsule::marine::lite_spec
