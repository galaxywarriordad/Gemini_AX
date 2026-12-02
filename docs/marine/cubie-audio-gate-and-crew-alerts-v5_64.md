# Cubie A5E Headless Watchkeeping Gate & Crew Alert Audio Notification (`v5.64` / `v5.67`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`

* **Strict Headless Off-Dock (`Anchored` / `Underway`):** The `Radxa Cubie A5E` (`A5E 2GB-A527`, `Piccolo-2go Marine`) runs strictly headless watchkeeping (`~9W–11.5W` sleep-gated with `Z370` in `S3`), with zero media audio threads or extra USB audio traffic outside `Docked` mode.
* **Optional `Docked`-Only Audio Gate:** Any optional Cubie-side audio offload is permitted **only** when `cubie_docked_audio_offload_on != 0 && motion_state == VesselMotionState::Docked && watermaker_active == 0 && crew_alert_active == 0`, muting/yielding immediately on any watch alarm, active `12V` RO run, or departure from `Docked`.
* **Crew Alert Audio Notification:** Crew alerts sound immediately on `Z370` `Core 0` (`SCHED_FIFO 80`, `/run/lock/ax-dac.lock` `ScopedDacLock`, `JCALLY JM6 Pro` -> cabin speakers) alongside alert brightness on the **in-cabin-only `15.6"` `HTNZIR HD156` touch display** (waking `Z370` from `S3` via `102B` WoL over `eth0` when asleep) and/or optional `3.3V`-isolated local alert tones.
