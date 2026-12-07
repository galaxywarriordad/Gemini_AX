# Solent Aerial Orthophoto Slicing Protocol (Supplementary Notes)

## 1. Area Grouping & Naming Convention
All Solent aerial .mbtiles slices are grouped under the solent_area prefix rather than source/survey prefixes (defra, 20cm, 25cm) or _inset tokens.
UK aerial imagery is established by the layer/directory path (ui_preview/public/aerial/), keeping slice filenames area-scoped so additional coastal regions can be added and pruned cleanly without loading unrelated databases.
Active slice naming pattern:
Passage/coastal baseline (z12, z14, z16): solent_area_z12_16_p<PP>.mbtiles
High-risk / harbor / shoal insets (z18): solent_area_z18_p<PP>.mbtiles

## 2. Zoom Strategy & Survey Roles
Standard coastal/passage zooms: z12, z14, z16 (no z8 or z10 slices in the active set).
Targeted high-resolution zoom: z18 reserved for critical navigation areas (marinas, channels, harbors, drying banks/shoals, bridges) to bound storage and keep every slice under the 25 MB (26,214,400-byte) cap.
Source roles:
25 cm APGB acts as the primary regional baseline across z12–z16 (and selective z18 where needed).
20 cm Environment Agency (EA) acts as a targeted coastal/estuarine supplement where coverage and detail warrant.

## 3. Manifest & Excluded / Deferred Slices
A single merged charts_manifest.json in ui_preview/public/aerial/ indexes the active solent_area slices using filename, zoom_range: { min, max }, tile_bounds (tms_raw and xyz), wgs84_bounds, tile_count, and size_bytes, while retaining the wider repository boundary (west: -1.65, south: 43.1, east: 5.6, north: 50.9) and allowedZooms: [12, 14, 16, 18].
Excluded / Deferred Slices (z18): solent_area_z18_p03.mbtiles and solent_area_z18_p08.mbtiles are not included in the current manifest/set. They are deferred to revisit and potentially add later (they may simply cover empty/open-water/blue-ocean areas or be unneeded).
Legacy shards/ JSON files (ocean_z08.json, passage_z10_z16.json, detail_z18.json) are superseded by the consolidated charts_manifest.json workflow.

## 4. Deployment & Preview Pipeline
Renamed .mbtiles slices and the single merged charts_manifest.json are committed directly to Gemini_AX/ui_preview/public/aerial/.
UKMO Coast & Sea Cache Sync (ukmo-cache-sync.yml) updates ui_preview/public/ukmo_cache (scheduled at 25 0,6,12,18 * * * or via workflow_dispatch), and UI Preview Pages (ui-preview-pages.yml) builds ui_preview with pnpm build, copies sql-wasm.wasm into dist/, and deploys to GitHub Pages on changes under ui_preview/**.
