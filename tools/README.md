# **Marine Tools (`tools/`)**

Utilities supporting spatial shard indexing, offline map packs, and low-bandwidth Met Office Coast & Sea / UKV cache synchronization for `Gemini_AX` / `Marine_AX`.

## **`build_mbtiles_shards.py`**

Generates a root `manifest.json` and per-band shard files under `shards/` for `.mbtiles` tile slices in a target layer directory (such as `ui_preview/public/OSM`, `charts`, or `aerial`).

### **Shard Bands & Zoom Rules**

* **Passage (`shards/passage_z10_z16.json`):** Indexes passage and coastal approach slices (`z10`–`z16`) used during active watchkeeping.  
* **Detail (`shards/detail_z18.json`):** Indexes high-resolution harbour and approach slices (`z18`).  
* **Ocean Fallback (`shards/ocean_z08.json`):** Indexes `z08` (`ocean_fallback`) slices kept for broader voyage/trip planning while excluded from live `Monitor 1` watchkeeping.

### **Usage**

Run when `.mbtiles` slices are added, removed, or renamed on disk and you want updated `manifest.json` and `shards/*.json` entries with tile bounds, tile counts, and file sizes:

python tools/build\_mbtiles\_shards.py ui\_preview/public/OSM \--source osm \--default-zoom 12

## **`ukmo_cache_fetch.py`**

Standard-library-only Python collector (`urllib.request`, `gzip`, `html.parser`, `hashlib`) that fetches, compresses, and atomically caches Met Office Coast & Sea bulletins, coastal observations, surface pressure charts, and UKV model metadata into `ui_preview/public/ukmo_cache/`.

### **Key Features**

* **Zero External Dependencies:** Runs anywhere with Python 3.9+ without `pip install`.  
* **Wire Compression (`gzip`):** Sends `Accept-Encoding: gzip`, decompresses payloads transparently, and logs exact over-the-air transfer sizes (`transferStats.wireBytes` and `wireKiB`) in `manifest.json` to minimize metered offshore Starlink usage.  
* **Geolocation & NAVTEX Resolver:** Resolves vessel coordinates to the corresponding UK Met Office Shipping Area, Inshore Waters stretch, METAREA high-seas region, and NAVTEX transmitter—defaulting to the **Solent** (`50.8020°N, 001.1350°W` · Shipping: **Wight** · Inshore: **Lyme Regis to Selsey Bill** · TX: **Niton \[I\] · 518 kHz**) when no live GNSS fix is supplied.  
* **Atomic Cache Writes:** Writes to `.tmp` and swaps via `os.replace` only when SHA-256 digests change, ensuring a failed offshore fetch never corrupts existing offline charts or bulletins.  
* **Kindle Repeater Payload:** Generates a concise `kindleSummary` string in `manifest.json` for the 792×272 / Kindle e-paper repeater displays.

### **Tiered Sync Schedule (`--tier`)**

Aligned to Met Office UTC release cycles:

* `fast` (15-min cycle): Coastal observations, rainfall radar, and lightning metadata.  
* `ukv` (1-hour cycle): UKV deterministic layers (`weather-symbols`, `wind-speed-and-direction`, `wind-gust-and-direction`, `precipitation-type`, `cloud-amount-total`, `temperature`) with vessel-centered dynamic `bbox`.  
* `synoptic` (3-hour cycle): Surface Pressure chart discovery and local raster caching (`surface-pressure`).  
* `bulletins` (6-hour cycle): Inshore Waters, Shipping Forecast, High Seas Forecast, Beach & Tides, Extended Outlook, and Beaufort Scale Guide (stripped of navigation chrome).  
* `departure` (default): Forces a full pre-departure refresh across **all 10 layers and 6 bulletins**, writing a `departureCheck` readiness flag (`departureReady: true/false` \+ any missing/stale items) into `manifest.json`.

### **CLI Usage**

Pre-departure full verification (defaults to Solent 50.8020, \-1.1350):

python tools/ukmo\_cache\_fetch.py \--tier departure

Custom GNSS position (e.g., Plymouth / Western Approaches):

python tools/ukmo\_cache\_fetch.py \--tier bulletins \--lat 50.3650 \--lon \-4.1420

Custom output directory:

python tools/ukmo\_cache\_fetch.py \--tier departure \--out-dir ui\_preview/public/ukmo\_cache

### **GitHub Actions & Offshore Linux Hardening**

* **GitHub Actions (`.github/workflows/ukmo-cache-sync.yml`):** Runs automatically at `00:25`, `06:25`, `12:25`, and `18:25` UTC and exposes a manual **Run workflow** (`workflow_dispatch`) button with `tier: departure` before slipping lines.  
* **Offshore Firewall (`etc/nftables.offshore.conf`):** On the custom Linux bridge node, outbound WAN access is locked down by kernel socket UID (`meta skuid 950` for system user `marine-sync`), allowing local bridge LAN (`192.168.0.0/16`), DNS (`53`), NTP (`123`), and HTTPS/SMTPS/IMAPS (`443`, `465`, `993`) exclusively for `marine-sync` while dropping all background OS/daemon WAN traffic.
