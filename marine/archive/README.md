# Marine_AX Archive (`marine/archive/`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Version:** `v5.68`

This directory holds the marine archive and recovery layer for `Mode 4` (`ax.mode=marine`), coordinating backup and recovery snapshots between the **Radxa Cubie A5E** (`Piccolo-2go` Marine, `< 140 MB` `SquashFS zstd` + `256 GB` `SK hynix BC711` NVMe inside an `IP65/IP67` marine enclosure) and **`Gemini_AX`** (`Mode 1` / `Tier 2` `AX_MTM` & `AX_LTM` + `Tier 3` `/Piccolo-AX/` & `appDataFolder` archive).

## Execution Gate (`Docked` + Powered Default)

* **Automatic archive & recovery:** Permitted when the vessel is **docked** (`VesselMotionState::Docked`) **and powered** (`external_power_receiving != 0` / sufficient power headroom).
* **Explicit override:** Permitted when **explicitly requested by the user** or **explicitly requested by the AI**, subject to existing safety, advisory-only, and real-time preemption guards (`< 1 ms` `epoll()` wake preemption `g_wake_requested` and `Core 0` `SCHED_FIFO 80` / `ScopedDacLock`).
* **Off-dock default:** Held back while underway or at anchor unless explicitly requested so power, link bandwidth, and watchkeeping latency stay focused on navigation, alarms, cold chain, and water production.

## Bidirectional Backup & Recovery Roles

* **Cubie A5E as backup & recovery archive:** Stores verified watchkeeping/epoch recovery snapshots and handoff records on its `256 GB` `SK hynix BC711` NVMe over `eth0` (`10.42.0.2 <-> 10.42.0.1`), remaining strictly headless off-dock and separate from heavy `GTX 980 Ti` / `RTX 3050` AI consolidation.
* **`Gemini_AX` as Cubie's failsafe backup:** Provides upstream/off-node backup and recovery from `Gemini_AX` (`AX_LTM` Merkle-DAG epochs + `Tier 3` off-site archive) if the `Cubie A5E` encounters a storage, NVMe, or state fault. Restored state never bypasses `StandbyAtBoot`, `SteeringState::Armed`, or `AdvisoryOnly = 1` safety locks.
