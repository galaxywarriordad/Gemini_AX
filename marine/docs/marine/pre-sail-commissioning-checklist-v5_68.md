# Pre-Sail Commissioning & Sea-Trial Checklist (`v5.68`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target:** `26–40 ft` cruising yachts (including hulls eight years or older).

## 1. Enclosure, Indoor-Only & Electrical Safety Checks
* [ ] Confirm `15.6"` `HTNZIR HD156` touch display, `Victron SmartSolar MPPT 100/30`, and conformal-coated `IP20` PCBs (`ASRock Z370`, `PICO-BOX X7-ATX-500`, buck step-downs, GPUs) are mounted strictly **in-cabin** in dry, ventilated locations—never exposed outside.
* [ ] Verify `Radxa Cubie A5E` + screwed-down `256 GB` `SK hynix BC711` `M.2 2230` NVMe sits inside its custom `IP65/IP67` marine container with bottom glands, `100–150 mm` drip loops, desiccant, heatsink/pad, empty `microSD` slot (`microSD > NVMe > eMMC`), and `3.3V` (`3.63V` max) logic on `40-pin` GPIO.
* [ ] Verify `Fogstar Drift 12V 280Ah` busbar fusing (`100A–150A` `MRBF` on `35 mm²`, `40A` `MIDI`/`ANL` on `16 mm²` `30A` DC-to-DC charger, `40A` `MIDI`/`ANL` on `10 mm²` MPPT output, `40A–45A` `ANL`/`MIDI` on `6 mm²` compute feed, `35A–40A` breaker on `10 mm²` RO circuit, `10A–15A` on `4 mm²` `65 L` freezer, `3A–5A` on `1.5 mm²` `5V` buck feeds), `SmartSolar MPPT 100/30` cold-adjusted `Voc < 100V` and `Isc <= 35A`, and `LiFePO4` cold-charge protection (`> 0 °C`).

## 2. Compute, GPU, Storage & Mode State Verification
* [ ] Verify `Piccolo-2go` Marine boots cleanly from `SPI NOR` + NVMe (`< 140 MB` read-only `SquashFS zstd`, `1024 MB` `LZ4 ZRAM`, `/dev/watchdog` active, `Wi-Fi 6` `rfkill`-blocked offshore, `eth0` `10.42.0.2 <-> 10.42.0.1` link up, `eth1` segregated) and confirm `EROFS` image size stays strictly `<= 512 MB` (`<= 524,288 KB`).
* [ ] Test `102B` Wake-on-LAN, `40B` `WakeSync`, and `AX_READY` handshake from `Cubie A5E` to the `ASRock Z370` (`i5-9600K`) workstation (`S3` sleep -> wake -> `sync` WAL flush before `S3`), and confirm `AxTelemetryRing` SPSC drain and `< 1 ms` `epoll()` wake preemption (`g_wake_requested`) in `Mode 1`.
* [ ] Confirm `GpuProfile::Rtx3050_6Gb_70W_Rec` is set as default marine profile (with `GTX 980 Ti` and `GTX 1660-series` build/runtime compatibility verified on their respective hosts), off-grid mapplotting is capped to `P05` / `AutomatedP8` + `UHD 630` KMS/DRM + `QSV`, and off-grid `P0` consolidation stays blocked unless `Docked` and receiving external power.

## 3. Cold Chain, Watermaker, Provisioning, Radio, Steering & Alert Sea-Trial Checks
* [ ] Pre-cool the `65 L` portable freezer on `240V` AC ashore (`12–24h`) to `-18.0 °C`, verify `>= 10–15 cm` compressor vent clearance and non-vented external insulation, pack Day 1 pre-chilled goods/cold packs in the `0 W` unpowered coolbox, rehearse Day 2+ evening-to-midday defrost transfer, and confirm bananas are separated from ethylene-sensitive produce and cardboard is stripped ashore.
* [ ] Test `0 W` manual foot-pump fill into `Chubby 1` (`30 L`) via `1/2"` seacock, `500 µm` strainer, anti-syphon loop (`> 300–450 mm` above heeled waterline), check valve, and overflow/vent bottle (`~24–27 L` target fill), then verify `SEAFLO 51` + `Pumptec 107SS` (`800–850 psi`) + `Dow FilmTec SW30-2521` transfer into `Chubby 2` (`0 bar` vented fill, `0.3–1.0 bar` floating-dip-tube dispense through `10"` carbon taste filter) with `freezer_inhibit_during_ro` holding off freezer compressor starts during pumping.
* [ ] Verify `GX1400GPS/E` (`$CDDSC`/`$CDDSE` via optocoupled RS-422), `RTL-SDR Blog V4L` (`>= 2 m` from VHF TX), GNSS/nav/IMU freshness thresholds, `WGS84` datum flag, persistent `udev` aliases, `0 W` `316L` Hebridean windvane + `Qty 2` spares vs. `Pypilot` (`StandbyAtBoot`) mutual exclusion, and crew alert audio on `Z370` `Core 0` (`/run/lock/ax-dac.lock`) with `Cubie A5E` headless off-dock.
