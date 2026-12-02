# Two-Chubby Thermal-Prewarmed Desalination (`Chubby 1` -> RO -> `Chubby 2`)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`

`Chubby 1` (`30 L` Chubby Apollo) stages raw seawater filled via the `0W` manual foot pump and warms toward cabin ambient (`~18–24 °C`); once `Chubby 1` reaches optimal feed temperature **or** `Chubby 2` (`30 L` fresh batch vessel) reaches `<= 50%` remaining (`<= 15 L` left), the dedicated `10 mm² (8 AWG)` `35A–40A` `12.8V` RO circuit (`~225–265W` / `~17.6–20.7A` @ `12.8V`, `21"` `SW30-2521`) purifies water into `Chubby 2` while holding off freezer compressor starts during active RO pumping.

# Piccolo-AX Marine Mode (Mode 4 / ax.mode=marine) — Offshore 12V Direct RO Watermaker, 2-Cubby Apollo (60L) Recommended vs. 1-Cubby Apollo (30L) Smaller-Boat/Crew Option & Tank Taste-Filter Specification (v1.4)

**Programme:** The Silicon Preservation Society (\[AX\]) — galaxywarriordad  
**Vessel & Power Context:** 26–40 ft Cruising Yachts (Bavaria 38 Cruiser, Jeanneau Sun Odyssey 35, Moody 35, Dufour 375 Grand Large, Contessa 32, Westsail 32, Valiant 40\) \| Fogstar Drift 12V 280Ah LiFePO4 House Bank (12.8V nominal, 3,584 Wh nominal / \~2,867 Wh usable at 80% DoD) \| 3.0 L/person/day drinking water baseline (+ 25–30% offshore reserve buffer)  
**Target Telemetry & Watchkeeping:** Piccolo-AX Mode 4 (`ax.mode=marine`) \+ Radxa Cubie A5E (`Piccolo-2go` Marine, `CommonBoatIotBit::IotTankLevel`, `compute_required_water_litres()`)

---

## 1\. Executive Summary & Batch Tank Decision (`2 × Chubby Apollo 30L` Recommended)

For your direct `12V` marine reverse osmosis (RO) watermaker (`Pumptec 107SS .105 cam 12V DC` \+ `SEAFLO 51 12V` boost pump, no `12V -> 24V` step-up), **2 × Chubby Apollo 30L (`60 L` total batch capacity)** is confirmed as the **Recommended** batch vessel choice over both a single `30 L` Chubby Apollo and a single `80 × 37 × 37 cm` `60 L` FermZilla:

- **Recommended — Option 2: 2-Cubby Apollo Batch Setup (`2 × Chubby Apollo 30L = 60 L` \+ `21"` `SW30-2521` Membrane):**  
  - **Built-In Tank Failover Safety:** If one `30 L` Chubby Apollo develops a seal leak, ball-lock issue, or PET fatigue/creasing, you still have the second `30 L` tank holding clean water while isolating the failed tank (`~56–60 L` usable across two vessels, or `~28–30 L` if one is offline).  
  - **Easier Low-and-Central Locker Fit:** Two compact `30 L` vessels chock far more easily low and central under a saloon settee or berth above the bilge line than a tall/long `80 × 37 × 37 cm` (`800 mm`) single `60 L` vessel (`~£1,558–£1,609` total incl. UK VAT, post-tank taste filter, and spares).  
  - **Practical `3.0 L/Person/Day` Reserve & Paced Filling:** Provides `~8–10 days` for 2 crew (`~4.5–5 days` for 4 crew) at `3.0 L/person/day` before the `25–30%` buffer, filled sequentially one `30 L` Chubby at a time (`0 bar` gas-post vented fill; `0.3–1.0 bar` / `5–15 psi` floating-dip-tube dispense).  
- **Option for Smaller Boats / Smaller Crew — Option 1: 1-Cubby Apollo Batch Setup (`1 × Chubby Apollo 30L = 30 L`):**  
  - Best where settee/berth locker space is tight (`Contessa 32`, `Westsail 32`, `Moody 35`, `Jeanneau Sun Odyssey 35`) or for solo/couple/shorter runs (`~4.5–5 days` for 2 crew or `~9–10 days` solo at `3.0 L/day` before buffer), holding a single strapped `~30 kg` full PET vessel (`~£1,482–£1,533` with `21"` `SW30-2521`, or `~£1,440–£1,490` with `14"` `SW30-2514`).  
- **(Not Recommended) — Option 3: Direct 12V RO to Main Boat Tank Without Chubby Apollo:**  
  - Lacks dedicated batch isolation and floating-dip-tube control, increasing the risk of blending older tank water or off-spec permeate.

---

## 2\. Side-by-Side Comparison of Options (`3.0 L / Person / Day` Drinking Water)

| Parameter | Option 2: 2 × Chubby Apollo (`60 L` Batch) *(Recommended)* | Option 1: 1 × Chubby Apollo (`30 L` Batch) *(Smaller Boats / Crew)* | Option 3: Direct 12V RO to Main Tank *(Not Recommended)* |
| :---- | :---- | :---- | :---- |
| **Status / Verdict** | **Recommended** | **Option for Smaller Boats / Smaller Crew** | **(Not Recommended)** |
| **Storage Vessels** | `2 ×` Chubby Apollo 30L (`£151.90`; `~56–60 L` usable fill) | `1 ×` Chubby Apollo 30L (`£75.95`; `~28–30 L` usable fill) | Existing main boat water tank (`£0` extra vessel cost) |
| **Tank Redundancy & Locker Fit** | **Yes** — two `30 L` tanks for failover \+ compact low-and-central locker fit | Single `30 L` (`~30 kg` full) vessel; easy in tight lockers | No dedicated batch vessel isolation or floating dip tube |
| **Days of `3.0 L/Person/Day` (Pre-Buffer)** | `~18–20 days` (1 crew) / `~9–10 days` (2 crew) / `~4.5–5 days` (4 crew) | `~9–10 days` (1 crew) / `~4.5–5 days` (2 crew) / `~2.3–2.5 days` (4 crew) | Shares main tank with general domestic/galley draw |
| **Recommended RO Membrane** | `21"` `SW30-2521` (`12–20 L/hr` warm / `8–15 L/hr` cold UK) | `21"` `SW30-2521` or compact `14"` `SW30-2514` (`6–12 L/hr` warm) | `21"` `SW30-2521` |
| **Approx. Full-Batch Fill Time & Energy (`~225–265W` @ `12.8V`)** | `~3.0–4.0 hrs` warm (`~4.5–6.0 hrs` cold UK); `~675–1,060+ Wh` across two staged `30 L` runs | `~1.5–2.0 hrs` warm (`21"`); `~340–530 Wh` per `30 L` batch | Varies with main tank volume; harder to isolate fresh permeate |
| **Est. Total UK Cost (Incl. VAT, Taste Filter & Spares)** | `~£1,558–£1,609` | `~£1,482–£1,533` (`21"`) / `~£1,440–£1,490` (`14"`) | `~£1,406–£1,457` (without dedicated batch fermenters) |

---

## 3\. Complete Total Vessel Power Budget During Watermaker Operation

| Subsystem / Active Vessel Load | Direct 12V Load (W) | 12.8V Busbar Current (A) | Operating Duty & Bank Impact (`2,867 Wh` Usable) |
| :---- | :---- | :---- | :---- |
| **Pumptec 107SS (.105 cam, 12V DC) High-Pressure Pump** | `~180W–205W` | `~14.1A–16.0A` | At `800–850 psi` (`55–58 bar`), `12–20 L/hr` (`8–15 L/hr` cold UK water on `21"` `SW30-2521`) |
| **SEAFLO 51 Series 12V Boost / Lift Pump (15 LPM)** | `~45W–60W` | `~3.5A–4.7A` | Runs continuously during desalination & `3–5 min` carbon flush |
| **Watermaker Subtotal (Direct 12V, No Step-Up)** | **`~225W–265W`** | **`~17.6A–20.7A`** | **`~225–400 Wh` per `1.0–1.5 hr` run (`15–25 L` produced)** |
| **Radxa Cubie A5E (`Piccolo-2go` Marine) \+ V4L \+ Z370 S3** | `~9W–11.5W` | `~0.70A–0.90A` | Always-on watchkeeping sentinel (`Z370` in S3 sleep) |
| **Alpicool GE50 50L Fridge/Freezer (If Compressor Cycling)** | `0W` idle / `45W` ECO (`60W` MAX) | `0A` / `3.52A` (`4.69A`) | Pre-chilled & held (`ge50_inhibit_during_ro = 1`) during active RO runs |
| **Combined Peak Draw (Watermaker \+ Cubie Watch \+ GE50 ECO)** | **`~279W–321.5W`** | **`~21.8A–25.1A`** | Well within Fogstar Drift 280Ah BMS (`100A–200A` cont.) & dedicated `35A–40A` fuse |
| **Combined Peak Draw (If Z370 Awake in P8 Watch \+ GE50 ECO)** | **`~334W–381W`** | **`~26.1A–29.8A`** | Roughly `11.6–13.3%` of usable `2,867 Wh` bank for a `1-hour` run |

---

## 4\. Hydraulic Flow, Chubby Apollo Ball-Lock Manifold & Post-Tank Taste Filter

```
[1/2" Seacock] -> [500µm Strainer] -> [3-Way Flush Valve (Port 2: Tank + Check Valve + 10" Carbon)]
                                              |
                                     [SEAFLO 51 12V Boost]
                                              |
                               [10" 20µm] -> [10" 5µm] -> [10 psi Switch]
                                              |
                               [12V Pumptec 107SS (.105 cam)] -> [950–1,000 psi Relief] -> [316SS PTFE Hose]
                                              |
                               [2.5" x 21" (or 14") 1,000 psi FRP Vessel + FilmTec SW30]
                                   |                                         |
                     (Offset Brine Port)                       (Centre Product Port, 0 bar)
                                   v                                         v
                    [0–100 Bar 316SS Gauge]                    [HM Digital DM-2 TDS Monitor]
                                   |                                         |
                    [316SS Fine Needle Valve]                  [LZM-6T 3–30 L/hr Flowmeter]
                                   |                                         |
                    [Above-Waterline Discharge]                [3-Way Sample/Fill Valve]
                                                                    |               |
                                                            (Galley Sink)   (3/8" Food-Grade Line)
                                                                                    |
                                                    +-------------------------------+
                                                    |                               | (Option 2 Recommended: 2nd Cubby)
                                                    v                               v
                                      [Chubby Apollo #1 (30L)]        [Chubby Apollo #2 (30L)]
                                      - Fill via Liquid Ball-Lock     - Fill via Liquid Ball-Lock
                                      - Gas Post VENTED during fill   - Gas Post VENTED during fill
                                                    |                               |
                                                    +---------------+---------------+
                                                                    | (Dispense @ 0.3–1.0 bar via Floating Dip Tube)
                                                                    v
                                                    [Post-Tank 10" Coconut-Shell Carbon Taste Filter]
                                                                    |
                                                                    v
                                                      [Galley Drinking Tap]
```

1. **Stage A — Low-Pressure Intake & Pre-Filtration (`0–4 bar`):** `1/2"` seacock \-\> `500 µm` strainer \-\> `1/2"` BSP 3-way valve (Port 1 seawater; Port 2 freshwater flush via non-return check valve \+ `10"` carbon block) \-\> `SEAFLO 51 12V` boost pump \-\> `10"` `20 µm` \-\> `10"` `5 µm` \-\> `10 psi` low-pressure cut-off tee \-\> `1/2"` BSP to `1/4"` NPT `316SS` reducer into `Pumptec 107SS`.  
2. **Stage B — High-Pressure RO Loop (`55–58 bar` / `800–850 psi`):** `12V Pumptec 107SS (.105 cam)` on rubber anti-vibration bobbins \-\> `316SS` `1/4"` tee with `950–1,000 psi` relief valve \-\> `>= 60 cm` `1/4"` `316SS` braided PTFE hose \-\> `2.5" × 21"` (or `14"`) `1,000 psi` FRP vessel with `Dow FilmTec SW30-2521` (or `SW30-2514`).  
3. **Stage C — Brine & Chubby Apollo Batch Fill / Dispense:** Brine exits offset port through `0–100 bar` `316SS` glycerine gauge and `Genebre Art 2225` `1/4"` BSP `316SS` needle valve to above-waterline discharge. Product exits centre port (`0 bar`) through `HM Digital DM-2` TDS monitor \-\> `LZM-6T` (`3–30 L/hr`) flowmeter \-\> `3-way` sample/fill valve \-\> `3/8"` food-grade line to `Chubby Apollo #1` (and isolated `3/8"` branch to `Chubby Apollo #2` in the recommended `60 L` setup). Always keep the active Chubby Apollo's gas post open/vented (`0 bar`) while filling, dispense at `0.3–1.0 bar` (`5–15 psi`) via the floating silicone dip tube, and strap each `~30 kg` full vessel upright in a dark, low-and-central locker.  
4. **Stage D — Post-Tank Galley Taste Filter (\~£25–£45):** Standard `10"` (`1/2"` BSP) housing with a `10"` coconut-shell activated carbon block (or remineralising carbon cartridge) downstream of the tank/dispense line before the galley drinking tap.

---

## 5\. Direct 12V Electrical, Alpicool GE50 Hold & AI Automation Integration

- **Dedicated `12.8V` Circuit Separation:** Dedicated `10 mm² (8 AWG)` tinned marine cable from the `12.8V` house busbar through a `35A–40A` fuse/breaker to the watermaker switch panel (`Switch A`: `10A` breaker to `SEAFLO 51 12V` boost pump for RO runs and `3–5 min` carbon flushes; `Switch B`: `25A` breaker through `12V 30A` SPST relay \+ `10 psi` low-pressure cut-off switch to `12V Pumptec 107SS`), separate from the `Alpicool GE50 50L` and compute/cabin rails.  
- **Alpicool GE50 Pre-Chill, Hold & Restore (`ge50_inhibit_during_ro`):** Pulls `fridge_temp_c` and `fridge_target_c` before starting desalination, saves `fridge_pre_ro_saved_target_c`, drops `fridge_target_c` slightly lower to pre-chill if needed, holds compressor cycles (`ge50_inhibit_during_ro = 1`) during the active RO run (`watermaker_active == 1`), and restores `fridge_target_c` once complete.  
- **2-Cubby (`60 L`) Pacing & Post-Run Flush:** Fill one `30 L` Chubby per run during favourable solar/charging windows, open the `316SS` needle valve *before* shutting off `Switch B`, run a `3–5 minute` carbon-filtered flush via `Switch A`, and pickle with sodium metabisulfite if idle `> 7 days`.

---

## 6\. Complete Bill of Materials, UK Pricing & Supplier Links

| Item | Selected Specification | Qty (`2-Cubby 60L` Rec. / `1-Cubby 30L`) | Est. UK Price (Incl. VAT) | Supplier Link |
| :---- | :---- | :---- | :---- | :---- |
| **Chubby Apollo 30L Pressure Fermenter** | Mangrove Jack's 30L BPA-free PET batch tank (5 bar max, ball-lock gas/liquid posts \+ floating dip tube, £75.95 ea) | `2` (`60 L` Rec.) / `1` (`30 L` Option) | `£151.90` (`60 L`) / `£75.95` (`30 L`) | [Do it at Home UK](https://doitathome.co.uk/en/5250-chubby-apollo-30l-pressure-fermenter-9337310013477.html) |
| **12V High-Pressure Pump** | Pumptec 107SS (.105 cam, 12V DC), 316SS head, 1/4" FNPT | `1` | `~£480.00` | [LEDI Watermaker](https://lediwatermaker.com/) / [SteamX UK](https://www.steamx.co.uk/) |
| **12V Control Relay** | 12V DC 30A 4-pin SPST marine/auto relay \+ socket \+ flyback diode (for 10 psi dry-run cut-off) | `1` | `~£8.00` | Auto-electrical / marine supplier |
| **Seawater RO Membrane** | Dow FilmTec SW30-2521 (2.5" × 21", 12–20 L/hr) or SW30-2514 (2.5" × 14", 6–12 L/hr) | `1` | `£300.00` (`21"`) / `£324.00` (`14"`) | [GAPS Water Treatment](https://www.gapswater.co.uk/) |
| **1,000 PSI FRP Pressure Vessel** | 2.5" × 21" (or 14") 1,000 PSI FRP end-port membrane housing \+ mounting straps | `1` | `~£95.00–£120.00` (`21"`) / `~£206` (`14"`) | [AliExpress (2521 1000PSI FRP)](https://www.aliexpress.com/) |
| **Inline Flowmeter** | LZM-6T panel rotameter (3–30 L/hr water scale, 8 mm push-in) | `1` | `~£12.00–£18.00` | [AliExpress (LZM-6T 3-30 L/H)](https://www.aliexpress.com/) |
| **0–100 Bar Pressure Gauge** | Watson 63mm 316SS flange gauge (back entry, 1/4" BSP, glycerine-filled) | `1` | `£30.20` | [British Pneumatics](https://www.britishpneumatics.co.uk/) |
| **316SS Needle Valve** | Genebre Art 2225 1/4" BSP 316SS needle valve (6,000 PSI, PTFE seal) | `1` | `£31.53` | [ValvesTubesFittings](https://www.valvestubesfittings.co.uk/) |
| **Dual Inline TDS Monitor** | HM Digital DM-2 commercial dual inline TDS meter | `1` | `£34.98` | [Osmotics UK](https://www.osmotics.co.uk/) |
| **Low-Pressure Cut-Off Switch** | 1/4" quick-connect RO low-pressure switch (10 PSI) | `1` | `£9.95` | [Direct Water Filters](https://www.directwaterfilters.co.uk/) |
| **12V Boost / Lift Pump** | SEAFLO 51 Series 12V diaphragm pump (15 LPM / 4.0 GPM) | `1` | `£74.99` | [Thermo Technica](https://www.thermotechnica.co.uk/) |
| **Pre-Filter & Flush Housings** | 10" clear filter housings, 1/2" BSP (2× pre-filters \+ 1× carbon flush, £14.49 ea) \+ flush check valve | `3` | `£49.47` | [Finerfilters UK](https://www.finerfilters.co.uk/) |
| **Post-Tank Galley Taste Filter** | 10" housing (1/2" BSP) \+ coconut-shell activated carbon block / remineralising taste cartridge | `1` | `~£25.00–£45.00` | [Finerfilters UK](https://www.finerfilters.co.uk/) / [UK Water Filters](https://www.uk-water-filters.co.uk/) |
| **316SS Hose, Fittings & Relief** | 1/4" 316SS braided PTFE hoses, 316SS tees/reducers, 950–1,000 psi relief & `3/8"` 2nd-Cubby branch (`60 L`) | `Lot` | `~£145.00` (`60 L`) / `~£135.00` (`30 L`) | [Flowtech UK](https://www.flowtech.co.uk/) / [NERO Pipeline](https://www.nero.co.uk/) |
| **Offshore Spares Pack** | 5× 20µm \+ 5× 5µm filters, Pumptec KIT-B seal kit, 2× carbon blocks, O-rings & sodium metabisulfite | `1` | `~£120.00` | [SteamX UK (KIT-B)](https://www.steamx.co.uk/) / [UK Water Filters](https://www.uk-water-filters.co.uk/) |
