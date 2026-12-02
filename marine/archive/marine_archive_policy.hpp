#pragma once

#include <cstdint>

namespace ax::capsule::marine::archive {

struct ArchiveRecoveryRequest {
    bool docked = false;
    bool power_available = false;       // e.g., external_power_receiving != 0 or sufficient power budget
    bool explicit_user_request = false;
    bool explicit_ai_request = false;
};

constexpr bool can_run_archive_or_recovery(const ArchiveRecoveryRequest& req) noexcept {
    const bool dock_and_power_ok = req.docked && req.power_available;
    const bool explicitly_requested = req.explicit_user_request || req.explicit_ai_request;
    return dock_and_power_ok || explicitly_requested;
}

} // namespace ax::capsule::marine::archive
