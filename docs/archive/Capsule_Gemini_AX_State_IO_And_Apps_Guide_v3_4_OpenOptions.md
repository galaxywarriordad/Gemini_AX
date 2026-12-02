# Capsule & `gemini-ax` — State-by-State I/O & Application Expansion Guide (v3.4 — Open Design Options)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` `EROFS` `lz4hc,9`, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`, `ax_engine.ini`) across the 9-repository `[AX]` ecosystem (`ax-sdk`, `Piccolo-AX`, `Piccolo-2go`, `piccolo-ax-desktop`, `FLAC_AX`, `Amiberry-AX`, `Generation-X-AX`, `Eden-Espresso-Wave-AX`, `Cemu-Latte-AX`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, locked `4.3 GHz` performance governor, `intel_pstate=disable`, `processor.max_cstate=1`), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `nvidia-drm.modeset=0`, `nvidia_uvm` loaded, `P8` `135 MHz` idle \<-\> `P0` `1190 / 3505 MHz` compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled), `Intel UHD Graphics 630` (KMS/DRM console \+ `iHD` VA-API `NV12` `dma_buf` capture & JPEG encode), `HiBy FC3` (`VID 0x32BB`, `ES9281AC Pro` `2.0 Vrms` / `1.3 Vrms` \+ `ES9281PRO`) or other specified DAC via `/run/lock/ax-dac.lock` (`ScopedDacLock`), `Akai MPK Mini MK3` (`MPKmini3`), `Neat Bumblebee` USB mic, `MacroSilicon MS2130S` USB 3.0 HDMI capture, `Wi-Fi 6 (802.11ax)` or better (`nl80211` / `iw`), optional `Zigbee` USB coordinator \+ `ESP32-C3` nodes, optional `RTL-SDR Blog V4L` (`R828S` / `RTL2832U`, `1 PPM` TCXO, `28.8 MHz` upconverter, `4.5V/180 mA` Bias Tee, `FLAC_AX_BUILD_SDR=OFF` default), and USB GPS / NMEA 0183 & NMEA 2000 adapters

---

## 1\. Design Rules for Adding I/O & Apps per State

Every addition below follows the `[AX]` non-negotiables:

- **Keep `Core 0` (`SCHED_FIFO 80`) Sacred:** Never route unthrottled network, file-system, or bulk I/O onto Core 0 or steal `/run/lock/ax-dac.lock` during AI consolidation.  
- **Keep Active Image Footprint Lean (`< 512 MB` `toram` `EROFS`):** Optional desktop/workbench apps live in `piccolo-ax-desktop` (`< 42 MB` Tier A) or on `SSD` / `AX_LTM` rather than bloating the `toram` boot image.  
- **Keep High-Frequency Churn Off USB Flash:** All live indexing, logs, and scratch buffers stay in `4 GB` `tmpfs` (`Tier 0`) or on the internal SSD (`Samsung 970 PRO` NVMe, `Tier 1`), coalescing to `AX_MTM` (`Tier 2A`) and committing immutable epochs to `AX_LTM` (`Tier 2B`).  
- **Keep Actuation & Navigation Strictly Safe:** `CapsuleSafetyGuard` and `NO_AUTOPILOT_WRITE` remain enforced across all states.

---

## 2\. State-by-State Additional Inputs, Outputs & Applications

### State 1: Pre-Session Setup & Epoch Time-Travel (`ax_setup_tui`)

- **Additional Inputs:**  
  - `ax_doctor.sh` read-only pre-flight report (`isolcpus`, `MemAvailable`, HugeTLB/ZRAM/EROFS headroom, IRQ masks, `/run/lock/ax-dac.lock`, and active `ax.hw_profile` `BASIC` / `BASIC_PLUS_ZIGBEE` / `BASIC_PLUS_SDR` / `BASIC_PLUS_ZIGBEE_SDR`).  
  - USB/SSD device health & capacity probes (`/run/ax_stm_backend.state`, `/sys/block` serial for `/mnt/ax-ltm` `HKDF-SHA256` vault).  
- **Additional Outputs:**  
  - Pre-boot profile & epoch diff summary rendered on **Intel UHD 630** KMS/DRM console (and optional serial/log sink on `Core 1`) showing what changed between Merkle-DAG epochs before `HEAD` commit or rollback.  
  - One-click offline lock-in (`--offline` / `[O]`) or scope selection (`drive.file`, `drive.appdata`, `sheets`, `generative-language`).  
- **Helpful Apps / Tools:**  
  - `ax_doctor` (read-only pre-flight auditor) and `ax_setup_tui` epoch-diff viewer so you can compare two Merkle epochs and pick a known-good state before starting a session.

### State 2: Awake / Active Telemetry & Triage (`Mode 1` `1:1:4` \+ Domain Digests)

- **Additional Inputs:**  
  - **SARIF / Compiler & Test Summaries (`Mode 2` \-\> `Mode 1` Read-Only):** Structured build pass/fail counts, top warning categories, and `git` status summaries rather than raw megabyte compiler logs.  
  - **Session & Sensor Buckets (`Mode 2`–`Mode 4` \-\> `Mode 1` Read-Only):** `CoderIotDigestBucket` (climate/lux/occupancy \+ build/IoT counts), `AvSessionDigestBucket` (`flac_ax` / `ax_av_studio` / `ax_video_upscaler` / retro mode, sample rate, `MPKmini3` MIDI rate, `Bumblebee` noise floor), and `MarineNavBucket` / `MarineHydroWeatherBucket` / `MarineTrafficPowerBucket` (`5.0 s` GPS / `2.0 s` nav-depth-wind / `600 s` AIS freshness flags).  
  - **Optional RF/Survey Summaries (`BASIC_PLUS_SDR` / Phase 0):** Coarse `nl80211`/`iw` channel congestion or `R828S` band-activity buckets (when `FLAC_AX_BUILD_SDR=ON` and on a separate xHCI controller from the DAC).  
- **Additional Outputs:**  
  - Structured JSON/Markdown **Session Briefings** and `Epochs_And_Jitter` Google Sheets rows on `Core 1`.  
  - Optional **TTS / Status Chime Output** (`Core 1` \-\> `Core 0` only when DAC is idle/unlocked and explicitly enabled, or `Core 1` KMS/TUI status card without touching `Core 0` DAC).  
- **Helpful Apps / Tools:**  
  - **Triage & Diff Companion (`ripgrep` \+ `git` \+ SARIF summarizer):** Lets the AI pinpoint exact files, error codes, or recent commits to inspect next when you return to `Mode 2` (`ax.mode=coder`).  
  - **On-Demand `piccolo-ax-desktop` Workbench (`< 42 MB`):** Launched separately on `Core 5` (`micro`, `Foliate`, `qpdfview`, `Gnumeric`, `AbiWord`, `mpv`) when you want a graphical workspace alongside AI notes.

### State 3: Idle Sleep Consolidation (`>= 300 s` Idle on `Cores 2–5` \+ `GTX 980 Ti`)

- **Additional Inputs:**  
  - `CRC32C`\-verified `episodic.wal` records (`WalFrameHeader`) and pre-normalized `FP32` vectors (`normalize_l2_inplace()`) evaluated in `<= 1024`\-vector `2x` micro-batches (`~0.35–0.70 ms` per tile at `P0` `1190 / 3505 MHz`).  
  - `Ebbinghaus` salience weights (`decay_ebbinghaus()`) and the 50-vector golden safety regression corpus.  
- **Additional Outputs:**  
  - Compacted semantic rule clusters, updated `65,536`\-cap synaptic index on `RAM`/SSD, and immutable `epoch_<domain>_<sha256>.blk` commits to `AX_LTM` (with `AX_MTM` coalesced checkpoints and Drive `/Piccolo-AX/` backup).  
  - Automatic GPU power-state return to **`P8` (`135 MHz`)** and quarantined epoch artifacts (`quarantine/`) if any golden check fails.  
- **Helpful Apps / Tools:**  
  - **WAL Compactor & Golden Regression Runner (`test_gemini_ax_sim.sh` / offline verifier):** Compacts noisy `episodic.wal` streams into clean semantic clusters and verifies invariants before advancing `HEAD`.

### State 4: REM Counterfactual Dreaming (`Cores 2–5` \+ `GTX 980 Ti`, Advisory Only)

- **Additional Inputs:**  
  - Perturbed historical telemetry and environmental/marine/build buckets (e.g., `+15°C` thermal rise, sustained `Ninja -j 3` load, `15 s` GPS fix drop in busy AIS traffic, or `baro_delta_3h_hpa` pressure drop), explicitly tagged `ProvenanceFlags::FromRemDream` and `ProvenanceFlags::AdvisoryOnly`.  
- **Additional Outputs:**  
  - **Pre-Staged Runbooks & Counterfactual Playbooks:** Written strictly into `mode_1_ai` (`AdvisoryOnly = 1`)—never executed directly against `Zigbee`/`ESP32-C3` relays or `Signal K` / NMEA buses.  
- **Helpful Apps / Tools:**  
  - **Scenario & Telemetry Replay Generator:** Replays synthetic or recorded `.cu8`/`.wav`/NMEA/sensor stress traces in `RAM`/SSD so REM dreaming tests edge cases safely without needing live hardware faults.

### State 5: Instant `< 1 ms` Wake Preemption (`Core 0` `g_wake_requested`)

- **Additional Inputs:**  
  - Hardware input events on `/dev/input/event*` (keyboard, mouse, `MPKmini3` / gamepad `evdev`) and `signalfd` (`SIGINT`/`SIGTERM`), polled via `epoll()` on `Core 0` (`SCHED_FIFO 80`).  
- **Additional Outputs:**  
  - Immediate `g_wake_requested` (`std::atomic<bool>`) assertion, drain of the active `<= 1024`\-vector tile (`< 1 ms`), skip of remaining CUDA tiles, rollback of uncommitted candidate `tmpfs` state, and restoration of `GTX 980 Ti` to `P8` (`135 MHz`) \+ display wake (`Intel UHD 630`).  
- **Helpful Apps / Tools:**  
  - **Instant Wake HUD / Command Prompt:** Surfaces the last preempted sleep stage, GPU `P8/P0` state, and pending `CuriosityHypothesis` count immediately on wake so you aren't waiting on background jobs.

### State 6: Curiosity & Anomaly Hypothesis Queue (`max 256` Entries, Advisory Only)

- **Additional Inputs:**  
  - Cross-domain correlation signals across `Mode 1` (`1:1:4` global read) and `Modes 2–4` digests (e.g., recurring post-build warmth, WAL write spikes, `Bumblebee` noise-floor shifts, or `MarineHydroWeatherBucket` pressure/wind trends).  
- **Additional Outputs:**  
  - Bounded (`max 256` entries), `Ebbinghaus`\-decayed (`decay_ebbinghaus()`) `CuriosityHypothesis` cards (`hypothesis_id`, `confidence`, `ebbinghaus_salience`, `domain_mask`, `summary`, `proposed_check`, `advisory_only = 1`).  
- **Helpful Apps / Tools:**  
  - **Morning / Session Curiosity Digest & Check Runner:** Displays the top-salience hypotheses (`<= 256`) and lets you run a safe read-only check (`ax_doctor`, `git log`, sensor/WAL inspection) or dismiss/pin an item with one keystroke.

---

## 3\. Summary Matrix: Best Additions per AI State

| AI State | High-Value Extra Inputs | High-Value Extra Outputs | High-Value Apps / Helpers |
| :---- | :---- | :---- | :---- |
| **Pre-Session & Time-Travel** | `ax_doctor` read-only pre-flight \+ SSD/USB health & serial | Epoch diff & profile check on UHD 630 KMS | `ax_doctor` \+ epoch-diff inspector |
| **Awake / Active Triage** | SARIF/compiler/test & `git` digests \+ `Mode 2–4` buckets | Structured session briefs \+ Sheets ledger rows | `ripgrep` \+ `git` triage \+ `piccolo-ax-desktop` |
| **Idle Sleep Consolidation** | `CRC32C` WAL frames \+ pre-normalized `FP32` vectors \+ golden set | Immutable `AX_LTM` epochs \+ coalesced `AX_MTM` \+ `P8` `135 MHz` | WAL compactor \+ 50-vector golden gate |
| **REM Counterfactual Dreaming** | Perturbed thermal/build/marine/RF buckets (`FromRemDream`) | Advisory runbooks & risk notes (`AdvisoryOnly = 1`) | Synthetic/recorded trace replay harness |
| **Instant `< 1 ms` Wake Preemption** | `/dev/input/event*` \+ `signalfd` via `Core 0` `epoll()` | `< 1 ms` tile abort, `tmpfs` rollback, `P8` reset & display wake | Instant wake status HUD / prompt |
| **Curiosity Hypothesis Queue** | Multi-domain anomaly/correlation digests | Up to `256` `Ebbinghaus`\-decayed hypothesis cards | Session curiosity digest & read-only checker |

---

## 4\. Open Design Options to Factor Into Future Discussion

Before locking in final code changes for these state additions, keep these open design options on the table for discussion:

- **Wake Input Scope on `Core 0`:** Which `/dev/input/event*` sources should trigger `g_wake_requested` (`< 1 ms` wake preemption)—keyboard/mouse/gamepad only, or also `MPKmini3` MIDI / `ESP32-C3` / `Zigbee` / `R828S` events—and how should noisy/chattering sensors be filtered so false wakes don't interrupt sleep consolidation?  
- **TTS / Audio Alert Delivery vs. `Core 0` DAC Isolation:** When optional spoken alerts or status chimes are enabled in `Mode 1` (`ax.mode=ai`) or `Mode 2` (`ax.mode=coder`), should they route through `Core 1` / a non-DAC output or only acquire `/run/lock/ax-dac.lock` (`ScopedDacLock`) when no active `flac_ax` / `ax_av_studio` / `ax_video_upscaler` session holds the lock?  
- **Curiosity Queue (`max 256`) Surfacing & Lifecycle:** Should `CuriosityHypothesis` items appear passively in an on-demand digest/TUI view, sync to a dedicated tab/sheet on `Core 1`, or auto-promote/demote based on whether you run the `proposed_check`?  
- **SARIF / Build / RF Digest Granularity & Cadence:** What rate limits and payload sizes make the most sense for `Mode 2` build/SARIF summaries, `Mode 3` audio/session digests, `Mode 4` marine buckets, and optional `BASIC_PLUS_SDR` (`nl80211`/`iw` \+ `R828S` behind `FLAC_AX_BUILD_SDR=OFF`) RF summaries so `episodic.wal` stays compact and USB flash wear stays minimal?  
- **Desktop Workbench (`piccolo-ax-desktop`, `< 42 MB`) Handoff:** Should launching `piccolo-ax-desktop` on `Core 5` be strictly manual from a TUI/shell command, or also triggered from a menu action while keeping `ax.mode=ai` headless/KMS-first by default?