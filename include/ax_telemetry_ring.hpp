#pragma once

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>

namespace ax::telemetry {

struct alignas(64) AxTelemetryFrame {
    uint64_t monotonic_ns = 0;
    uint32_t tick_seq     = 0;
    uint32_t mode_id      = 0; // 1=ai, 2=coder, 3=av, 4=marine
    uint8_t  payload[112]{};
};
static_assert(sizeof(AxTelemetryFrame) == 128);

// Lock-free Single-Producer Single-Consumer ring (1024 slots default = 128 KiB).
// Zero allocations or syscalls required on the producer thread.
template <size_t Capacity = 1024>
class AxTelemetryRing {
    static_assert(Capacity >= 2 && (Capacity & (Capacity - 1)) == 0, "Capacity must be power of two");

public:
    bool try_push(const AxTelemetryFrame& frame) noexcept {
        const size_t h = head_.load(std::memory_order_relaxed);
        const size_t next = (h + 1) & (Capacity - 1);
        if (next == tail_.load(std::memory_order_acquire)) {
            return false;
        }
        slots_[h] = frame;
        head_.store(next, std::memory_order_release);
        return true;
    }

    bool try_pop(AxTelemetryFrame& out) noexcept {
        const size_t t = tail_.load(std::memory_order_relaxed);
        if (t == head_.load(std::memory_order_acquire)) {
            return false;
        }
        out = slots_[t];
        tail_.store((t + 1) & (Capacity - 1), std::memory_order_release);
        return true;
    }

    bool empty() const noexcept {
        return head_.load(std::memory_order_acquire) == tail_.load(std::memory_order_acquire);
    }

private:
    alignas(64) std::atomic<size_t> head_{0};
    alignas(64) std::atomic<size_t> tail_{0};
    alignas(64) std::array<AxTelemetryFrame, Capacity> slots_{};
};

} // namespace ax::telemetry
