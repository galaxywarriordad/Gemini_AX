## Marine Tools (`tools/`)

End-to-end utilities supporting raw Defra/Environment Agency `.ecw` orthophoto conversion, `MBTiles` slice generation, spatial shard indexing, offline map packs, and low-bandwidth Met Office Coast & Sea / UKV cache synchronization for `Gemini_AX` / `Marine_AX`.

---

### ECW File (`.ecw`) to `EPSG:3857` RGBA GeoTIFF Conversion (`build_rgba_3857.py`)

Defra / Environment Agency aerial orthophoto tiles (`Ortho_RGBN_*.ecw`) are delivered in British National Grid (`EPSG:27700`) and span mixed survey years, capture dates, resolutions, and band schemas—including a small `2019` (`25cm`) subset alongside `2022` (`20220716` `25cm`, `20220808` `20cm`) and `2024` (`20240620` `25cm`).

`build_rgba_3857.py` automates building a date/resolution-filtered `.vrt` via `gdalbuildvrt.exe`, reprojecting RGB bands `1`–`3` only to `EPSG:3857` (`WebMercatorQuad`) without `-b 5` or `-co ALPHA=YES`, enforcing explicit `Red`, `Green`, `Blue`, `Alpha` color interpretations via `gdal_translate.exe`, cleaning up only the explicit intermediate `.tmp.tif` file, and running a mandatory `gdalinfo.exe -nomd` verification gate.

#### Key Conversion Rules

* **Initialize OSGeo4W First:** Always set the working directory (`cd /d`) and call `C:\OSGeo4W\bin\o4w_env.bat >nul` so the ECW plugin driver and compiled GDAL binaries (`gdalbuildvrt.exe`, `gdalwarp.exe`, `gdal_translate.exe`, `gdalinfo.exe`) load reliably, and join multi-step `cmd.exe` commands on a single line with `&&`.
* **Isolate Survey Years & Resolutions:** Build separate VRTs/tags per capture date/resolution (`*20240620*25cm_res.ecw`, `*2019*25cm_res.ecw`, `*20220716*25cm_res.ecw`, `*20220808*20cm_res.ecw`) rather than blindly mixing incompatible schemas or resolutions, and never infer OS grid coverage from `P` sequence numbers.
* **No `-b 5` or `-co ALPHA=YES` on `gdalwarp.exe`:** Pass `-b 1 -b 2 -b 3` only to `gdalwarp.exe` and set `-colorinterp_1 red -colorinterp_2 green -colorinterp_3 blue -colorinterp_4 alpha` via `gdal_translate.exe` (`-co TILED=YES -co COMPRESS=DEFLATE -co BIGTIFF=IF_SAFER`).
* **Transparent No-Data & Coastline/Port Focus:** Preserve `alpha = 0` on no-data/off-tile areas so WebP overlays show the underlying chart/sea layer rather than solid black, focus `z12–z16` on coastlines/channels and `z18–z19` on clipped port/marina/docking bounds, and drop tiles where `alpha == 0` across all `256×256` pixels.
* **Zero Destructive or Wildcard Deletes:** Never run recursive or wildcard deletes (`rmdir /s /q`, `del /f /q *.*`, `del *.ecw`); keep an untouched source/archive backup outside the working folder and remove only named temporary files explicitly.
* **Mandatory Verification Gate:** Finish every run with `gdalinfo.exe -nomd` and verify `WGS 84 / Pseudo-Mercator` (`EPSG:3857`) and `Band 1 = Red`, `Band 2 = Green`, `Band 3 = Blue`, `Band 4 = Alpha` before `.mbtiles` slicing.

#### Single-Line Chained Commands (Windows / OSGeo4W)

For the `20240620` `25cm` batch in `C:\Users\nick_\Desktop\solent_raw_z12_batch`:

```cmd
cd /d C:\Users\nick_\Desktop\solent_raw_z12_batch && call "C:\OSGeo4W\bin\o4w_env.bat" >nul && python build_rgba_3857.py --pattern "*20240620*25cm_res.ecw" --tag solent_2024_25cm --work-dir .
