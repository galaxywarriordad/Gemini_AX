# Data Sources & Attribution Reference (`Gemini_AX` / `Marine_AX`)

**Repository Licence:** `GNU General Public License v3.0 (GPLv3)` (`galaxywarriordad/Gemini_AX`)

This repository contains **source code and onshore fetch/build tooling only**. Maps, charts, bathymetric grids, and tidal datasets are **not** bundled in this repository; they are pulled locally onshore under each upstream provider's terms.

> **Pre-Launch Boundary:** Keep any experimental, pre-processed, or derivative dataset artifacts in a **separate dedicated repository** under an appropriate licence rather than committing them into this `GPLv3` source tree.

---

## 1. Upstream Open Data Sources (Pulled Onshore)

| Dataset / Service | Upstream Source | Licence / Terms | Notes |
| :--- | :--- | :--- | :--- |
| **Charts & Seamarks** | [OpenStreetMap](https://www.openstreetmap.org/) / [OpenSeaMap](https://www.openseamap.org/) | `ODbL` / `CC-BY-SA` | Packaged locally into `.mbtiles` slices (`./OSM/`). |
| **Bathymetry** | [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry) | `CC-BY-4.0` | Coastal seabed contours and narrows cross-sections. |
| **UK Coastlines** | [Ordnance Survey (OS) OpenData](https://www.ordnancesurvey.co.uk/products/os-open-data) | `OGL` (Open Government Licence) | High/low-water shoreline geometry and constriction widths. |
| **UK Tide Gauges** | [BODC](https://www.bodc.ac.uk/) & [Environment Agency Hydrology API](https://environment.data.gov.uk/hydrology) | `OGL` | 15-min sea-level series for `UTide` harmonic fits and surge residuals. |
| **Global Harmonics** | [Open Waters / Slackwater](https://github.com/open-waters) (`TICON-4` / `GESLA-4`) | Permissive OSS / Open Data | Baseline global harmonic constituents. |
| **Gridded Tides & Streams** | [AVISO+ FES2022 / FES2014](https://www.aviso.altimetry.fr/) (`CNES PyFES`) | Open Scientific (Free registration required) | Regional tidal elevation and $u/v$ current slices (`./tide_cache/`). |
| **Marine Weather & MSI** | [Met Office DataHub / Inshore Waters](https://www.metoffice.gov.uk/) & Coastal MSI Feeds | `OGL` / Public Safety Broadcast | Scheduled onshore/Starlink pulls (`./ukmo_cache/`, `<= 4h` watchdog). |

---

## 2. Export & Share Attribution Stamp

When exporting or sharing screenshots, GPX tracks, chart views, or offline reports, retain the one-line attribution stamp so upstream credits travel with the output:

```text
Sources: OpenStreetMap/OpenSeaMap (ODbL), EMODnet Bathymetry (CC-BY-4.0), OS OpenData, BODC/EA & Met Office (OGL), AVISO+ FES. Backup aid only — not for primary navigation.
```

---

## 3. Software Dependency Check (`GPLv3`)

* **Runtime (`ui_preview`):** `React`, `Vite`, `MapLibre GL`, `sql.js` (`MIT` / `BSD-3-Clause`) — compatible with `GPLv3`.
* **Offline Compute (`Intel` Node):** `UTide` (`MIT`), `PyFES` (`BSD-3-Clause` / `GPL`), `GDAL` (`MIT/X11`) — invoked offline via batch scripts; avoid introducing `GPLv2-only` or proprietary dependencies into `Gemini_AX`.
