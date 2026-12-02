# 65 L Portable Freezer + Unpowered Coolbox & 250W–300W Solar (`Victron SmartSolar MPPT 100/30` + `70W` `RTX 3050 6GB` Default, `v5.67`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Battery Bank:** `Fogstar Drift 12V 280Ah` LiFePO4 (`12.8V` nominal, `3,584 Wh` nominal / `~2,867 Wh` usable at 80% DoD).  
**Default Marine GPU:** `70W` `RTX 3050 6GB` (`GpuProfile::Rtx3050_6Gb_70W_Rec`), with `GTX 980 Ti` and `GTX 1660-series` supported across the wider `[AX]` stack.  
**Solar Array & MPPT:** **`250W–300W`** array feeding a **Victron Energy SmartSolar MPPT 100/30 (`30A`, `100V` PV max, `12/24V`, built-in Bluetooth)** mounted in a dry, ventilated cabin locker.

## 1. Cooling Architecture: 65 L Portable Freezer + Unpowered Coolbox (`0 W` Fridge)

* **No Powered Fridge (`0 W` Coolbox):** Removes the powered fridge completely. A **65 L portable freezer** (`-18.0 °C` target) handles frozen storage, while a **0 W unpowered coolbox** handles chilled/defrost staging:
  * **Pre-Departure Shore Staging (`240V` AC):** Pre-cool the `65 L` portable freezer on `240V` AC ashore (`12–24h`) and pack pre-chilled **Day 1** goods/ice/cold packs into the unpowered coolbox before boat transfer.
  * **Day 2+ Defrosting Workflow:** From Day 2 onward, transfer next day's non-"from-frozen" rations from the `65 L` freezer (`-18.0 °C`) into the unpowered coolbox earlier in the evening so items thaw in time for midday readiness the following day, adding cold thermal mass while thawing.
  * **Freezer Thermal & Power Rules:** Keep the `65 L` freezer at **`-18.0 °C`**, wrap non-vented cabinet walls in reflective foil / closed-cell thermal insulation (secured against heel/motion and kept clear of moisture traps), leave **at least `10–15 cm`** of clear airflow around side and rear compressor vents, keep it in a cool/shaded cabin spot out of direct sun, limit lid openings to `1/day`, run **Eco (`45W`)** mode once pulled down, and inhibit compressor starts (`freezer_inhibit_during_ro`) during active `12V` RO runs (`Chubby 1 -> 12V RO -> Chubby 2`, `~225–265W` / `~17.6–20.7A` @ `12.8V`).

## 2. Reassessed Daily Load & `250W–300W` Solar Sizing (`UK` Conditions)

* **Reassessed Daily Draw (`24h`):**
  * `65 L` portable freezer + `0 W` unpowered coolbox (UK weather, pre-cooled + non-vented insulation + `1` lid open/day + Eco mode): **`~260–410 Wh/day`** (`~330 Wh/day` typical; `~10.8–17.1 W` average).
  * Sleep-gated `Radxa Cubie A5E` (`Piccolo-2go Marine`, headless off-dock, `Z370` in `S3`): **`~216–276 Wh/day`** (`~9–11.5 W`).
  * Amortized `2-crew` warm-feed RO (`15 L` every `2.5 days` @ `3.0 L/person/day`, `~211–284 Wh` per `~1.0 hr` warm run): **`+~84–114 Wh/day`**.
  * **Total Quiet Offshore Draw:** **`~560–800 Wh/day`** (**`~675 Wh/day` typical**, `~23.3–33.3 W` average) -> **`~3.6–5.1 days`** (`~4.25 days` typical) standalone endurance on `2,867 Wh` usable.
* **`250W–300W` UK Solar Yield With `Victron SmartSolar MPPT 100/30` (`~2.55–3.40 Wh/W/day` Effective; `~2.98` Typical):**
  * **250W Solar:** **`~638–850 Wh/day`** (`~744 Wh/day` typical) -> covers `~80–152%` (`~110%` typical) of the `~560–800 Wh/day` (`~675 Wh` typical) quiet offshore load (`~+69 Wh/day` typical surplus on average days; engine/shore top-ups still helpful on low-sun UK days or heavy `Z370` use).
  * **300W Solar:** **`~765–1,020 Wh/day`** (`~893 Wh/day` typical) -> covers `~96–182%` (`~132%` typical) of the quiet offshore load (`~+218 Wh/day` typical surplus), giving stronger margin for RO runs and duller weather.
