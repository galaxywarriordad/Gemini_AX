## Marine Tools (`tools/`)

End-to-end utilities supporting raw Defra/Environment Agency `.ecw` orthophoto conversion, `MBTiles` slice generation, spatial shard indexing, offline map packs, and low-bandwidth Met Office Coast & Sea / UKV cache synchronization for `Gemini_AX` / `Marine_AX`.

---

### ECW File (`.ecw`) to `EPSG:3857` RGBA GeoTIFF Conversion

Defra / Environment Agency aerial orthophoto tiles (`Ortho_RGBN_*.ecw`) are delivered in British National Grid (`EPSG:27700`) and often span mixed survey dates, resolutions, and band schemas (e.g., `20220808` `20cm` 4-band RGBN vs. `20240620` `25cm` with an embedded 5th `AllOpacity` band). Because `gdalbuildvrt.exe` skips tiles when band color interpretations differ (`expected Undefined, got Alpha`), each uniform survey batch must be built into its own `.vrt` before warping into a single `EPSG:3857` 4-band RGBA GeoTIFF.

#### Key Conversion Rules

* **Initialize OSGeo4W First:** Run inside the OSGeo4W Shell (or call `C:\OSGeo4W\bin\o4w_env.bat`) so the ECW plugin driver and compiled GDAL binaries (`gdalbuildvrt.exe`, `gdalwarp.exe`, `gdal_translate.exe`, `gdalinfo.exe`) load properly.
* **Separate VRTs per Uniform Survey Batch:** Build one `.vrt` per capture date/resolution (`Ortho_RGBN_*20220808*.ecw`, `Ortho_RGBN_*20240620*.ecw`) so `gdalbuildvrt.exe` never skips mixed-schema tiles.
* **Synthesize Alpha & Enforce Explicit RGBA Tags:** Warp all VRTs together into `EPSG:3857` with `-r bilinear -dstalpha` (never `-b 5` or `-co ALPHA=YES`), then tag channels explicitly via `gdal_translate.exe` (`-ot Byte -b 1 -b 2 -b 3 -b 4 -colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha`).
* **Mandatory Verification Gate:** Always finish with `gdalinfo.exe -nomd` and verify `WGS 84 / Pseudo-Mercator` (`EPSG:3857`) and `Band 1 = Red`, `Band 2 = Green`, `Band 3 = Blue`, `Band 4 = Alpha` before slicing.

#### Single-Line Chained Command (Windows / OSGeo4W)

```cmd
cd /d "C:\Users\nick_\Desktop\solent_raw_z12_batch" && call "C:\OSGeo4W\bin\o4w_env.bat" >nul && gdalbuildvrt.exe -overwrite solent_2022.vrt Ortho_RGBN_*20220808*.ecw && gdalbuildvrt.exe -overwrite solent_2024.vrt Ortho_RGBN_*20240620*.ecw && gdalwarp.exe -overwrite -s_srs EPSG:27700 -t_srs EPSG:3857 -r bilinear -dstalpha -multi -wo NUM_THREADS=ALL_CPUS -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_2022.vrt solent_2024.vrt solent_all_3857.tif && gdal_translate.exe -ot Byte -b 1 -b 2 -b 3 -b 4 -colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_all_3857.tif solent_all_3857_rgba.tif && gdalinfo.exe -nomd solent_all_3857_rgba.tif
```

---

### `generate_z12_mbtiles.py`

Generates `z12` `WEBP` `.mbtiles` slices (`QUALITY=75`) from a 4-band `EPSG:3857` `RGBA` GeoTIFF (`solent_all_3857_rgba.tif`), skipping empty-alpha tiles, enforcing the `25 MB` (`26,214,400`-byte) slice ceiling, inverting XYZ rows to TMS (`tile_row = (2**zoom - 1) - y`), and writing `charts_manifest.json`.

* **25 MB Hard Slice Cap:** Rolls over into `p02`, `p03`, ... before exceeding `26,214,400` bytes (`25 MB`) and omits empty/zero-tile slices.
* **TMS & WEBP Encoding:** Warps `256 × 256` `z12` tiles in `/vsimem/`, drops tiles where `alpha <= 0` everywhere, encodes non-empty tiles as `WEBP`, and stores TMS `tile_row = (2**zoom - 1) - y`.
* **Manifest & Integrity (`charts_manifest.json`):** Records slice filenames, zoom metadata, WGS84 and tile bounds, tile counts, byte sizes, and SHA-256 digests.

#### Usage

Run inside the OSGeo4W environment after verifying `EPSG:3857` 4-band (`Red`, `Green`, `Blue`, `Alpha`) output via `gdalinfo.exe -nomd`:

```sh
python tools/generate_z12_mbtiles.py
```

---

### `build_mbtiles_shards.py`

Generates a root `manifest.json` (`schemaVersion: 2`) and per-band shard files under `shards/` by inspecting existing `.mbtiles` tile slices in a target layer directory (such as `ui_preview/public/OSM`, `charts`, or `aerial`).

#### Shard Bands & Zoom Rules

* **Passage (`shards/passage_z10_z16.json`):** Indexes passage and coastal approach slices (`z10–z16`) used during active watchkeeping.
* **Detail (`shards/detail_z18.json`):** Indexes high-resolution harbour and approach slices (`z18`).
* **Ocean Fallback (`shards/ocean_z08.json`):** Indexes `z08` (`ocean_fallback`) slices kept for broader voyage/trip planning while excluded from live Monitor 1 watchkeeping.

#### Usage

Run when `.mbtiles` slices are added, removed, or renamed on disk and you want updated `manifest.json` and `shards/*.json` entries with tile bounds, tile counts, and file sizes:

```sh
python tools/build_mbtiles_shards.py ui_preview/public/OSM --source osm --default-zoom 12
```

---

### `ukmo_cache_fetch.py`

Standard-library-only Python collector (`urllib.request`, `gzip`, `html.parser`, `hashlib`) that fetches, compresses, and atomically caches Met Office Coast & Sea bulletins, coastal observations, surface pressure charts, and UKV model metadata into `ui_preview/public/ukmo_cache/`.

#### Key Features

* **Zero External Dependencies:** Runs anywhere with Python 3.9+ without `pip install`.
* **Wire Compression (`gzip`):** Sends `Accept-Encoding: gzip`, decompresses payloads transparently, and logs exact over-the-air transfer sizes (`transferStats.wireBytes` and `wireKiB`) in `manifest.json` to minimize metered offshore Starlink usage.
* **Geolocation & NAVTEX Resolver:** Resolves vessel coordinates to the corresponding UK Met Office Shipping Area, Inshore Waters stretch, METAREA high-seas region, and NAVTEX transmitter—defaulting to the Solent (`50.8020°N, 001.1350°W` · Shipping: `Wight` · Inshore: `Lyme Regis to Selsey Bill` · TX: `Niton [I]` · `518 kHz`) when no live GNSS fix is supplied.
* **Atomic Cache Writes:** Writes to `.tmp` and swaps via `os.replace` only when SHA-256 digests change, ensuring a failed offshore fetch never corrupts existing offline charts or bulletins.
* **Kindle Repeater Payload:** Generates a concise `kindleSummary` string in `manifest.json` for the `792×272` / Kindle e-paper repeater displays.

#### Tiered Sync Schedule (`--tier`)

Aligned to Met Office UTC release cycles:

* **`fast` (15-min cycle):** Coastal observations, rainfall radar, and lightning metadata.
* **`ukv` (1-hour cycle):** UKV deterministic layers (`weather-symbols`, `wind-speed-and-direction`, `wind-gust-and-direction`, `precipitation-type`, `cloud-amount-total`, `temperature`) with vessel-centered dynamic bbox.
* **`synoptic` (3-hour cycle):** Surface Pressure chart discovery and local raster caching (`surface-pressure`).
* **`bulletins` (6-hour cycle):** Inshore Waters, Shipping Forecast, High Seas Forecast, Beach & Tides, Extended Outlook, and Beaufort Scale Guide (stripped of navigation chrome).
* **`departure` (default):** Forces a full pre-departure refresh across all 10 layers and 6 bulletins, writing a `departureCheck` readiness flag (`departureReady: true/false` + any missing/stale items) into `manifest.json`.

#### CLI Usage

Pre-departure full verification (defaults to Solent `50.8020, -1.1350`):

```sh
python tools/ukmo_cache_fetch.py --tier departure
```

Custom GNSS position (e.g., Plymouth / Western Approaches):

```sh
python tools/ukmo_cache_fetch.py --tier bulletins --lat 50.3650 --lon -4.1420
```

Custom output directory:

```sh
python tools/ukmo_cache_fetch.py --tier departure --out-dir ui_preview/public/ukmo_cache
```

#### GitHub Actions & Offshore Linux Hardening

* **GitHub Actions (`.github/workflows/ukmo-cache-sync.yml`):** Runs automatically at `00:25`, `06:25`, `12:25`, and `18:25` UTC and exposes a manual **Run workflow** (`workflow_dispatch`) button with `tier: departure` before slipping lines.
* **Offshore Firewall (`etc/nftables.offshore.conf`):** On the custom Linux bridge node, outbound WAN access is locked down by kernel socket UID (`meta skuid 950` for system user `marine-sync`), allowing local bridge LAN (`192.168.0.0/16`), DNS (`53`), NTP (`123`), and HTTPS/SMTPS/IMAPS (`443`, `465`, `993`) exclusively for `marine-sync` while dropping all background OS/daemon WAN traffic.
