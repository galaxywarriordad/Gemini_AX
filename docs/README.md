# Piccolo-AX Marine Documentation Index (`v5.68`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`

* [Canonical Master Specification (`v5.68`)](Piccolo_AX_Marine_Canonical_Master_Spec_v5_68.md) — Single authoritative specification covering the introduction, core ethos, efficiency/safety/determinism proofs, Core `Gemini_AX` AI (`AxTelemetryRing`, `HKDF-SHA256` / `LockedSecretBuffer`, `512 MB` `EROFS` check) & 4-mode topology, hardware/solar/GPU/indoor-only rules, cold chain, `Pumptec 107SS` / `SW30-2521` / `Chubby Apollo` hydraulics, provisioning notes, `Hebridean 316L` windvane (`Qty 2` spares), radio/navigation/steering/alerts, pound-for-pound commercial comparisons, itemised UK costs, and conclusion.
* [Pre-Sail Commissioning & Sea-Trial Checklist](marine/pre-sail-commissioning-checklist-v5_68.md) — Step-by-step pre-departure and sea-trial sign-off checks.
* [Core `Gemini_AX` Architecture Reference](architecture/gemini-ax-core-reference-v5_68.md) — Focused reference summary for `Mode 1–4` isolation, `Tier 0–3` memory, vault hardening, `512 MB` `EROFS` gate, and consolidation/REM/wake rules.
* [Hardware, GPU Policy & Power Budget Reference](hardware/power-and-watchkeeping-reference-v5_68.md) — Focused reference summary for `Cubie A5E`, `Z370` + `70W` `RTX 3050 6GB` default (`GTX 980 Ti` & `1660-series` supported), `250W–300W` UK solar + `Victron SmartSolar MPPT 100/30`, and `Fogstar Drift 12V 280Ah` endurance.
* [Marine Navigation, Cold Chain, Water, Provisioning & Steering Reference](marine/navigation-cold-water-steering-reference-v5_68.md) — Focused reference summary for `65 L` freezer + `0 W` coolbox, `0 W` foot-pump `Chubby 1 -> Pumptec 107SS / SW30-2521 RO -> Chubby 2`, provisioning rules, radio/MSI/GNSS/AIS/OpenPlotter, `0 W` `316L` windvane (`Qty 2` spares) + `Pypilot`, and watchkeeping audio/alerts.
* [C++20 Schema Reference](software/cpp20-marine-schema-v5_68.md) — Summary of `include/capsule_marine_final_spec.hpp` (`512`-byte `MarineModeConfig`).

## Active Documentation Set

1. [Architecture & 4-Mode Topology](architecture/4-mode-topology-and-memory.md) — `1:1:4` vs. `2:3:1` core partitioning, `Tier 0–3` storage & WAL flush sequence, hardware profiles, and state-by-state I/O/tooling.
2. [Hardware, Power, Solar & Watchkeeping Node](hardware/power-and-watchkeeping-node.md) — Active BOM & wiring (`Victron SmartSolar MPPT 100/30`), `70W` `RTX 3050 6GB` default marine GPU with `GTX 980 Ti` and `GTX 1660-series` compatibility, `250W–300W` solar & `+8` yr hull viability, `A5E V1.2` schematic validation, indoor-only `15.6"` display & conformal-coated `IP20` PCB rule, and `26–40 ft` yacht layout plans.
3. [Reassessed Battery & Power Budget](hardware/power-budget-v5_67.md) — `Fogstar Drift 12V 280Ah` (`~2,867 Wh` usable @ 80% DoD) endurance with `65 L` freezer + `0 W` unpowered coolbox + amortized `Chubby 1 -> RO -> Chubby 2` cycle and `250W–300W` solar via `Victron SmartSolar MPPT 100/30`.
4. [GPU Policy Note (`70W` `RTX 3050 6GB` Default)](hardware/rtx3050-70w-and-v5_66-spec.md) — Marine power/thermal rationale for the `70W` `RTX 3050 6GB` default alongside `GTX 980 Ti` and `GTX 1660-series` stack support.
5. [Marine Navigation, Radio, Steering & Watermaker](marine/navigation-radio-steering-watermaker.md) — `GX1400GPS/E` (`$CDDSC`/`$CDDSE`), single `RTL-SDR V4L` (`518/490 kHz` NAVTEX & HF weather), schedule-aligned wakes (`next_broadcast_epoch - 90 s` + RTC fallback), `OpenPlotter v4` audit & `IMU` rules, `0W` laser-cut `316L` Hebridean Wind Vane (`Qty 2` spares) + `Pypilot`, and docked provisioning/meal planning.
6. [65 L Freezer + Unpowered Coolbox & 250W–300W Solar](marine/freezer-65l-unpowered-coolbox-and-250-300w-solar-v5_67.md) — Shore `240V` pre-cool, Day 1 coolbox packing, Day 2+ evening-to-midday defrost transfer, non-vented insulation, `10–15 cm` vent clearance, Eco mode, RO hold, and `250W–300W` UK solar yield with `Victron SmartSolar MPPT 100/30`.
7. [Chubby 1 Warm Feed -> Chubby 2 Fresh Water](marine/chubby1-warm-feed-chubby2-fresh-v5_60.md) — Cabin-warmed raw seawater staging in `Chubby 1` and purification into `Chubby 2` when warm-ready or `<= 50%` (`15 L`) remaining.
8. [Manual Foot-Pump Chubby 1 Workflow](marine/manual-foot-pump-chubby1-v5_62.md) — `0W` manual foot-pump raw seawater intake with seacock, strainer, anti-syphon loop, check valve, and spill-free vent/overflow control.
9. [Cubie Audio Gate & Crew Alerts](marine/cubie-audio-gate-and-crew-alerts-v5_64.md) — Headless `Cubie A5E` off-dock invariant, `Docked`-only audio gate, and crew alert audio notification design.
10. [Piccolo-2go Marine & C++20 Schemas](software/piccolo2go-and-cpp20-schemas.md) — Buildroot runtime rules and `512`-byte C++20 `MarineModeConfig` header reference.

