# Gemini_AX Placement Map & Repository Boundary Specification (`v5.68`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Version:** `v5.68`

## 1. Repository Placement Rules

* **`Gemini_AX` (Parent Repository) & `marine/` (`Marine_AX` Child Layer):** Houses the `Gemini_AX` (`ax.mode=ai`, `1:1:4`) architecture, `AxTelemetryRing` (`1024 × 128 B = 128 KiB` SPSC in `mlock()` `tmpfs`), `< 1 ms` `epoll()` wake preemption (`g_wake_requested`), `HKDF-SHA256` + `LockedSecretBuffer` (`mlock()` + `OPENSSL_cleanse()`) vault, `<= 512 MB` (`<= 524,288 KB`) `toram` `EROFS` budget check, and the `Marine_AX` (`Mode 4` / `2:3:1` + `Radxa Cubie A5E` `Piccolo-2go`) `v5.68` specification.
* **`ax-sdk` (Shared Core & Telemetry Schemas):** Consumes dependency-free C++20 telemetry rings and `MarineModeConfig` / safety headers so modes (`ai`, `coder`, `av`, `marine`) share read-only telemetry buckets without dragging in `libcurl`, OpenSSL, OAuth, or CUDA.
* **`Piccolo-AX` (`x86_64` Bare-Metal Appliance):** Hosts the opt-in `BR2_PACKAGE_GEMINI_AX` package (`default n` in console/audio builds), Limine `ax.mode=ai` boot entry, `Tier 0–3` memory & `K01piccolo-sync` WAL flush (`sync` before `S3`), and `<= 512 MB` `EROFS` check on `ASRock Z370` + `Core i5-9600K` (`70W` `RTX 3050 6GB` default marine GPU profile, `GTX 980 Ti` bench/AI support, and `GTX 1660-series` compatibility).
* **`Piccolo-2go` (`aarch64` Handheld & `Radxa Cubie A5E` Watchkeeping):** Stays focused on lean `< 140 MB` `SquashFS zstd` / `1:2:1` handhelds and headless `Cubie A5E` (`A527/T527`, `IP65/IP67` enclosure, `256 GB` `SK hynix BC711` NVMe) marine watchkeeping (`~9–11.5 W`), sending read-only digests over `eth0` (`10.42.0.2 <-> 10.42.0.1`) rather than running heavy AI consolidation on the `2 GB` watchkeeping node.
* **Excluded From AI Runtime / OAuth / Network Code (`FLAC_AX`, `piccolo-ax-desktop`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`):** Keep `Core 0` (`SCHED_FIFO 80` / `/run/lock/ax-dac.lock` `ScopedDacLock`), desktop workbench apps, and emulators free of AI runtime, OAuth, and network dependencies.

## 2. File Placement Map

* `include/ax_telemetry_ring.hpp` — `128 B` `AxTelemetryFrame` and lock-free SPSC `AxTelemetryRing<Capacity>`.
* `src/ax_vault_crypto.hpp` — `LockedSecretBuffer` (`mlock()` + `OPENSSL_cleanse()`) and `derive_hkdf_sha256_vault_key()` bound to `/mnt/ax-ltm` USB serial + `vault.salt`.
* `marine/include/capsule_marine_final_spec.hpp` — `512`-byte `MarineModeConfig` (`static_assert(sizeof(MarineModeConfig) == 512)`) and read-only safety/desalination/audio predicates.
* `marine/docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md` — Authoritative `v5.68` vessel specification.
* `marine/docs/marine/pre-sail-commissioning-checklist-v5_68.md` — Pre-departure and sea-trial sign-off checklist.
* `marine/watchkeeping/cubie_a5e_watchkeeping.md` — `Radxa Cubie A5E` (`A527/T527`) headless watchkeeping and `eth0` link rules.
