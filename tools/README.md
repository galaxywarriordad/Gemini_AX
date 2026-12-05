# Marine Tools (`tools/`)

Utilities supporting spatial shard indexing and offline map packs for `Gemini_AX` / `Marine_AX`.

## `build_mbtiles_shards.py`

Generates a root `manifest.json` and per-band shard files under `shards/` for `.mbtiles` tile slices in a target layer directory (such as `ui_preview/public/OSM`, `charts`, or `aerial`).

### Shard Bands & Zoom Rules

* **Passage (`shards/passage_z10_z16.json`):** Indexes passage and coastal approach slices (`z10`–`z16`) used during active watchkeeping.
* **Detail (`shards/detail_z18.json`):** Indexes high-resolution harbour and approach slices (`z18`).
* **Ocean Fallback (`shards/ocean_z08.json`):** Indexes `z08` (`ocean_fallback`) slices kept for broader voyage/trip planning while excluded from live `Monitor 1` watchkeeping.

### Usage

Run when `.mbtiles` slices are added, removed, or renamed on disk and you want updated `manifest.json` and `shards/*.json` entries with tile bounds, tile counts, and file sizes:

```bash
python tools/build_mbtiles_shards.py ui_preview/public/OSM --source osm --default-zoom 12
