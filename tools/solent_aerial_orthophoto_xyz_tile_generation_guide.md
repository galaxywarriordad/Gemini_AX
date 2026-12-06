## **Latest Batch & Helper Script Update (build\_rgba\_3857.py)**

**1\. Helper Script Overview (build\_rgba\_3857.py)**

The new helper script build\_rgba\_3857.py is located in C:\\Users\\nick\_\\Desktop\\solent\_raw\_z12\_batch. Its standardized processing pipeline consists of:

1. **VRT Construction:** Builds a mosaic Virtual Dataset using gdalbuildvrt.exe.  
2. **Reprojection / Warping:** Warps RGB bands 1..3 only into EPSG:3857 via gdalwarp.exe without passing \-b 5 or \-co ALPHA=YES.  
3. **Color Interpretation Enforcement:** Applies gdal\_translate.exe to strictly enforce explicit Red, Green, Blue, and Alpha band interpretations.  
4. **Cleanup & Verification:** Removes only the explicit intermediate .tmp.tif file and verifies dataset integrity using gdalinfo.exe \-nomd.

**2\. Execution Commands (cmd.exe)**

Run the helper script directly from cmd.exe using the following single-line commands:

**20240620 25cm Batch:**

```sh
python build_rgba_3857.py --pattern "*20240620*25cm_res.ecw" --tag solent_2024_25cm --work-dir .
```

**2019 25cm Subset:**

```sh
python build_rgba_3857.py --pattern "*2019*25cm_res.ecw" --tag solent_2019_25cm --work-dir .
```

**3\. Updated Workflow & Output Requirements**

1. **Coastline and Port/Docking Priority:** Focus coverage on zoom levels z12-z16 for general coastal navigation/passage, and high-resolution z18-z19 clipped insets for targeted docking and marina facilities.  
2. **Transparent No-Data Handling:** Enforce transparent no-data (alpha \= 0\) across borders with automatic skipping for zero-alpha tiles during pyramid and tile generation.  
3. **Strict Shard Size Limits:** WebP-compressed .mbtiles shards must strictly remain under 25 MB (26,214,400 bytes) per shard for reliable deployment and synchronization.

# Solent Aerial Orthophoto XYZ Tile Generation Workflow

IMPORTANT NOTE: This project DOES NOT USE PNG’s in any part of the solution.  We use MBIttiles.  Disregard anything relating to the use of PNGs that were only used during the initial design phase to test the initial very early prototype.

## Introduction

This document outlines the end-to-end, repeatable process for acquiring high-resolution (`0.25m`) aerial orthophotos of the Solent and converting them into a lightweight, web-ready **XYZ tile set** (`WebMercatorQuad` / `EPSG:3857`) optimized for marine navigation and chart overlays.

To balance visual clarity, storage footprint, and GitHub repository constraints (such as the 100 MB single-file limit and repository file-count overhead), this pipeline uses a hybrid zoom strategy:

* **Wide Coastal & Passage Coverage (`z12`–`z16`):** Provides broad situational awareness across harbours, channels, drying banks, and anchorages at a modest file count (\~1,900 `.png` tiles).

* **Targeted High-Detail Docking Coverage (`z18`–`z19`):** Generated exclusively from small, clipped bounding boxes around marinas and pontoons so close-quarters berth detail does not bloat the wider tileset.

* **Single-Command Repeatable Batch Execution & Native Alpha Transparency:** Uses bilinear reprojection while preserving the source mosaic's native opacity band (`Band 5`) and applying `Red`, `Green`, `Blue`, and `Alpha` band color interpretations via `gdal_translate.exe` in a single chained batch execution so every region processes identically without multi-step manual intervention.

## Lessons Learned & Operational Guardrails (Hard-Won Rules)

Every rule below stems directly from a real failure mode encountered while building and rebuilding this pipeline. Do **not** deviate from them:

1. **Zero Destructive Directory or Wildcard Deletes (`rmdir /s /q`, `del /f /q *.*`, `del *.ecw`):**

   * *Lesson Learned:* Running `rmdir /s /q` on a working folder containing raw `.ecw` files permanently wiped out hours of manual downloads from the slow Defra portal.

   * *Rule:* Never issue recursive directory removals or broad wildcard deletes in source or working folders. Keep an untouched backup copy of raw `.zip` archives and `.ecw` files outside the working folder, and manage any manual cleanup explicitly yourself.

2. **Never Pass `-b 5` or `-co ALPHA=YES` to `gdalwarp`, and Set `Red`, `Green`, `Blue`, `Alpha` Color Interpretations via `gdal_translate.exe`:**

   * *Lesson Learned:* Even though the source VRT shows `Band 5 ... ColorInterp=Alpha (AllOpacity)`, `gdalwarp` automatically detects and copies that alpha band onto Band 4 (`Using band 5 of source image as alpha`). Passing `-b 1 -b 2 -b 3 -b 5` maps the alpha band twice, triggering `Warning 1: ... band 5: Band 4 was already identified as alpha band, and band 5 is now marked as alpha too`. Additionally, `gdalwarp.exe` does **not** accept `-colorinterp_1..4` CLI flags, and leaving color interpretation unset leaves `Band 1` tagged as `ColorInterp=Gray` and Bands 2–3 as `Undefined`.

   * *Rule:* Always pass `-b 1 -b 2 -b 3` **only** to `gdalwarp.exe` (never `-b 5`, never `-co ALPHA=YES`, and never `-colorinterp_1`), and immediately execute `gdal_translate.exe -of GTiff -colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER` inside the exact same `&&`\-chained batch command so every batch finishes in one step with uniform `Red`, `Green`, `Blue`, `Alpha` band tags.

3. **Always Initialize OSGeo4W Environment (`call C:\OSGeo4W\bin\o4w_env.bat >nul`) and Rely on Compiled GDAL Binaries Unless `python3-gdal` Is Confirmed Installed:**

   * *Lesson Learned:* Running `gdalbuildvrt.exe` without initializing `o4w_env.bat` causes the ECW plugin driver to fail to load, skipping every `.ecw` tile (`Warning 1: Can't open ... Skipping it`). Furthermore, `python3-gdal` (`_gdal*.pyd`) may not be installed in `C:\OSGeo4W`, causing inline Python `from osgeo import gdal` calls to fail with `ModuleNotFoundError: No module named 'osgeo'`.

   * *Rule:* Always start every batch command chain with `cd /d C:\Users\nick_\Desktop\solent_raw && call C:\OSGeo4W\bin\o4w_env.bat >nul` and use the compiled GDAL CLI binaries (`gdalbuildvrt.exe`, `gdalwarp.exe`, `gdal_translate.exe`, `gdalinfo.exe`) directly.

4. **Survey Years, Capture Dates, Resolutions, and Band Structures Vary Per Location—Never Assume a Single Uniform Year:**

   * *Lesson Learned:* Defra/Environment Agency aerial photography is flown per project/survey area rather than uniformly across all OS grid squares. A single download folder (`solent_raw`) can end up holding mixed batches such as `Ortho_RGB_*_20090819_*_25cm_res.ecw` (3-band 2009), `Ortho_RGBN_*_20220716_*_25cm_res.ecw` (`2022` `25cm`), `Ortho_RGBN_*_20220808_*_20cm_res.ecw` (`2022` `20cm`), and `Ortho_RGBN_*_20240620_*_25cm_res.ecw` (`2024` `25cm`).

   * *Rule:* Always filter `gdalbuildvrt` strictly by exact date and resolution (`*20240620*25cm_res.ecw`), and check **Select product**, **Select year**, and **Select resolution** per square in the Defra portal rather than assuming `2024` covers every square.

5. **Never Infer OS Grid Coverage or Gaps From `P` Sequence Numbers in Filenames:**

   * *Lesson Learned:* Defra `.ecw` filenames use internal project/tile sequence IDs (e.g., `Ortho_RGBN_P00115334_20240620_20240620_25cm_res.ecw`), not OS grid codes (`SU40ne`, `SZ59nw`, etc.). Non-sequential `P` numbers do not reliably tell you which 5km OS grid square is present or missing.

   * *Rule:* Verify spatial coverage and missing grid squares from actual dataset bounds (`gdalinfo` corner coordinates / spatial footprint) against the OS `SU`/`SZ` grid map rather than guessing from `P` numbers.

6. **Always Chain Multi-Step Windows `cmd.exe` Commands With `&&` (Never Rely on Multi-Line Paste):**

   * *Lesson Learned:* Pasting multiple lines into Windows Command Prompt (`cmd.exe`) can strip newlines and concatenate adjacent commands onto the end of a filename (e.g., `solent_2024_3857.tifC:\OSGeo4W\bin\gdalinfo.exe`), causing `gdalwarp` to misparse the output filename as a missing input dataset (`ERROR 4`).

   * *Rule:* Always join chained batch steps with `&&` on a single line so `cmd.exe` cannot merge arguments and aborts immediately if any stage fails.

7. **Mandatory `gdalinfo` Verification Gate at Batch Completion:**

   * *Lesson Learned:* Treating a batch as finished without verifying `EPSG:3857`, exact band count (`4`), and explicit `Red`, `Green`, `Blue`, `Alpha` color interpretations invites silent metadata drift when scaling across multi-region coastal/ocean batches.

   * *Rule:* End every batch chain with `gdalinfo.exe -nomd <output_3857_rgba.tif>` and confirm `Band 1 = Red`, `Band 2 = Green`, `Band 3 = Blue`, `Band 4 = Alpha`, and zero warnings before generating XYZ tiles.

## Prerequisites & Directory Layout

* **Software:** OSGeo4W Shell / Windows Command Prompt with compiled GDAL binaries (`gdalbuildvrt.exe`, `gdalwarp.exe`, `gdal_translate.exe`, `gdalinfo.exe`) and ECW plugin support enabled.

* **Protected Source Archive (Read-Only / Untouched Backup):** `C:\Users\nick_\Desktop\solent_archive_2024` (or an external drive). Keep all downloaded `.zip` archives and original extracted `.ecw` files untouched here so raw survey data is never lost.

* **Local Working Directory (Excluded from Git):** `C:\Users\nick_\Desktop\solent_raw`

  * Contains staged `.ecw` tiles (in British National Grid, `EPSG:27700`), the `solent_2024.vrt` virtual mosaic, and large reprojected GeoTIFFs (`>7 GB`).

  * **Mixed-Batch Staging Note:** `C:\Users\nick_\Desktop\solent_raw` may contain multiple survey dates/resolutions (e.g., `20090819` `RGB`, `20220716` `25cm`, `20220808` `20cm`, and `20240620` `25cm`). Do **not** delete non-target files; filter `gdalbuildvrt` strictly using `*20240620*25cm_res.ecw`.

* **Tile Output Directory (Publishable to Git):** `C:\Users\nick_\Desktop\solent_tiles_2024`

  * Contains only the final `z/x/y.png` tile hierarchy.

## Step 1: Source Data Acquisition & Staging

### Download Portal URLs

* **Defra Data Services Platform — Survey Data Download Portal:** `https://environment.data.gov.uk/survey` (also accessible via `https://environment.data.gov.uk/DefraDataDownload/?Mode=survey`)

* **Dataset Metadata Record (data.gov.uk):** `https://www.data.gov.uk/dataset/4921f8a1-d47e-458b-873b-2a489b1c8165/vertical-aerial-photography`

### Area of Interest Coordinates (The Solent)

* **British National Grid (`EPSG:27700`) Full Solent Bounding Box:**

  * **Easting (`X`):** `432000` m to `472000` m (covers Hurst Spit / Western Solent through Southampton Water, Cowes, Spithead, Portsmouth Harbour, Langstone Harbour, and Chichester Harbour entrance)

  * **Northing (`Y`):** `82000` m to `112000` m

  * **Core Central Solent / Southampton Water / Portsmouth Subset (`EPSG:27700`):** `440000` m to `468000` m Easting, `88000` m to `108000` m Northing

* **WGS84 (`EPSG:4326`) Equivalent Bounding Box:**

  * **Longitude:** `-1.5500°` (`1°33'00"W`) to `-0.9800°` (`0°58'48"W`)

  * **Latitude:** `50.7350°` (`50°44'06"N`) to `50.9300°` (`50°55'48"N`)

### Exact **Download** Panel Controls (**Select product**, **Select year**, **Select resolution**)

1. **Select product:** Choose **`Vertical Aerial Photography Tiles RGBN`** (the 4-band Red, Green, Blue, Near-Infrared tile product). Do not leave it on default LiDAR point cloud.

2. **Select year:** Check **Select year** per area/square—it frequently defaults to **`2019`** or varies by project flight. Select **`2024`** where available (matching `20240620` in the filenames), and note any squares that only offer other years or no coverage.

3. **Select resolution:** Choose **`0.25m`** (`25cm` per pixel) rather than `0.20m` (`20cm`) so pixel spacing remains uniform across the mosaic.

4. **Download & Extraction Checks:** Wait for archive preparation after clicking a tile link or **Download All**, extract into `C:\Users\nick_\Desktop\solent_archive_2024` as an untouched backup, copy `.ecw` files to `C:\Users\nick_\Desktop\solent_raw`, and re-download any `.zip` that failed or extracted incompletely.

## Step 2: Single-Command Repeatable Batch Pipeline (`.vrt` \-\> `EPSG:3857` GeoTIFF \-\> Explicit RGBA \-\> `gdalinfo`)

Execute the entire mosaic, reprojection, color-interpretation tagging, and verification sequence as **one repeatable `&&`\-chained command** per batch using `gdal_translate.exe`:

```
cd /d C:\Users\nick_\Desktop\solent_raw && call C:\OSGeo4W\bin\o4w_env.bat >nul && gdalbuildvrt.exe solent_2024.vrt *20240620*25cm_res.ecw && gdalwarp.exe -overwrite -s_srs EPSG:27700 -t_srs EPSG:3857 -b 1 -b 2 -b 3 -r bilinear -multi -wo NUM_THREADS=ALL_CPUS -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_2024.vrt solent_2024_3857.tif && gdal_translate.exe -of GTiff -colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_2024_3857.tif solent_2024_3857_rgba.tif && gdalinfo.exe -nomd solent_2024_3857_rgba.tif

```

### How Each Stage in the Single-Command Chain Works

1. **`cd /d C:\Users\nick_\Desktop\solent_raw && call C:\OSGeo4W\bin\o4w_env.bat >nul`**: Sets the working directory, suppresses noisy batch echo output, and initializes the OSGeo4W environment so the ECW plugin driver (`gdalbuildvrt.exe`) and compiled GDAL binaries load reliably.

2. **`gdalbuildvrt.exe solent_2024.vrt *20240620*25cm_res.ecw`**: Builds the `EPSG:27700` virtual mosaic strictly from the `20240620` `25cm` `.ecw` tiles.

3. **`gdalwarp.exe -overwrite -s_srs EPSG:27700 -t_srs EPSG:3857 -b 1 -b 2 -b 3 -r bilinear -multi -wo NUM_THREADS=ALL_CPUS -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_2024.vrt solent_2024_3857.tif`**: Reprojects RGB bands `1`–`3` to `EPSG:3857` (`WebMercatorQuad`) while automatically carrying source Band 5 (`AllOpacity`) onto Band 4 (`Alpha`) without duplicate-alpha warnings.

4. **`gdal_translate.exe -of GTiff -colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha -co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER solent_2024_3857.tif solent_2024_3857_rgba.tif`**: Writes the tiled, DEFLATE-compressed `BIGTIFF=IF_SAFER` output with explicit `Red`, `Green`, `Blue`, and `Alpha` band color interpretations using the compiled `gdal_translate.exe` binary.

5. **`gdalinfo.exe -nomd solent_2024_3857_rgba.tif` (Mandatory Verification Gate)**: Confirm:

   * Coordinate System is `WGS 84 / Pseudo-Mercator` (`EPSG:3857`).

   * **Band 1:** `ColorInterp=Red`

   * **Band 2:** `ColorInterp=Green`

   * **Band 3:** `ColorInterp=Blue`

   * **Band 4:** `ColorInterp=Alpha`

## Step 3: Local XYZ Tiling Notes (`gdal2tiles.py` Requires `python3-gdal`)

Because `python3-gdal` (`_gdal*.pyd`) was not detected under `C:\OSGeo4W` in the environment check, `gdal2tiles.py` (which imports `osgeo.gdal`) will fail unless `python3-gdal` is installed in OSGeo4W or an alternative tile-generation tool is used.

If `python3-gdal` is later installed in OSGeo4W, `solent_2024_3857_rgba.tif` serves as the `EPSG:3857` `RGBA` input for standard XYZ tile generation (`--xyz`, `-z 12-16` for wide coastal coverage, and `-z 18-19` only on clipped marina/docking subsets).
