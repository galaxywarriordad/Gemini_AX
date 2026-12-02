# Gemini_AX Placement Map & Repository Boundary Specification (`v5.68`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Version:** `v5.68`

## 1. Repository Placement Rules

* **Gemini_AX (Parent Repository) & `marine/` (`Marine_AX` Child Layer):** Houses the `Gemini_AX` (`ax.mode=ai`, `1:1:4`) architecture, `AxTelemetryRing` (`1024 × 128 B = 128 KiB` SPSC in `mlock()` `tmpfs`), `< 1 ms` `epoll()` wake preemption (`g_wake_requested`), `HKDF-SHA256` + `LockedSecretBuffer` (`mlock()` + `OPENSSL_cleanse()`) vault, `<= 512 MB` (`<= 524,288 KB`) `toram` `EROFS` budget check, and the `Marine_AX` (`Mode 4` / `2:3:1` + `Radxa Cubie A5E` `Piccolo-2go`) `v5.68` specification.
* **Memory Sorting Cadence, USB Wear Gating & Pre-Power-Down Transfer:** High-frequency working state (`Tier 0` `tmpfs`) and `AX_STM` (`Tier 1` `episodic.wal`, active buffers, and non-MTM/non-LTM state) stay on RAM and the internal SSD (`Samsung 970 PRO` NVMe) rather than spilling raw STM writes onto the USB stick. Memory layers sort/coalesce (`STM -> MTM / LTM`) and transfer verified updates to the USB stick (`Tier 2` `AX_MTM` checkpoints and `AX_LTM` Merkle-DAG epochs) **every 6–12 hours** and **before any potential power down or suspend**, governed by `usb_wear_gate.hpp` (meaningful delta check, cooldowns, daily byte/commit caps, `< 1 ms` wake preemption, off-grid power guards, and brief `rw` -> `write`/`fsync`/`rename` -> `ro` remounts).
* **`marine/archive/` (`Marine_AX Archive` Layer):** Coordinates backup and recovery snapshots between the **Radxa Cubie A5E** (`256 GB` `SK hynix BC711` NVMe inside an `IP65/IP67` enclosure) as a backup and recovery archive and **`Gemini_AX`** as Cubie's failsafe backup. Automatic archive and recovery operations run when the vessel is **docked** (`VesselMotionState::Docked`) **and powered** (`external_power_receiving != 0` / sufficient power headroom), unless **explicitly requested by the user or the AI** (subject to existing safety, advisory-only, and real-time preemption guards).
* **`ax-sdk` (Shared Core & Telemetry Schemas):** Consumes dependency-free C++20 telemetry rings and `MarineModeConfig` / safety headers so modes (`ai`, `coder`, `av`, `marine`) share read-only telemetry buckets without dragging in `libcurl`, `OpenSSL`, OAuth, or CUDA.
* **`Piccolo-AX` (`x86_64` Bare-Metal Appliance):** Hosts the opt-in `BR2_PACKAGE_GEMINI_AX` package (`default n` outside AI mode), `Limine` `ax.mode=ai` boot entry, `Tier 0–3` memory & `K01piccolo-sync` / `S10piccolo-sync` pre-power-down / pre-S3 persistence (`sync` before `S3` and 6–12h / shutdown MTM/LTM transfer), and `<= 512 MB` `EROFS` check on `ASRock Z370` + `Core i5-9600K` (`70W` `RTX 3050 6GB` default marine GPU profile, `GTX 980 Ti` bench/AI support, and `GTX 1660-series` compatibility).
* **`Piccolo-2go` (`aarch64` Handheld & `Radxa Cubie A5E` Watchkeeping):** Stays focused on lean `< 140 MB` `SquashFS zstd` / `1:2:1` handhelds and headless `Cubie A5E` (`A527/T527`, `IP65/IP67` enclosure, `256 GB` `SK hynix BC711` NVMe) marine watchkeeping (`~9–11.5 W`), sending read-only digests over `eth0` (`10.42.0.2 <-> 10.42.0.1`) and serving as a backup/recovery archive when docked + powered (or explicitly requested) rather than running heavy AI consolidation on the `2 GB` watchkeeping node.
* **Excluded From AI Runtime / OAuth / Network Code (`FLAC_AX`, `piccolo-ax-desktop`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`):** Keep `Core 0` (`SCHED_FIFO 80` / `/run/lock/ax-dac.lock` `ScopedDacLock`), desktop workbench apps, and emulators free of AI runtime, OAuth, and network dependencies.

## 2. File Placement Map

* `include/ax_telemetry_ring.hpp` — `128 B` `AxTelemetryFrame` and lock-free SPSC `AxTelemetryRing<Capacity>`.
* `include/usb_wear_gate.hpp` — Wear-aware `Tier 2` (`AX_MTM` / `AX_LTM`) write policy, delta/rate/byte/commit gating, and scoped `rw` -> commit -> `ro` remount guard.
* `src/ax_vault_crypto.hpp` — `LockedSecretBuffer` (`mlock()` + `OPENSSL_cleanse()`) and `derive_hkdf_sha256_vault_key()` bound to `/mnt/ax-ltm` USB serial + `vault.salt`.
* `marine/include/capsule_marine_final_spec.hpp` — `512`-byte `MarineModeConfig` (`static_assert(sizeof(MarineModeConfig) == 512)`) and read-only safety/desalination/audio predicates.
* `marine/archive/marine_archive_policy.hpp` — `ArchiveRecoveryRequest` and `can_run_archive_or_recovery()` enforcing the `Docked` + powered default with explicit user/AI override.
* `marine/archive/README.md` — `Marine_AX Archive` overview, execution gate, and bidirectional `Cubie A5E` <-> `Gemini_AX` backup/recovery rules.
* `marine/docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md` — Authoritative `v5.68` vessel specification.
* `marine/docs/marine/pre-sail-commissioning-checklist-v5_68.md` — Pre-departure and sea-trial sign-off checklist.
* `marine/watchkeeping/cubie_a5e_watchkeeping.md` — `Radxa Cubie A5E` (`A527/T527`) headless watchkeeping and `eth0` link rules.
