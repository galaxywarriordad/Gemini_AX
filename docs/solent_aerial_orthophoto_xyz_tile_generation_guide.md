# Solent Aerial Orthophoto XYZ Tile Generation Workflow

## Introduction

This document outlines the end-to-end process for acquiring high-resolution (`0.25m`) aerial orthophotos of the Solent and converting them into a lightweight, web-ready **XYZ tile set** (`WebMercatorQuad` / `EPSG:3857`) optimized for marine navigation and chart overlays.

To balance visual clarity, storage footprint, and GitHub repository constraints (such as the 100 MB single-file limit and repository file-count overhead), this pipeline uses a hybrid zoom strategy:
* **Wide Coastal & Passage Coverage (`z12`–`z16`):** Provides broad situational awareness across harbours, channels, drying banks, and anchorages at a modest file count (~1,900 `.png` tiles).
* **Targeted High-Detail Docking Coverage (`z18`–`z19`):** Generated exclusively from small, clipped bounding boxes around marinas and pontoons so close-quarters berth detail does not bloat the wider tileset.
* **Single-Pass Resampling & Alpha Transparency:** Uses cubic reprojection with an explicit destination alpha channel (`-dstalpha`) so out-of-footprint mosaic boundaries render cleanly as transparent pixels over marine charts rather than solid white blocks.

---

## Prerequisites & Directory Layout

* **Software:** OSGeo4W Shell / GDAL (`gdalbuildvrt`, `gdalwarp`, `gdal raster tile`, `gdalinfo`) with ECW plugin support enabled.
* **Local Working Directory (Excluded from Git):** `C:\Users\nick_\Desktop\solent_raw`
  * Contains raw `.ecw` tiles (in British National Grid, `EPSG:27700`), intermediate `.vrt` mosaics, and large reprojected GeoTIFFs (`>7 GB`).
* **Tile Output Directory (Publishable to Git):** `C:\Users\nick_\Desktop\solent_tiles_2024`
  * Contains only the final `z/x/y.png` tile hierarchy.

### Environment Setup (OSGeo4W / Windows Command Prompt)

Before running any GDAL commands, configure the ECW driver path and GDAL data directory:

```bat
set GDAL_DRIVER_PATH=C:\OSGeo4W\apps\gdal\lib\gdalplugins
set GDAL_DATA=C:\OSGeo4W\apps\gdal\share\gdal
cd /d C:\Users\nick_\Desktop\solent_raw
```

---

## Step 1: Source Data Acquisition

1. Download the `0.25m` aerial orthophoto tiles (`.ecw` format, e.g., the `20240620` Solent survey cohort) from the coastal monitoring / survey repository.
2. Store all `.ecw` files (and accompanying `.ers` / `.tab` / `.xml` sidecars) inside `C:\Users\nick_\Desktop\solent_raw`.
3. Confirm GDAL can read the ECW format and verify the source coordinate reference system (`EPSG:27700`):
   ```bat
   C:\OSGeo4W\bin\gdalinfo.exe <sample_tile>.ecw
   ```

---

## Step 2: Build a Virtual Mosaic (`.vrt`)

Combine the individual `.ecw` survey tiles into a single lightweight XML Virtual Raster (`solent_2024.vrt`) without duplicating raw pixel data:

```bat
C:\OSGeo4W\bin\gdalbuildvrt.exe solent_2024.vrt *.ecw
```

* **Verification:** Run `C:\OSGeo4W\bin\gdalinfo.exe solent_2024.vrt` to confirm combined bounds, `EPSG:27700` projection, and band layout.

---

## Step 3: Reproject to Web Mercator (`EPSG:3857`) With Alpha Transparency

Reproject the `EPSG:27700` virtual mosaic into `EPSG:3857` (`WebMercatorQuad`) as a tiled, LZW-compressed BigTIFF.

Key flags used for visual quality and clean chart overlays:
* `-b 1 -b 2 -b 3`: Extracts the true-color RGB bands.
* `-dstalpha`: Generates a 4th alpha transparency band so areas outside the survey footprint are transparent rather than solid white (`255,255,255`).
* `-r cubic`: Applies high-quality cubic resampling in a single pass.
* `-multi -wo NUM_THREADS=ALL_CPUS`: Accelerates warping across all CPU cores.

```bat
C:\OSGeo4W\bin\gdalwarp.exe -s_srs EPSG:27700 -t_srs EPSG:3857 -b 1 -b 2 -b 3 -dstalpha -r cubic -multi -wo NUM_THREADS=ALL_CPUS -co TILED=YES -co COMPRESS=LZW -co BIGTIFF=IF_SAFER solent_2024.vrt solent_2024_3857_rgba.tif
```

* **Verification:** Run `C:\OSGeo4W\bin\gdalinfo.exe solent_2024_3857_rgba.tif` and verify it reports **4 bands** with Band 4 identified as `ColorInterp = Alpha`.

---

## Step 4: Generate Wide-Area XYZ Tiles (`z12`–`z16`)

Cut standard `256x256` XYZ `.png` tiles across the full warped mosaic for zoom levels `12` through `16`. Because cubic resampling was already applied during `gdalwarp`, `--resampling=near` is used here to avoid softening the image with a second resampling pass.

*(If re-running over an existing output directory, clear or rename the old folder first so stale tiles do not mix with the new RGBA tiles.)*

```bat
C:\OSGeo4W\bin\gdal.exe raster tile --tiling-scheme=WebMercatorQuad --convention=xyz --min-zoom=12 --max-zoom=16 --resampling=near --skip-blank --webviewer=none solent_2024_3857_rgba.tif C:\Users\nick_\Desktop\solent_tiles_2024
```

* **Verification:**
  * Confirm zoom folders `12`, `13`, `14`, `15`, and `16` exist under `C:\Users\nick_\Desktop\solent_tiles_2024`.
  * Open a coastal/boundary tile in a browser to confirm out-of-footprint regions render with clean alpha transparency.

---

## Step 5: Generate High-Detail Docking Tiles (`z18`–`z19`)

To keep repository weight low, `z18` and `z19` (`~0.75m` to `~0.38m`/px) are generated **only** for specific marinas and docking areas:

1. **Clip a tight bounding box around the marina/dock** (using `EPSG:3857` coordinates):
   ```bat
   C:\OSGeo4W\bin\gdalwarp.exe -te <xmin> <ymin> <xmax> <ymax> -r near -co TILED=YES -co COMPRESS=LZW solent_2024_3857_rgba.tif dock_clip_3857.tif
   ```
2. **Tile `z18`–`z19` from the small clip into the main tile directory:**
   ```bat
   C:\OSGeo4W\bin\gdal.exe raster tile --tiling-scheme=WebMercatorQuad --convention=xyz --min-zoom=18 --max-zoom=19 --resampling=near --skip-blank --webviewer=none dock_clip_3857.tif C:\Users\nick_\Desktop\solent_tiles_2024
   ```

---

## Step 6: Git & Storage Hygiene

Before committing or pushing tiles to GitHub:

1. **Ignore all large raw and intermediate rasters** in `.gitignore`:
   ```gitignore
   *.ecw
   *.ers
   *.vrt
   *.tif
   *.tiff
   solent_raw/
   ```
2. **Verify file sizes:** Confirm individual `.png` tiles remain well under GitHub's 100 MB limit (typically 5 KB–120 KB each) and remove superseded intermediate GeoTIFFs locally once the final tile tree is verified.