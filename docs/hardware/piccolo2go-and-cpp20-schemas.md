# `Piccolo-2go Marine` Buildroot & C++20 Reference Schema (`v5.67`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`

* `Piccolo-2go Marine` (`Radxa Cubie A5E`, `A5E 2GB-A527`): `< 140 MB` read-only `SquashFS zstd` + `1024 MB` `LZ4 ZRAM` (`swapon -p 100 /dev/zram0`) + `/dev/watchdog` + `rfkill block wifi` offshore + `< 350 MB` active RAM, `microSD` slot empty (`microSD > NVMe > eMMC` boot priority), running from `SPI NOR` + screwed-down `256 GB` `SK hynix BC711` `M.2 2230` NVMe (`/mnt/charts/active` `ro` underway + `/mnt/charts/archive` + rescue slot + periodic batched `/mnt/telemetry-log`).
* Canonical C++20 header: `include/capsule_marine_final_spec.hpp` (`sizeof(MarineModeConfig) == 512`, `GpuProfile::Rtx3050_6Gb_70W_Rec` default, with `GTX 980 Ti` and `GTX 1660-series` profiles preserved).
