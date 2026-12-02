# Recalculated Battery, Cooling & `250W–300W` Solar Budget (`Victron SmartSolar MPPT 100/30` + `70W` `RTX 3050 6GB` Default, `v5.67`)

**Battery Bank:** `Fogstar Drift 12V 280Ah` LiFePO4 (`12.8V` nominal, `3,584 Wh` nominal / `~2,867 Wh` usable at 80% DoD).  
**Default Marine GPU:** `70W` `RTX 3050 6GB` (`GpuProfile::Rtx3050_6Gb_70W_Rec`, slot-powered on standard `70W` models), with `GTX 980 Ti` and `GTX 1660-series` supported across the wider `[AX]` stack.  
**Solar Charge Controller:** `Victron Energy SmartSolar MPPT 100/30` (`30A`, `100V` PV max, `12/24V`, built-in Bluetooth telemetry) paired with a `250W–300W` UK solar array (`~638–1,020 Wh/day` effective yield at `~2.55–3.40 Wh/W/day` in spring–autumn; `~744 Wh/day` typical for `250W` and `~893 Wh/day` typical for `300W`).  
**Cooling & Water Cycle:** `65 L` portable freezer (`-18.0 °C` target, `45W ECO` once pulled down, pre-cooled on `240V` AC ashore for `12–24h`, non-vented external insulation, `>= 10–15 cm` vent clearance, `1` opening/day) + `0 W` unpowered coolbox (packed ashore for Day 1; used from Day 2 onward for earlier-evening-to-midday defrosting) = **`~260–410 Wh/day`** (`~330 Wh/day` typical; `~10.8–17.1 W` average) + `0W` manual foot-pump fill to `Chubby 1` + `15 L` warm-feed RO top-up into `Chubby 2` every `2.5 days` for `2 crew` (`3.0 L/person/day`, `~211–284 Wh` per `~1.0 hr` warm run = `+~84–114 Wh/day` amortized).

| Scenario / Cycle | Watchkeeping + Amortized `2-Crew` RO (`15 L` / `2.5d` Warm Feed) | `65 L` Freezer + `0 W` Coolbox (`~260–410 Wh/day`; `~330 Wh` Typ.) | Total Effective Daily Consumption (`24h`) | Standalone Bank Endurance (`2,867 Wh` Usable) |
| :--- | :--- | :--- | :--- | :--- |
| **Long Offshore — Quiet (`Cubie A5E` Sleep-Gated `~9–11.5W` + RO)** | `~300–390 Wh/day` | `~260–410 Wh/day` (`~330 Wh` typ.) | **`~560–800 Wh/day`** (`~675 Wh` typ.; `~23.3–33.3W` avg) | **`~3.6–5.1 days`** (`~4.25 days` typ.) |
| **Docked — Quiet (`Z370` S3 `2.5W` + `Cubie`/V4L/Dim `~11W` + RO)** | `~408–438 Wh/day` | `~260–410 Wh/day` (`~330 Wh` typ.) | **`~668–848 Wh/day`** (`~738 Wh` typ.; `~27.8–35.3W` avg) | **`~3.4–4.3 days`** (`~3.88 days` typ.) |
| **Long Offshore — Continuous `P8` (`~61.5–66.5W` + RO)** | `~1,560–1,710 Wh/day` | `~260–410 Wh/day` (`~330 Wh` typ.) | **`~1,820–2,120 Wh/day`** (`~75.8–88.3W` avg) | **`~1.35–1.58 days`** |
