# ⛵ Piccolo-AX Marine (`MARINE-LITE`) Dual Cabin Screen User Guide

This guide covers navigation, layout, and watchkeeping functions for the **two main cabin displays** (`Monitor 01` and `Monitor 02`, each `1920×1280` `15:10`, dry cabin only) in **Transit** and **Docked · Mode 3** preview states, excluding the exterior e-paper repeater while it is being refined. 🧭

---

## 1. 🖥️ Workspace Shell & Shared Controls Above the Monitors

Before using the two cabin monitors, the surrounding workspace bar provides global watch context and preview controls:

* **Operating Mode (`Transit` vs. `Docked · Mode 3`)** ⚓
  * **Transit:** Default navigation-first mode; `Watch` is active on Monitor 02, and games/desktop views are locked.
  * **Docked · Mode 3:** Calm cabin mode (`3A · Games`, `Audio`, `3C · Desktop`); navigation is set aside while the independent watchkeeper (`Cubie A5E`) remains on duty.
* **Display Theme & Alert State** 🌓
  * Cycles `Day`, `Night Dim`, and `Alert Wake` (selecting `Alert Wake` suspends audio playback and highlights high-urgency alert framing).
* **Scenario & Feed Watchdog Strip** 📡
  * Switch scenario presets (`Normal Passage`, `Shoal Alert`, `Shock / MOB`), toggle `Tick: ON/OFF`, or test live vs. stale feeds.
  * Displays stream freshness and status pills for `GNSS` (`<=5s`), `NAV/WND` (`<=2s`), `AIS` (`<=600s`), `MSI` (`<=4h`), `WGS84`, and `TIDE`.
* **Independent Watchkeeper Guarantee** 🛡️
  * One-way, read-only/advisory telemetry flow from the `Cubie A5E` watchkeeper with no return handshakes or autopilot/relay actuation.

---

## 2. 🗺️ Monitor 01 — Primary · Chartplotter (`15:10`)

**Monitor 01** is dedicated to spatial chart context and route progress during transit.

### Navigation & Interaction 🖱️
* **Chart & Overlay Controls:** Use the chart toolbar/layer controls and orientation/safety settings (such as `North-Up`, draft + buffer safety depth, four-colour depth, soundings, and CPA/AIS/MSI layers) to read spatial hazards clearly without cluttering Monitor 02.
* **Expand / Status Actions:** Use the bottom card expand control to inspect the current display and telemetry status message.

### Functions & Readouts 📊
* **Chart & Route Picture:** Displays chart contours, depth/safety cues, own-ship heading/track, and traffic/CPA markers in **Transit** mode.
* **Bottom Telemetry Strip:** Shows live/simulated own-ship `SOG`, `COG`, active waypoint (`WP`, distance in `nm`, `TTW`, and `ETA UTC`), chart scale, tide status, and `Backup Aid · Listen-Only`.
* **Footer Summary & Watchdog Bar:** Reports tracked target count, nearest `CPA` (`<1.0` alert threshold), `UDP` simulated feed state, and watchdog status (`STALE WATCHDOG · NO LIVE FEED` when stale).
* **Docked · Mode 3 State:** Replaces active navigation on Monitor 01 with a calm docked stand-down card while watchkeeping continues in the background.

---

## 3. 🎛️ Monitor 02 — Secondary · Single-Focus Switcher (`15:10`)

**Monitor 02** defaults to **`Watch`** in Transit and acts as a single-focus view switcher for watch synthesis, CPA, helm vectors, weather/squalls, water/cold-chain/runway, chart deck, profile, subsystems, and audio.

### Navigation & Tab Switching 🔀
* **Top Tab Strip (Transit):** `Watch` | `AIS/CPA` | `Charts` | `Helm` | `Weather` | `Water/Pumps` | `OpenCPN` | `Subsystems` | `Audio`
* **Horizontal Swipe / Drag:** Drag left or right across Monitor 02 to step sequentially through tabs (`cycleSecondaryView`).
* **Quadrant Jump Buttons (`Watch`):** Each quadrant on `Watch` includes a direct jump button (`AIS/CPA →`, `Helm →`, `Weather →`, `Water/Pumps →`) to open the corresponding detailed view in one click.

### `Watch` (Default Transit Screen — 4-Quadrant Grid) 👀
Designed for at-a-glance situational awareness without tuning sliders on the main canvas:

1. **`1 · CPA GUARD` (Top-Left)** 🚢
   * **Controls:** Range buttons (`5nm`, `10nm`, `15nm`), selectable target markers/readouts, and `AIS/CPA →` jump button.
   * **Readouts:** Polar range rings with `1.0 NM CPA` boundary, target range/bearing, own-ship vector, `CPA` (`nm`), `TCPA`, count of targets `<1.0NM`, stream freshness (`AIS` age, `WGS84`), and watch state (`LIVE CPA ALERT`, `AIS STALE — UNVERIFIED CLOSING`, `OWN-SHIP FIX/NAV DELAYED`, or `NOMINAL_WATCH`).
2. **`2 · SET/DRIFT & SHOAL` (Top-Right)** 🌊
   * **Controls:** `Helm →` jump button.
   * **Readouts:** Polar vector plot of `HDG`, `COG`, `SET` & `DRIFT`, and shoal contour bearing, paired with `HDG/COG`, `STW/SOG`, `SET/DRF`, under-keel clearance (`UKC`), and `SHOAL` / tide verification status.
3. **`3 · WEATHER & SQUALL` (Bottom-Left)** ⛈️
   * **Controls:** `Weather →` jump button.
   * **Readouts:** Polar wind/gust vector and `BARO 3H` tendency indicator, plus wind/gust spread, `3H ΔP` (`hPa/3h`), multi-model summary (`MET·OM·EUM`), station barometric pressure (`hPa`), and squall/watch cue.
4. **`4 · HELM & PASSAGE` (Bottom-Right)** 🧭
   * **Controls:** `Helm →` jump button.
   * **Readouts:** Compact passage vector diagram (`HDG`, `COG`, `SET`) and quick readout stack (`HDG/COG`, `STW/SOG`, `SET/DRF`, `UKC`, and `SHOAL` alert level).

### Secondary & Drill-Down Tabs on Monitor 02 🗂️
* **`AIS/CPA`:** Interactive radar plot (`5nm` / `10nm` / `15nm`), six selectable targets, closing/CPA/TCPA classification, stream freshness badges, and listen-only advisory note. 🚨
* **`Charts`:** Swipeable/button-switched chart deck (`Coastal`, `Harbour`, `Routeing`) with chart scale, orientation, safety depth, and toggleable CPA overlay. 🗺️
* **`Helm`:** Full `SailSteer` rose, depth gauge, speed gauge (`STW` vs. `SOG`), attitude/GNSS summary, keel clearance, set/drift, and tide verification pill. ⛵
* **`Weather`:** Detailed wind, gust spread, 3-hour barometric tendency editing/history, squall/watch flags, and multi-model forecast comparison. 🌦️
* **`Water/Pumps`:** House-bank runway dial (`Fogstar Drift 12V 280Ah`, `2,867 Wh` @ 80% DoD), solar vs. load balance, `65L` freezer (`45W` Eco) + `0W` coolbox status, RO watermaker & `freezer_inhibit` state, and `Cold & RO Surplus` / `Bilge & Pump Cycles` tabs. 🔋💧
* **`OpenCPN`:** Navigation profile settings (`North-Up` / orientation, draft, safety buffer, depth/sounding/label/anchoring options). ⚙️
* **`Subsystems`:** Read-only vessel subsystem health and status across navigation, weather/MSI, and power/comms. 🧩
* **`Audio`:** `FLAC_AX` exclusive-DAC now-playing panel with track/album/spec metadata, progress/elapsed/duration readout, `Prev` / `Play` or `Pause` / `Next` transport buttons, and alert-wake suspension. 🎵
