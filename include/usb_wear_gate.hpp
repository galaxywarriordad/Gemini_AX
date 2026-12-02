#pragma once

#include <algorithm>
#include <atomic>
#include <cstdint>
#include <string_view>

namespace ax::storage::usb_gate {

enum class MemoryTier : uint8_t {
    Tier0_WorkingRam = 0, // /run/gemini-ax-ram tmpfs (RAM only)
    Tier1_StmWal     = 1, // episodic.wal + mirrors/caches (Internal SSD / RAM only)
    Tier2_MtmCoalesced = 2, // Coalesced medium-term checkpoints (USB eligible)
    Tier2_LtmEpoch     = 3, // Verified Merkle-DAG epoch blocks (USB eligible)
    Tier2_LtmQuarantine= 4  // Failed golden-gate candidate records (USB eligible)
};

enum class UsbWriteDecision : uint8_t {
    AllowCommit           = 0,
    DenyWrongTierOrOffSsd = 1, // Keep on RAM / internal SSD
    DenyNoMeaningfulDelta = 2, // Skip no-op / sub-threshold write
    DenyRateCooldown      = 3, // Too soon since last USB write
    DenyDailyByteBudget   = 4, // Exceeds daily USB write byte cap
    DenyDailyCommitBudget = 5, // Exceeds daily USB commit count cap
    DenyPreemptedOrPower  = 6  // Preempted by wake/RT or off-grid power guard
};

struct UsbWearPolicy {
    uint64_t min_write_interval_sec = 900;                 // e.g., at least 15 min between USB commits
    uint64_t max_bytes_per_day      = 64ULL * 1024 * 1024; // 64 MB/day cap on USB
    uint32_t max_commits_per_day    = 32;                  // Hard cap on USB mount/write/unmount cycles/day
    float    min_delta_threshold    = 0.02f;               // Minimum change score required unless refreshing
    bool     allow_offgrid_writes   = true;                // Set false when battery SoC/power is constrained
};

struct UsbWearLedger {
    uint64_t window_start_sec     = 0;
    uint64_t last_write_sec       = 0;
    uint64_t bytes_written_today  = 0;
    uint32_t commits_today        = 0;
};

struct WriteRequest {
    MemoryTier tier           = MemoryTier::Tier1_StmWal;
    uint64_t   now_sec        = 0;
    uint64_t   payload_bytes  = 0;
    float      delta_score    = 0.0f; // 0.0 = identical, 1.0 = major state/rule change
    bool       is_periodic_refresh = false; // True only during scheduled multi-year retention scrub
    bool       power_budget_ok     = true;  // False if off-grid battery/solar budget is tight
    bool       wake_preempted      = false; // True if g_wake_requested or RT/DAC preemption active
};

constexpr bool is_usb_eligible_tier(MemoryTier t) noexcept {
    return t == MemoryTier::Tier2_MtmCoalesced ||
           t == MemoryTier::Tier2_LtmEpoch ||
           t == MemoryTier::Tier2_LtmQuarantine;
}

inline UsbWriteDecision evaluate_usb_write(
    const WriteRequest& req,
    const UsbWearPolicy& policy,
    UsbWearLedger& ledger) noexcept
{
    // 1. WHERE: Only MTM and LTM may ever be written to USB; STM/RAM/SSD stay off USB.
    if (!is_usb_eligible_tier(req.tier)) {
        return UsbWriteDecision::DenyWrongTierOrOffSsd;
    }

    // 2. Real-time preemption & power discipline
    if (req.wake_preempted || !req.power_budget_ok ||
        (!policy.allow_offgrid_writes && !req.power_budget_ok)) {
        return UsbWriteDecision::DenyPreemptedOrPower;
    }

    // 3. HOW OFTEN (Delta gate): Skip trivial/no-op writes unless refreshing aged NAND
    if (!req.is_periodic_refresh && req.delta_score < policy.min_delta_threshold) {
        return UsbWriteDecision::DenyNoMeaningfulDelta;
    }

    // Roll 24-hour (86,400 s) budget window if elapsed
    constexpr uint64_t DAY_SEC = 86'400ULL;
    if (ledger.window_start_sec == 0 || (req.now_sec >= ledger.window_start_sec + DAY_SEC)) {
        ledger.window_start_sec    = req.now_sec;
        ledger.bytes_written_today = 0;
        ledger.commits_today       = 0;
    }

    // 4. HOW OFTEN (Cooldown, commit count, and byte budget)
    if (ledger.last_write_sec != 0 &&
        (req.now_sec < ledger.last_write_sec + policy.min_write_interval_sec)) {
        return UsbWriteDecision::DenyRateCooldown;
    }

    if (ledger.commits_today >= policy.max_commits_per_day) {
        return UsbWriteDecision::DenyDailyCommitBudget;
    }

    if (ledger.bytes_written_today + req.payload_bytes > policy.max_bytes_per_day) {
        return UsbWriteDecision::DenyDailyByteBudget;
    }

    return UsbWriteDecision::AllowCommit;
}

inline void record_usb_commit(UsbWearLedger& ledger, uint64_t now_sec, uint64_t payload_bytes) noexcept {
    ledger.last_write_sec = now_sec;
    ledger.bytes_written_today += payload_bytes;
    ledger.commits_today += 1;
}

// RAII scope helper: remounts /mnt/ax-ltm rw on entry (if allowed) and restores ro on exit.
class ScopedUsbRemountRw {
public:
    using RemountFn = bool(*)(bool rw);

    ScopedUsbRemountRw(bool allowed, RemountFn remount_fn) noexcept
        : active_(allowed && remount_fn != nullptr), remount_fn_(remount_fn) {
        if (active_) {
            active_ = remount_fn_(true);
        }
    }

    ~ScopedUsbRemountRw() noexcept {
        if (active_ && remount_fn_) {
            remount_fn_(false); // Always return to read-only
        }
    }

    ScopedUsbRemountRw(const ScopedUsbRemountRw&) = delete;
    ScopedUsbRemountRw& operator=(const ScopedUsbRemountRw&) = delete;

    explicit operator bool() const noexcept { return active_; }

private:
    bool active_ = false;
    RemountFn remount_fn_ = nullptr;
};

} // namespace ax::storage::usb_gate
