cd /d "C:\Users\nick_\Desktop\solent_raw_z12_batch" && python - << 'EOF'
import os
import sys
import math
import sqlite3
import json
import hashlib
import numpy as np
from osgeo import gdal, osr

gdal.UseExceptions()

MAX_SLICE_BYTES = 26214400
ROLLOVER_BYTES = MAX_SLICE_BYTES - 500000
TARGET_ZOOM = 12
SOURCE_TIF = r"C:\Users\nick_\Desktop\solent_raw_z12_batch\solent_all_3857_rgba.tif"
OUTPUT_DIR = r"C:\Users\nick_\Desktop\solent_raw_z12_batch\slices_z12"
SRC_NAME = "solent_ortho"
ORIGIN_SHIFT = 20037508.342789244
INITIAL_RESOLUTION = 156543.03392804097


def get_geo_bounds(ds):
    gt = ds.GetGeoTransform()
    min_x = gt[0]
    max_y = gt[3]
    max_x = min_x + ds.RasterXSize * gt[1]
    min_y = max_y + ds.RasterYSize * gt[5]
    return min_x, min_y, max_x, max_y


def project_meters_to_xyz(mx, my, zoom):
    res = INITIAL_RESOLUTION / (2 ** zoom)
    px = (mx + ORIGIN_SHIFT) / res
    py = (ORIGIN_SHIFT - my) / res
    return int(math.floor(px / 256.0)), int(math.floor(py / 256.0))


def tile_bounds_3857(tx, ty, zoom):
    res = INITIAL_RESOLUTION / (2 ** zoom)
    min_x = (tx * 256.0) * res - ORIGIN_SHIFT
    max_x = ((tx + 1) * 256.0) * res - ORIGIN_SHIFT
    max_y = ORIGIN_SHIFT - (ty * 256.0) * res
    min_y = ORIGIN_SHIFT - ((ty + 1) * 256.0) * res
    return min_x, min_y, max_x, max_y


def meters_to_wgs84(min_x, min_y, max_x, max_y):
    srs_3857 = osr.SpatialReference()
    srs_3857.ImportFromEPSG(3857)
    srs_4326 = osr.SpatialReference()
    srs_4326.ImportFromEPSG(4326)
    srs_4326.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    ct = osr.CoordinateTransformation(srs_3857, srs_4326)
    lon_min, lat_min, _ = ct.TransformPoint(min_x, min_y)
    lon_max, lat_max, _ = ct.TransformPoint(max_x, max_y)
    return [round(lon_min, 6), round(lat_min, 6), round(lon_max, 6), round(lat_max, 6)]


def init_mbtiles_db(db_path, zoom, wgs84_bounds):
    if os.path.exists(db_path):
        os.remove(db_path)
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute("CREATE TABLE metadata (name text, value text);")
    cur.execute("CREATE TABLE tiles (zoom_level integer, tile_column integer, tile_row integer, tile_data blob);")
    cur.execute("CREATE UNIQUE INDEX tile_index on tiles (zoom_level, tile_column, tile_row);")
    metadata = [
        ("name", "Solent Orthophoto Slice"),
        ("type", "overlay"),
        ("version", "1.0"),
        ("description", "Solent orthophoto partition <= 25MB"),
        ("format", "webp"),
        ("bounds", f"{wgs84_bounds[0]},{wgs84_bounds[1]},{wgs84_bounds[2]},{wgs84_bounds[3]}"),
        ("minzoom", str(zoom)),
        ("maxzoom", str(zoom)),
    ]
    cur.executemany("INSERT INTO metadata VALUES (?, ?);", metadata)
    conn.commit()
    return conn


def compute_sha256(filepath):
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def extract_tile_blob(src_ds, tx, ty, zoom):
    min_x, min_y, max_x, max_y = tile_bounds_3857(tx, ty, zoom)
    vsimem_warp = f"/vsimem/tile_warp_{zoom}_{tx}_{ty}.tif"
    warp_options = gdal.WarpOptions(
        format="GTiff",
        outputBounds=[min_x, min_y, max_x, max_y],
        width=256,
        height=256,
        dstSRS="EPSG:3857",
        resampleAlg="bilinear",
    )
    warped_ds = gdal.Warp(vsimem_warp, src_ds, options=warp_options)
    if not warped_ds or warped_ds.RasterCount < 4:
        if warped_ds:
            warped_ds = None
        gdal.Unlink(vsimem_warp)
        return None
    alpha_band = warped_ds.GetRasterBand(4).ReadAsArray()
    if not np.any(alpha_band > 0):
        warped_ds = None
        gdal.Unlink(vsimem_warp)
        return None
    quality = 80 if zoom >= 18 else 75
    vsimem_img = f"/vsimem/tile_{zoom}_{tx}_{ty}.webp"
    img_driver = gdal.GetDriverByName("WEBP")
    img_driver.CreateCopy(vsimem_img, warped_ds, options=[f"QUALITY={quality}"])
    warped_ds = None
    gdal.Unlink(vsimem_warp)
    vsi_file = gdal.VSIFOpenL(vsimem_img, "rb")
    if not vsi_file:
        gdal.Unlink(vsimem_img)
        return None
    gdal.VSIFSeekL(vsi_file, 0, 2)
    size = gdal.VSIFTellL(vsi_file)
    gdal.VSIFSeekL(vsi_file, 0, 0)
    tile_bytes = gdal.VSIFReadL(1, size, vsi_file) if size > 0 else b""
    gdal.VSIFCloseL(vsi_file)
    gdal.Unlink(vsimem_img)
    return bytes(tile_bytes) if len(tile_bytes) > 0 else None


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    src_ds = gdal.Open(SOURCE_TIF, gdal.GA_ReadOnly)
    if not src_ds or src_ds.RasterCount < 4:
        sys.exit("Failed to open 4-band RGBA source GeoTIFF.")
    min_mx, min_my, max_mx, max_my = get_geo_bounds(src_ds)
    wgs84_bounds = meters_to_wgs84(min_mx, min_my, max_mx, max_my)
    min_tx, min_ty = project_meters_to_xyz(min_mx, max_my, TARGET_ZOOM)
    max_tx, max_ty = project_meters_to_xyz(max_mx, min_my, TARGET_ZOOM)
    w_block = max(1, max_tx - min_tx + 1)
    h_block = max(1, max_ty - min_ty + 1)
    slice_index = 1
    current_filename = f"{SRC_NAME}_z{TARGET_ZOOM:02d}_x{min_tx}_y{min_ty}_{w_block}x{h_block}_p{slice_index:02d}.mbtiles"
    current_filepath = os.path.join(OUTPUT_DIR, current_filename)
    conn = init_mbtiles_db(current_filepath, TARGET_ZOOM, wgs84_bounds)
    cur = conn.cursor()
    slice_tiles = 0
    manifest_entries = []

    def finalize_slice(db_conn, filepath, filename, tile_cnt):
        db_conn.close()
        if tile_cnt <= 0 or not os.path.exists(filepath):
            if os.path.exists(filepath):
                os.remove(filepath)
            return None
        size_bytes = os.path.getsize(filepath)
        assert size_bytes <= MAX_SLICE_BYTES, f"Slice {filename} exceeded 25MB: {size_bytes}"
        return {
            "file": filename,
            "zoom": TARGET_ZOOM,
            "zoom_range": [TARGET_ZOOM, TARGET_ZOOM],
            "wgs84_bounds": wgs84_bounds,
            "tile_bounds": {"min_x": min_tx, "max_x": max_tx, "min_y": min_ty, "max_y": max_ty},
            "tile_count": tile_cnt,
            "bytes": size_bytes,
            "sha256": compute_sha256(filepath),
        }

    for x in range(min_tx, max_tx + 1):
        for y in range(min_ty, max_ty + 1):
            tile_data = extract_tile_blob(src_ds, x, y, TARGET_ZOOM)
            if tile_data is None:
                continue
            tms_row = (2 ** TARGET_ZOOM - 1) - y
            cur.execute("INSERT INTO tiles VALUES (?, ?, ?, ?);", (TARGET_ZOOM, x, tms_row, sqlite3.Binary(tile_data)))
            conn.commit()
            slice_tiles += 1
            if os.path.getsize(current_filepath) > ROLLOVER_BYTES:
                entry = finalize_slice(conn, current_filepath, current_filename, slice_tiles)
                if entry:
                    manifest_entries.append(entry)
                slice_index += 1
                slice_tiles = 0
                current_filename = f"{SRC_NAME}_z{TARGET_ZOOM:02d}_x{min_tx}_y{min_ty}_{w_block}x{h_block}_p{slice_index:02d}.mbtiles"
                current_filepath = os.path.join(OUTPUT_DIR, current_filename)
                conn = init_mbtiles_db(current_filepath, TARGET_ZOOM, wgs84_bounds)
                cur = conn.cursor()

    final_entry = finalize_slice(conn, current_filepath, current_filename, slice_tiles)
    if final_entry:
        manifest_entries.append(final_entry)

    manifest_path = os.path.join(OUTPUT_DIR, "charts_manifest.json")
    with open(manifest_path, "w") as f:
        json.dump({"layer": SRC_NAME, "version": "1.0.0", "max_slice_bytes": MAX_SLICE_BYTES, "slices": manifest_entries}, f, indent=2)
    src_ds = None
    print(json.dumps(manifest_entries, indent=2))


if __name__ == "__main__":
    main()
EOF
