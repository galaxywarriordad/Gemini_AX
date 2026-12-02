# Reference: Core `Gemini_AX` AI Architecture (`v5.68`)

See `marine/docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md` for full system context.

- **Topology:** `Mode 1` (`ax.mode=ai`, `BR2_PACKAGE_GEMINI_AX` `default n` outside AI mode) uses `1:1:4` on `Intel Core i5-9600K` (`Core 0` `isolcpus` `SCHED_FIFO 80` `100 Hz` `AxTelemetryRing` SPSC `1024 × 128 B = 128 KiB` in `mlock()` `tmpfs` + `< 1 ms` `epoll()` wake `g_wake_requested` + `UHD 630` KMS/DRM TUI; `Core 1` IRQs/TLS/OAuth/REST/Drive/Sheets; `Cores 2–5` `<= 1024`-vector `2x` micro-batches, interruptible sleep consolidation `>= 300 s`, and REM counterfactual replay).
- **Memory, Wear-Aware USB Policy & Vault Hardening:**
  - `Tier 0` (`4 GB` `tmpfs` `/run/gemini-ax-ram/`) holds working state, caches, and mirrors in RAM.
  - `Tier 1` (`AX_STM` `CRC32C` `episodic.wal`, active buffers, and non-MTM/non-LTM state) stays on RAM and the internal SSD (`Samsung 970 PRO` NVMe) rather than flushing raw STM writes onto the USB stick.
  - `Tier 2` (`128 GB` USB `AX_MTM` coalesced checkpoints + `AX_LTM` `ext4 + metadata_csum` Merkle-DAG epochs, `65,536` entry cap, `decay_ebbinghaus()`, `50`-vector golden gate, `quarantine/`, and USB-serial-bound `HKDF-SHA256` / `AES-256-GCM` vault using `LockedSecretBuffer` with `mlock()` + `OPENSSL_cleanse()`) is the sole USB read/write boundary, guarded by delta gating, cooldowns, daily byte/commit budgets, and scoped `rw` -> commit -> `ro` remounts to extend USB lifespan.
  - `Tier 3` (`/Piccolo-AX/` & `appDataFolder` Drive/Sheets) provides off-site backups and telemetry ledgers, with a `<= 512 MB` (`<= 524,288 KB`) `toram` `EROFS` budget check.
- **Safety:** REM replay (`ProvenanceFlags::FromRemDream` / `AdvisoryOnly = 1`) and curiosity hypotheses (`max 256`, `advisory_only = 1`) never actuate hardware; off-grid `P0` consolidation is blocked unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.
