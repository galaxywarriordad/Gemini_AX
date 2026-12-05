#!/usr/bin/env python3
import argparse
import json
import math
import os
import re
import sqlite3

TILE_RE = re.compile(
    r"^(?:osm|kap|aerial)_z(\d+)_x(\d+)_y(\d+)_(\d+)x(\d+)_p(\d+)\.mbtiles$",
    re.I,
)


def num2deg(xtile, ytile, zoom):
    n = 2.0 ** zoom
    lon_deg = xtile / n * 360.0 - 180.0
    lat_rad = math.atan(math.sinh(math.pi * (1 - 2 * ytile / n)))
    return (math.degrees(lat_rad), lon_deg)


def xyz_bounds_to_wgs84(z, min_x, max_x, min_y_xyz, max_y_xyz):
    n = 2 ** z
    north, west = num2deg(min_x, min_y_xyz, z)
    south, east = num2deg(max_x + 1, max_y_xyz + 1, z)
    return {
        "west": round(west, 6),
        "south": round(south, 6),
        "east": round(east, 6),
        "north": round(north, 6),
    }


def merge_bounds(bounds_list):
    if not bounds_list:
        return None
    return {
        "west": round(min(b["west"] for b in bounds_list), 6),
        "south": round(min(b["south"] for b in bounds_list), 6),
        "east": round(max(b["east"] for b in bounds_list), 6),
        "north": round(max(b["north"] for b in bounds_list), 6),
    }


def inspect_mbtiles(path, fz, fx, fy, fw, fh):
    try:
        conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        row = conn.execute(
            "SELECT MIN(zoom_level), MAX(zoom_level), MIN(tile_column), MAX(tile_column), MIN(tile_row), MAX(tile_row), COUNT(*) FROM tiles"
        ).fetchone()
        conn.close()
        if row and row[0] is not None and row[6]:
            z_min, z_max, min_x, max_x, min_y_tms, max_y_tms, count = row
            z = int(z_min)
            n = 2 ** z
            return (
                int(z_min),
                int(z_max),
                int(min_x),
                int(max_x),
                (n - 1) - int(max_y_tms),
                (n - 1) - int(min_y_tms),
                int(min_y_tms),
                int(max_y_tms),
                int(count),
            )
    except Exception:
        pass
    max_x = fx + max(0, fw - 1)
    max_y_xyz = fy + max(0, fh - 1)
    n = 2 ** fz
    min_y_tms = (n - 1) - max_y_xyz
    max_y_tms = (n - 1) - fy
    return (
        fz,
        fz,
        fx,
        max_x,
        min(fy, max_y_xyz),
        max(fy, max_y_xyz),
        min(min_y_tms, max_y_tms),
        max(min_y_tms, max_y_tms),
        0,
    )


def main():
    p = argparse.ArgumentParser()
    p.add_argument("directory")
    p.add_argument("--source", default=None)
    p.add_argument("--default-zoom", type=int, default=12)
    args = p.parse_args()
    target_dir = os.path.abspath(args.directory)
    source_name = args.source or os.path.basename(target_dir).lower()
    files = sorted(f for f in os.listdir(target_dir) if f.lower().endswith(".mbtiles"))
    ocean, passage, detail = [], [], []
    for fn in files:
        fp = os.path.join(target_dir, fn)
        m = TILE_RE.match(fn)
        fz, fx, fy, fw, fh = (
            (int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4)), int(m.group(5)))
            if m
            else (12, 0, 0, 1, 1)
        )
        z_min, z_max, min_x, max_x, min_y_xyz, max_y_xyz, min_y_tms, max_y_tms, count = (
            inspect_mbtiles(fp, fz, fx, fy, fw, fh)
        )
        entry = {
            "filename": fn,
            "zoom_range": {"min": z_min, "max": z_max},
            "tile_bounds": {
                "xyz": {
                    "min_x": min_x,
                    "max_x": max_x,
                    "min_y_xyz": min_y_xyz,
                    "max_y_xyz": max_y_xyz,
                },
                "tms_raw": {
                    "min_x": min_x,
                    "max_x": max_x,
                    "min_y_tms": min_y_tms,
                    "max_y_tms": max_y_tms,
                },
            },
            "wgs84_bounds": xyz_bounds_to_wgs84(z_min, min_x, max_x, min_y_xyz, max_y_xyz),
            "tile_count": count,
            "size_bytes": os.path.getsize(fp),
        }
        if z_max == 8:
            ocean.append(entry)
        elif z_min >= 18:
            detail.append(entry)
        else:
            passage.append(entry)
    shards_dir = os.path.join(target_dir, "shards")
    os.makedirs(shards_dir, exist_ok=True)
    p_zooms = sorted(
        {s["zoom_range"]["min"] for s in passage}
        | {s["zoom_range"]["max"] for s in passage}
    )
    d_zooms = sorted(
        {s["zoom_range"]["min"] for s in detail}
        | {s["zoom_range"]["max"] for s in detail}
    )
    json.dump(
        {
            "band": "ocean_fallback",
            "zooms": [8],
            "slice_count": len(ocean),
            "slices": ocean,
        },
        open(os.path.join(shards_dir, "ocean_z08.json"), "w", encoding="utf-8"),
        indent=2,
    )
    json.dump(
        {
            "band": "passage",
            "zooms": p_zooms,
            "slice_count": len(passage),
            "slices": passage,
        },
        open(os.path.join(shards_dir, "passage_z10_z16.json"), "w", encoding="utf-8"),
        indent=2,
    )
    json.dump(
        {
            "band": "detail",
            "zooms": d_zooms,
            "slice_count": len(detail),
            "slices": detail,
        },
        open(os.path.join(shards_dir, "detail_z18.json"), "w", encoding="utf-8"),
        indent=2,
    )
    root = {
        "schemaVersion": 2,
        "source": source_name,
        "defaultZoom": args.default_zoom,
        "allowedZooms": [10, 12, 14, 16, 18],
        "oceanFallbackZooms": [8],
        "bounds": merge_bounds(
            [s["wgs84_bounds"] for s in (ocean + passage + detail)]
        ),
        "shards": [
            {
                "id": "passage_z10_z16",
                "band": "passage",
                "url": "./shards/passage_z10_z16.json",
                "zooms": p_zooms,
                "wgs84_bounds": merge_bounds([s["wgs84_bounds"] for s in passage]),
                "slice_count": len(passage),
            },
            {
                "id": "detail_z18",
                "band": "detail",
                "url": "./shards/detail_z18.json",
                "zooms": d_zooms,
                "wgs84_bounds": merge_bounds([s["wgs84_bounds"] for s in detail]),
                "slice_count": len(detail),
            },
            {
                "id": "ocean_z08",
                "band": "ocean_fallback",
                "url": "./shards/ocean_z08.json",
                "zooms": [8],
                "wgs84_bounds": merge_bounds([s["wgs84_bounds"] for s in ocean]),
                "slice_count": len(ocean),
            },
        ],
    }
    json.dump(
        root,
        open(os.path.join(target_dir, "manifest.json"), "w", encoding="utf-8"),
        indent=2,
    )


if __name__ == "__main__":
    main()
