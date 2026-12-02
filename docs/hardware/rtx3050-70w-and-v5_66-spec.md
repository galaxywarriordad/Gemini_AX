# GPU Profile Policy: `70W` `RTX 3050 6GB` Default Marine Profile (`v5.67`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`

* **Default Marine Profile (`GpuProfile::Rtx3050_6Gb_70W_Rec`):** Selects the `70W` TDP `RTX 3050 6GB` (`6 GB` GDDR6, Ampere `SM 8.6`, slot-powered on standard `70W` SKUs without requiring an extra PCIe power cable) for lower peak power draw and reduced cabin locker thermal load on a `26–40 ft` sailing yacht.
* **Preserved Stack Compatibility (`GTX 980 Ti` & `GTX 1660-Series`):** Keeps `GpuProfile::Gtx980Ti_BenchAiCore` (for your build/bench workstation) and `GpuProfile::Gtx1660Ti_MarineAlt` / `Gtx1660Super_MarineAlt` / `Gtx1660_MarineBase` supported across the wider `[AX]` repository stack.
* **Off-Grid Guardrails:** Keeps off-grid mapplotting capped (`P05` / `AutomatedP8` + `UHD 630` KMS/DRM + `QSV`) and keeps `P0` consolidation blocked unless `VesselMotionState::Docked` **and** `external_power_receiving == 1`.
