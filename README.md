# 🧠⚓ `Gemini_AX` (with `Marine_AX` Child Layer) — Canonical `v5.68` README

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Version:** `v5.68`  
**License:** GNU General Public License v3.0 (`GPL-3.0`)

`Gemini_AX` is the bare-metal deterministic AI appliance and consolidation layer (`ax.mode=ai`, `1:1:4` physical core isolation) for **The Silicon Preservation Society (`[AX]`)**, with **`Marine_AX`** structured under `marine/` as its child layer (`Mode 4` / `ax.mode=marine`, `2:3:1` physical core isolation + headless `Piccolo-2go` Marine watchkeeping on the **Radxa Cubie A5E**) for **26–40 ft cruising yachts** (`Bavaria 38 Cruiser`, `Jeanneau Sun Odyssey 35`, `Moody 35`, `Dufour 375 Grand Large`, `Contessa 32`, `Westsail 32`, and `Valiant 40`).

---

## 1. 🧭 Core Architecture & Design Ethos

* **⚖️ Pound-for-Pound Value, Safety & Determinism:** Rather than paying luxury marine markups for closed black boxes or leaving power-hungry compute running idle, this design matches hardware to real-world boat limits, preserves proven `[AX]` hardware, enforces strict safety/power locks, and keeps execution deterministic.
* **🖥️ Dual-Node Watchkeeping & Compute Split:**
  * **📡 Always-On Watchkeeping Sentinel (`Radxa Cubie A5E` `A5E 2GB-A527`):** Runs **`Piccolo-2go` Marine** (`< 140 MB` read-only `SquashFS zstd` + `1024 MB` `LZ4 ZRAM` + `/dev/watchdog`) with a screwed-down `256 GB` `SK hynix BC711` `M.2 2230` NVMe inside a custom `IP65/IP67` marine container (`~£12–£22` enclosure/glands/standoffs) with bottom glands and `100–150 mm` drip loops. Draws `~9–11.5 W` sleep-gated (`microSD` empty; `microSD > NVMe > eMMC` boot priority; `40-pin` GPIO `3.3V` logic / `3.63V` max; `Wi-Fi 6` `rfkill`-blocked offshore; `eth0` `10.42.0.2 <-> 10.42.0.1` for `102B` WoL + `40B` `WakeSync` + `AX_READY` + read-only watchkeeping digests; `eth1` on a segregated subnet) and stays **strictly headless off-dock**.
  * **⚙️ Main Workstation (`ASRock Z370` + `Intel Core i5-9600K`, `6C/6T`, `32 GB` DDR4-3600):** Rests in `S3` sleep (`~2.5 W`) when not needed or runs in `1:1:4` (`Mode 1` AI) or `2:3:1` (`Mode 4` Marine & other modes) with `Intel UHD 630` KMS/DRM + `QSV` (`mpv --hwdec=qsv`) and a **`70W` `RTX 3050 6GB`** default marine GPU profile (most power efficient) (`GpuProfile::Rtx3050_6Gb_70W_Rec`, slot-powered on standard `70W` SKUs). - these are also supported but use more power **`GTX 980 Ti`** (bench/AI support; `5.00 GiB` prune trigger / `5.50 GiB` VRAM ceiling / `<= 128 MiB` BAR1 staging) and **`GTX 1660-series`** (next best for power efficiency) supported across the `[AX]` stack.
* **🏠 Indoor-Only vs. Weatherproof Boundaries:** `15.6"` `HTNZIR HD156` touch displays, `Victron Energy SmartSolar MPPT 100/30` (`30A`, `100V` PV max, `12/24V`, `440W` nominal `12V` PV rating, `35A` max PV short-circuit current, Bluetooth), and conformal-coated `IP20` PCBs (`ASRock Z370`, `PICO-BOX X7-ATX-500`, `12.8V -> 5.0V 5A` buck step-downs, and GPUs) are **in-cabin only** and **not designed for outside**.

---

## 2. 🧩 Four-Mode Topology, Memory Tiers & Hardening

* **🧠 `Mode 1` (`ax.mode=ai`, `1:1:4` — Opt-In via `BR2_PACKAGE_GEMINI_AX`, `default n` Outside AI Mode):**
  * **⚡ `Core 0` (`isolcpus`, `SCHED_FIFO` prio `80`):** Zero-syscall, zero-allocation `100 Hz` (`10 ms` `timerfd`) producer pushing `128 B` cache-line-aligned `AxTelemetryFrame` entries into a lock-free SPSC ring (`AxTelemetryRing`, `1024` slots × `128 B` = `128 KiB` in `mlock()`-pinned `tmpfs`) drained by `Core 1`, `< 1 ms` `epoll()` wake preemption (`g_wake_requested` on `/dev/input/event*` or `signalfd` aborting in-flight sleep consolidation and dropping the GPU back to `P8`), and `UHD 630` KMS/DRM TUI.
  * **🌐 `Core 1`:** IRQs (`smp_affinity=2`), TLS 1.3 (`AES-NI`), `mlock()`-protected OAuth 2.0 Device Flow, Gemini REST FSM, and Drive/Sheets sync.
  * **🌙 `Cores 2–5`:** `<= 1024`-vector `2x` micro-batches, interruptible idle sleep consolidation (`>= 300 s` idle compacting `CRC32C` WAL and L2-normalized `FP32` vectors into `AX_LTM` epochs before stepping back to `P8`), and REM counterfactual replay (`ProvenanceFlags::FromRemDream` / `AdvisoryOnly = 1`, zero live hardware actuation). Curiosity queue is capped at `256` entries (`advisory_only = 1`, `Ebbinghaus`-decayed), and off-grid `P0` consolidation is blocked unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.
* **🛠️ `Mode 2` (`ax.mode=coder`, `2:3:1`):** `Core 0` `SCHED_FIFO 80` audio via `/run/lock/ax-dac.lock` (`ScopedDacLock`); `Core 1` `UHD 630` KMS/DRM (`SwapInterval 1`); `Cores 2–4` `Clang`/`Ninja`/`ripgrep`/local LLM triage; `Core 5` `Zigbee`/`ESP32-C3` IoT & `AX_STM` WAL, guarded by `CapsuleSafetyGuard`, allowlists, cooldowns, and a `30 s` `ESP32-C3` watchdog.
* **🎛️ `Mode 3` (`ax.mode=av`, `2:3:1`):** `Core 0` `SCHED_FIFO 80` ALSA `S32_LE` / `DoP` via `/run/lock/ax-dac.lock`; `Core 1` OpenGL 3.3 Core HUD / `Core1UpscaleStage` (`< 64 MB` VRAM); `Cores 2–4` `FullFeatureSynthEngine` (`2.00 ms`), `libFLAC++`/`libopenmpt`, and `[AX]` retro emulators; `Core 5` `MPK Mini MK3` RawMIDI, `MS2130S` V4L2 capture, and `AX_STM` WAL (`requires_separate_xhci_from_dac = true` when `Zigbee` or `R828S` is active).
* **⚓ `Mode 4` (`ax.mode=marine`, `2:3:1` + `Cubie A5E`):** `Core 0` `SCHED_FIFO 80` crew/bridge audio alerts & `FLAC_AX` on `JCALLY JM6 Pro` -> `3.5 mm` AUX to cabin speakers (`/run/lock/ax-dac.lock`); `Core 1` `UHD 630` KMS/DRM (`OpenCPN` / `AvNav`), `QSV` video (`mpv --hwdec=qsv`), status/stale/alert banners (`P05` / `AutomatedP8` off-grid mapplot cap); `Cores 2–4` `Signal K` (`127.0.0.1` + auth + plugin lockdown), NMEA 0183/2000, AIS, DSC, NAVTEX, EGC, `Pypilot` (when windvane inactive & armed), docked provisioning/meal planner, and freezer RO compressor hold; `Core 5` VBUS-isolated touch HID (`HTNZIR HD156`, cabin-only), persistent `udev` aliases, and `AX_STM` WAL (`sync` pre-`S3`).
* **🔐 Four-Tier Storage, Vault Hardening & `512 MB` `EROFS` Gate:**
  * **⚡ `Tier 0`:** `4 GB` DDR4-3600 `tmpfs` (`/run/gemini-ax-ram/`).
  * **📝 `Tier 1`:** `AX_STM` `episodic.wal` (`CRC32C` frames) on internal `Samsung 970 PRO` NVMe by default (`4 GiB f2fs` USB Partition 3 fallback), flushed via `sync` prior to `S3`.
  * **🏛️ `Tier 2`:** `128 GB` `AX_LTM` (`ext4 + metadata_csum`, USB Partition 4) with `65,536` synaptic cap, `decay_ebbinghaus()`, `50`-vector golden regression corpus, `quarantine/`, `AX_MTM` checkpoints, and an `AES-256-GCM` vault using RFC 5869 `HKDF-SHA256` (`EVP_PKEY_HKDF`) bound to `/mnt/ax-ltm` USB parent serial (`/sys/dev/block/<major>:<minor>/../device/serial`), `32-byte` `vault.salt`, and `"piccolo-ax-gemini-oauth-v3.2"`, with secrets stored in `mlock()`-pinned `LockedSecretBuffer` buffers scrubbed via `OPENSSL_cleanse()` and restricted to least-privilege Google Workspace scopes.
  * **☁️ `Tier 3`:** Google Drive (`/Piccolo-AX/` & `appDataFolder`) and Sheets sync.
  * **📏 `EROFS` Ceiling:** Enforces `<= 512 MB` (`<= 524,288 KB`) `toram` `EROFS` image ceiling (`output/images/batocera/boot/batocera`) even when `BR2_PACKAGE_GEMINI_AX=y` is enabled.

---

## 3. 🔋 Power, Solar, Cold Chain, Hydraulics, Provisioning & Wind Steering (`v5.68`)

* **☀️ Battery, Solar & Daily Endurance:** `Fogstar Drift 12V 280Ah` LiFePO4 bank (`12.8V` nominal, `3,584 Wh` nominal / `~2,867 Wh` usable at 80% DoD) paired with `250W–300W` UK solar via `Victron SmartSolar MPPT 100/30` (`~2.55–3.40 Wh/W/day` spring–autumn effective -> `~638–850 Wh/day` for `250W` and `~765–1,020 Wh/day` for `300W`) and a `30A` alternator DC-to-DC charger (`~384 W` net). Quiet offshore draw is `~560–800 Wh/day` (`~675 Wh/day` typical -> `~3.6–5.1 days` standalone), requiring `~50–90 min/day` of `30A` alternator charging in UK winter/overcast conditions (`~0.45–1.20 Wh/W/day`).
* **❄️ Cold Chain & Provisioning:** Pre-cooled `65 L` portable freezer (`-18.0 °C` target, `240V` AC shore pre-cool `12–24h`, non-vented external insulation, `>= 10–15 cm` vent clearance, `1` lid opening/day, `Eco 45W` mode, `freezer_inhibit_during_ro` during active `12V` RO) paired with a `0 W` unpowered coolbox (Day 1 pre-chilled ashore; Day 2+ evening-to-midday defrost). Potable water budgets `3.0 L/person/day` (`3.5 L` tropical) + `25–30%` buffer (`30%` default) with seawater galley conservation (`seawater_galley_conserve_on = 1`), bananas separated from ethylene-sensitive produce, cardboard stripped ashore, and tins marked in waterproof marker.
* **💧 Direct `12V` RO & Two-Chubby Hydraulics:** `0 W` manual foot pump (`1/2"` seacock, `500 µm` strainer, anti-syphon loop `> 300–450 mm` above heeled waterline, check valve, vented overflow bottle) -> `Chubby 1` (`30 L` warm staging) -> `SEAFLO 51` `12V` boost (`15 LPM`, `10A` breaker `Switch A`) + `10"` `20 µm` & `5 µm` filters + `10 psi` cut-off -> `Pumptec 107SS` (`.105` cam `12V DC`, `800–850 psi`, `950–1,000 psi` relief, `25A` breaker + `30A` relay `Switch B` on a dedicated `10 mm²` / `8 AWG` `35A–40A` circuit) -> `2.5" × 21"` `1,000 psi` FRP + `Dow FilmTec SW30-2521` -> `HM Digital DM-2` TDS + `LZM-6T` flowmeter -> `Chubby 2` (`30 L`, `0 bar` vented fill, `0.3–1.0 bar` floating-dip-tube dispense) -> `10"` post-tank coconut-shell carbon taste filter (`3–5 min` carbon flush; sodium metabisulfite pickling if idle `> 7 days`).
* **📡 Radio, Navigation, `0 W` Windvane (`Qty 2` Spares) & `Pypilot`:** `Standard Horizon GX1400GPS/E` (`Ch 16` + `Ch 70` DSC via optocoupled RS-422 `4800` baud; UK requires `Ofcom` Ship Radio Licence + `RYA SRC`) + single `RTL-SDR Blog V4L` (`R828S`) on a separate MF/HF receive antenna (`>= 2 m` from VHF TX) for `518/490 kHz` NAVTEX (`~270 nm`; French domestic `490 kHz` Niton broadcasts cease `1 January 2027`), BBC Shipping/Inshore forecasts (`198 kHz` LW ended June 2026), MF/HF, and `EGC`; `<= 5000 ms` GNSS (`WGS84` verified), `<= 2000 ms` nav/depth/wind/IMU, `> 600000 ms` AIS stale, `14400 s` (`4 h`) MSI freshness, and persistent `udev` aliases. DIY laser-cut `316L` (`1.4404`) Hebridean windvane (`0 W`, `~£420–£580` build, `600–1000 mm` transom freeboard, sealed American White Oak pendulum + `~450 g` air vane) with `Qty 2` upfront spares (control lines, pendulum/servo blades, pivot bushes/sleeves & pins, brackets/plates, air vanes, quick-release tiller/wheel fittings & shackles) is mutually exclusive with `Pypilot` (`StandbyAtBoot`).
* **💷 Estimated UK Turnkey Cost (`v5.68`, Incl. VAT):** **`~£4,307–£5,654`** (`~£1,823–£2,695` core compute/watchkeeping/radio/power/solar/alternator + `~£2,484–£2,959` watermaker/cold chain/windvane & spares, reusing existing `Z370` / `i5-9600K` workstation hardware).

---

## 4. 🗂️ Repository Boundaries Across Your `[AX]` Codebase

* **`Gemini_AX` (This Repository):** Houses the `ax.mode=ai` (`1:1:4`) architecture, `AxTelemetryRing`, `HKDF-SHA256` / `LockedSecretBuffer` vault, `<= 512 MB` `EROFS` budget check, and the `marine/` (`Marine_AX`) child layer (`v5.68` spec, pre-sail checklist, focused reference docs, `Cubie A5E` watchkeeping notes, and `512`-byte `MarineModeConfig` header).
* **`ax-sdk`, `Piccolo-AX` & `Piccolo-2go`:** Take only lean, opt-in (`BR2_PACKAGE_GEMINI_AX` `default n`) hooks, telemetry schemas, `K01piccolo-sync` WAL flush, `EROFS` size enforcement, and `Cubie A5E` `eth0` digest/WoL integration.
* **`FLAC_AX`, `piccolo-ax-desktop`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX` & `Cemu-Latte-AX`:** Remain free of AI runtime, OAuth, and network code so real-time audio (`SCHED_FIFO 80` / `/run/lock/ax-dac.lock` `ScopedDacLock`), desktop workbench tools, and emulators stay clean and isolated.

---

## 5. 📁 Repository File Map

* `README.md` — Canonical `v5.68` README for `Gemini_AX` and its `marine/` (`Marine_AX`) child layer.
* `LICENSE` — `GPL-3.0` license text.
* `.gitignore` — Build, binary, WAL, and secret-file ignore rules.
* `docs/GEMINI_AX_PLACEMENT_AND_BOUNDARIES_v5_68.md` — Placement map and repository boundary rules.
* `docs/architecture/gemini-ax-core-reference-v5_68.md` — Focused core `Gemini_AX` reference summary.
* `include/ax_telemetry_ring.hpp` — `128 B` `AxTelemetryFrame` and lock-free SPSC `AxTelemetryRing<Capacity>`.
* `src/ax_vault_crypto.hpp` — `LockedSecretBuffer` (`mlock()` + `OPENSSL_cleanse()`) and `derive_hkdf_sha256_vault_key()`.
* `marine/README.md` — `Marine_AX` child overview.
* `marine/docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md` — Full `v5.68` master specification.
* `marine/docs/marine/pre-sail-commissioning-checklist-v5_68.md` — Pre-departure and sea-trial checklist.
* `marine/docs/README.md`, `marine/docs/architecture/`, `marine/docs/hardware/`, `marine/docs/marine/navigation-cold-water-steering-reference-v5_68.md`, and `marine/docs/software/cpp20-marine-schema-v5_68.md` — Focused `v5.68` reference summaries.
* `marine/include/capsule_marine_final_spec.hpp` — `512`-byte `MarineModeConfig` C++20 header.
* `marine/watchkeeping/cubie_a5e_watchkeeping.md` — `Radxa Cubie A5E` (`A527/T527`) enclosure, `eth0`, and headless off-dock watchkeeping rules.
```
# Reference: Core `Gemini_AX` / Capsule AI Architecture (`v5.68`)

See `docs/Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md` for the full specification.

* **Topology:** `Mode 1` (`ax.mode=ai`, gated by `BR2_PACKAGE_GEMINI_AX`, default `OFF` in console/audio builds) uses `1:1:4` on the `Intel Core i5-9600K` (`Core 0` `isolcpus` `SCHED_FIFO 80` `100 Hz` `AxTelemetryRing` SPSC `1024 × 128 B = 128 KiB` in `mlock()` `tmpfs` \+ `< 1 ms` `epoll()` wake `g_wake_requested` \+ KMS/DRM TUI; `Core 1` IRQs/TLS/OAuth/REST/Drive/Sheets; `Cores 2–5` `<= 1024`\-vector `2x` micro-batches, interruptible sleep consolidation `>= 300 s`, and REM counterfactual replay).  
* **Memory & Vault Hardening:** `Tier 0` (`4 GB` `tmpfs` `/run/gemini-ax-ram/`), `Tier 1` (`AX_STM` `CRC32C` `episodic.wal` on `Samsung 970 PRO` NVMe with `4 GiB f2fs` USB fallback), `Tier 2` (`128 GB` `AX_LTM` `ext4 + metadata_csum` Merkle-DAG epochs, `65,536` entry cap, `decay_ebbinghaus()`, `50`\-vector regression corpus, `quarantine/`, `AX_MTM`, and USB-serial-bound `HKDF-SHA256` / `AES-256-GCM` vault using `LockedSecretBuffer` with `mlock()` \+ `OPENSSL_cleanse()`), `Tier 3` (`/Piccolo-AX/` & `appDataFolder` Drive/Sheets), with a `<= 512 MB` (`<= 524,288 KB`) `toram` `EROFS` image check.  
* **Safety:** REM replay (`ProvenanceFlags::FromRemDream` / `AdvisoryOnly = 1`) and curiosity hypotheses (`max 256`, `advisory_only = 1`) never actuate hardware; off-grid `P0` consolidation is blocked unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.
