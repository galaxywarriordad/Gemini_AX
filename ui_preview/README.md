# Gemini_AX / Marine_AX (v5.68)

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Display Topology:** *"A clear view. A quieter passage."* — Two `1920×1280` (`15:10`) cabin monitors. One `792×272` 1-bit exterior repeater. One optional Kindle display.

---

## Core Architecture & Guardrails

* **Target Vessels:** 26–40 ft cruising yachts (including hulls 8+ years old).
* **Watchkeeper Node:** Radxa Cubie A5E (`A5E 2GB-A527`, `Piccolo-2go` Marine `<140 MB` SquashFS zstd, `1024 MB` LZ4 ZRAM, `/dev/watchdog`) + screwed-down `256 GB` SK hynix BC711 NVMe in an `IP65/IP67` box with bottom glands and `100–150 mm` drip loops; `microSD` empty in active duty; `Wi-Fi 6` `rfkill`-blocked offshore.
* **Indoor-Only Rule:** `15.6"` touch monitors, Victron SmartSolar MPPT `100/30`, and `IP20` boards remain strictly inside the dry cabin.
* **GPU Policy:** Low-profile `70W` NVIDIA `RTX 3050 6GB` is the default marine GPU profile (with `GTX 980 Ti` and `GTX 1660-series` supported).
* **Power & Cold Chain:** Fogstar Drift `12V 280Ah` (`~2,867 Wh` @ 80% DoD, `>0°C` charge guard) + `250W–300W` solar; `65L` portable freezer (`-18.0°C`, Eco `45W`, `>=10–15 cm` vent clearance, `freezer_inhibit_during_ro`) + `0W` `36QT` coolbox.
* **Water & Steering:** `0W` manual foot-pump -> `Chubby 1` -> `12V` RO (`Pumptec 107SS` + `SEAFLO 51` + `SW30-2521`) -> `Chubby 2` (`<50%` RO kick-in); `0W` 316L Hebridean windvane (Qty 2 spares) mutually exclusive with Pypilot (`StandbyAtBoot`).
* **Safety:** Backup Aid · Listen-Only · `NO_AUTOPILOT_WRITE` · `StandbyAtBoot`.

---

## UI Preview & Kindle PW3 Workspace (`ui_preview/`)

* **React / Vite Application (`ui_preview/src/`):**
  * `ui_preview/src/App.tsx` — Main workspace switcher (`Overview`, `Displays`, `E-paper`, `Kindle PW3`, `Power & system`, `Settings`).
  * `ui_preview/src/components/KindleWorkspaceView.tsx` — Dedicated Kindle Paperwhite 3 (`6"`, `1448×1072`, `300 PPI`) workspace featuring the **Part A & Part B Doc Hub** with clickable `.md` notes, **Checklist & Water** (`Pre-Sail (9)` / `Post-Sail (7)` + `<50%` RO schedule), **Route & Map** (`Zoom 10` / `Zoom 8`), and **Meal Plan**.
  * `ui_preview/src/components/App_epaper.tsx` — Dedicated `792×272` 1-bit exterior cockpit repeater (`View 2 · Basic`, `View 1 · Advance`, `View 3 · Menu & Rot`), strictly isolated from the Kindle workspace.
  * `ui_preview/src/components/Icons.tsx` — Shared UI icon set (`grid`, `monitor`, `sun`, `book`, `power`, `sliders`, `bell`, `refresh`).
* **Standalone HTML Workbench (`ui_preview/public/piccolo_ax_epaper_workbench.html`):**
  * Self-contained browser workbench separating `KindleApp` (`6"`) and `RepeaterApp` (`792×272`).
* **Kindle Offline Pack Index:**
  * [`docs/marine/kindle-offline-pack-index-v5_68.md`](docs/marine/kindle-offline-pack-index-v5_68.md) — Complete Part A (16 files) and Part B (10 files) USB staging guide (`WIFI_NO_NET_PROBE` on USB root, `~ds` screensaver awake).
