import argparse
import os
import re
import subprocess
import sys

from osgeo import gdal, osr


def run_cmd(args: list[str]) -> str:
    proc = subprocess.run(args, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr or proc.stdout or f"Command failed: {' '.join(args)}\n")
        sys.exit(proc.returncode)
    return proc.stdout


def verify_rgba_3857(tif_path: str) -> None:
    info = run_cmd(["gdalinfo.exe", "-nomd", tif_path])
    print(info)

    has_3857 = ('ID["EPSG",3857]' in info) or ("EPSG:3857" in info) or ("WGS 84 / Pseudo-Mercator" in info)
    bands = re.findall(r"Band\s+(\d+)\s+Block=.*?ColorInterp=(\w+)", info)
    expected = [("1", "Red"), ("2", "Green"), ("3", "Blue"), ("4", "Alpha")]

    if not has_3857:
        sys.exit(f"Verification failed: {tif_path} is not in EPSG:3857.")
    if bands != expected:
        sys.exit(f"Verification failed: expected bands {expected}, got {bands}.")


def main() -> None:
    gdal.UseExceptions()
    osr.UseExceptions()

    parser = argparse.ArgumentParser(
        description="Build EPSG:3857 4-band RGBA GeoTIFF from ECW tiles without -b 5 or -co ALPHA=YES."
    )
    parser.add_argument(
        "--pattern",
        required=True,
        help='Wildcard filter in working dir, e.g. "*20240620*25cm_res.ecw" or "*2019*25cm_res.ecw"',
    )
    parser.add_argument(
        "--tag",
        required=True,
        help='Output prefix tag, e.g. "solent_2024_25cm" or "solent_2019_25cm"',
    )
    parser.add_argument(
        "--work-dir",
        default=".",
        help="Working directory containing ECW files (default: current directory)",
    )
    parser.add_argument(
        "--bounds-27700",
        nargs=4,
        type=float,
        metavar=("MINX", "MINY", "MAXX", "MAXY"),
        help="Optional EPSG:27700 clip box (xmin ymin xmax ymax) to focus on coastline/harbours",
    )
    parser.add_argument(
        "--keep-tmp",
        action="store_true",
        help="Keep intermediate warped .tmp.tif instead of removing that explicit file",
    )
    args = parser.parse_args()

    work_dir = os.path.abspath(args.work_dir)
    vrt_path = os.path.join(work_dir, f"{args.tag}.vrt")
    tmp_tif = os.path.join(work_dir, f"{args.tag}_3857.tmp.tif")
    out_tif = os.path.join(work_dir, f"{args.tag}_3857_rgba.tif")

    # 1. Build VRT using gdalbuildvrt.exe with initialized OSGeo4W environment
    vrt_cmd = ["gdalbuildvrt.exe", "-overwrite", vrt_path]
    if args.bounds_27700:
        xmin, ymin, xmax, ymax = args.bounds_27700
        vrt_cmd.extend(["-te", str(xmin), str(ymin), str(xmax), str(ymax)])
    vrt_cmd.append(os.path.join(work_dir, args.pattern))
    run_cmd(vrt_cmd)

    # 2. Warp RGB bands 1..3 only to EPSG:3857 (never -b 5, never -co ALPHA=YES)
    warp_cmd = [
        "gdalwarp.exe",
        "-overwrite",
        "-s_srs",
        "EPSG:27700",
        "-t_srs",
        "EPSG:3857",
        "-b",
        "1",
        "-b",
        "2",
        "-b",
        "3",
        "-r",
        "bilinear",
        "-multi",
        "-wo",
        "NUM_THREADS=ALL_CPUS",
        "-co",
        "TILED=YES",
        "-co",
        "COMPRESS=DEFLATE",
        "-co",
        "BIGTIFF=IF_SAFER",
        vrt_path,
        tmp_tif,
    ]
    run_cmd(warp_cmd)

    # 3. Enforce explicit Red, Green, Blue, Alpha color interpretations via gdal_translate.exe
    translate_cmd = [
        "gdal_translate.exe",
        "-of",
        "GTiff",
        "-colorinterp_1",
        "red",
        "-colorinterp_2",
        "green",
        "-colorinterp_3",
        "blue",
        "-colorinterp_4",
        "alpha",
        "-co",
        "TILED=YES",
        "-co",
        "COMPRESS=DEFLATE",
        "-co",
        "BIGTIFF=IF_SAFER",
        tmp_tif,
        out_tif,
    ]
    run_cmd(translate_cmd)

    # 4. Explicit single-file cleanup of temporary warp output only
    if not args.keep_tmp and os.path.exists(tmp_tif):
        os.remove(tmp_tif)

    # 5. Mandatory gdalinfo verification gate
    verify_rgba_3857(out_tif)
    print(f"Verified 4-band EPSG:3857 RGBA output: {out_tif}")


if __name__ == "__main__":
    main()