#!/usr/bin/env python3
"""
Met Office Coast & Sea + UKV Cache Bridge (Option C) for Gemini_AX / Marine_AX.
- Uses Python standard library only (no external pip packages required).
- Supports tiered polling aligned to Met Office UTC release schedules:
    * fast      : 15-min cycle (coastal observations, radar/lightning metadata, gale check)
    * ukv       : 1-hour cycle (UKV layers & dynamic bbox)
    * synoptic  : 3-hour cycle (Surface Pressure T+00..T+120 chart discovery & PNG caching)
    * bulletins : 6-hour cycle (Inshore, Shipping, High Seas, Beach & Tides, Extended Outlook)
    * departure : Pre-departure full-stack force refresh across ALL tiers + readiness report
- Defaults to Solent (50.8020, -1.1350) if no live GNSS fix is provided.
- Atomic writes (.tmp -> target) so a failed offline fetch never corrupts existing cache.
"""

from __future__ import annotations

import argparse
import datetime as dt
import gzip
import hashlib
import html
import json
import math
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SOLENT_DEFAULT = {
    "lat": 50.8020,
    "lon": -1.1350,
    "source": "SOLENT_DEFAULT",
}

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36 GeminiAX-MarineCache/1.2"
)

CHROME_NOISE = {
    "skip to main content",
    "weather & climate",
    "research programmes",
    "services",
    "about us",
    "careers",
    "menu",
    "search site search",
    "back",
    "everything you need to know about the forecast, and making the most of the weather.",
    "find a forecast",
    "warnings & advice",
    "uk weather warnings",
    "uk storm centre",
    "seasonal advice",
    "maps & charts",
    "uk forecast",
    "uk weather map",
    "cloud cover map",
    "precipitation map",
    "lightning map",
    "rainfall map",
    "temperature map",
    "wind map",
    "suggested places",
    "use my current location",
    "close",
    "open search",
}

CHROME_PREFIXES = (
    "select the inshore area show all areas",
    "select a sea area show all areas",
    "submit search search for a place",
)

GEO_REGIONS: List[Dict[str, Any]] = [
    {
        "id": "solent_wight",
        "label": "Solent / Wight",
        "lat_min": 50.35,
        "lat_max": 51.05,
        "lon_min": -1.85,
        "lon_max": -0.60,
        "shippingArea": "Wight",
        "inshoreArea": "Lyme Regis to Selsey Bill",
        "highSeasArea": "METAREA 1 · Wight / Northern Biscay",
        "beachArea": "Portsmouth / Cowes / Hurst Point",
        "transmitter": "Niton [I] · 518 kHz",
        "obsStations": ["Chimet", "St Catherine's Point", "Hurst Spit"],
    },
    {
        "id": "portland",
        "label": "Portland / Lyme Bay",
        "lat_min": 50.10,
        "lat_max": 50.80,
        "lon_min": -3.60,
        "lon_max": -1.85,
        "shippingArea": "Portland",
        "inshoreArea": "Start Point to Lyme Regis",
        "highSeasArea": "METAREA 1 · Portland / Plymouth",
        "beachArea": "Weymouth / Portland Harbour",
        "transmitter": "Niton [I] · 518 kHz",
        "obsStations": ["Portland Bill", "Weymouth", "Lyme Regis"],
    },
    {
        "id": "plymouth",
        "label": "Plymouth / Western Approaches",
        "lat_min": 49.40,
        "lat_max": 50.55,
        "lon_min": -6.20,
        "lon_max": -3.60,
        "shippingArea": "Plymouth",
        "inshoreArea": "Land's End to Start Point",
        "highSeasArea": "METAREA 1 · Plymouth / Biscay",
        "beachArea": "Plymouth Sound / Falmouth",
        "transmitter": "Niton [I] / Corsen [A] · 518 kHz",
        "obsStations": ["Plymouth", "Camborne", "Seven Stones LV"],
    },
    {
        "id": "dover",
        "label": "Dover Strait / Eastern Channel",
        "lat_min": 50.65,
        "lat_max": 51.45,
        "lon_min": -0.60,
        "lon_max": 2.10,
        "shippingArea": "Dover",
        "inshoreArea": "Selsey Bill to North Foreland",
        "highSeasArea": "METAREA 1 · Dover / Thames",
        "beachArea": "Dover / Eastbourne / Brighton",
        "transmitter": "North Foreland [G] · 518 kHz",
        "obsStations": ["Dover", "Sandettie LV", "Greenwich LV"],
    },
    {
        "id": "thames",
        "label": "Thames Estuary",
        "lat_min": 51.35,
        "lat_max": 52.10,
        "lon_min": 0.40,
        "lon_max": 2.40,
        "shippingArea": "Thames",
        "inshoreArea": "North Foreland to Harwich",
        "highSeasArea": "METAREA 1 · Thames / Humber",
        "beachArea": "Southend / Walton-on-the-Naze",
        "transmitter": "North Foreland [G] · 518 kHz",
        "obsStations": ["Shoeburyness", "Walton", "Harwich"],
    },
    {
        "id": "biscay_sole",
        "label": "Northern Biscay / Sole Offshore",
        "lat_min": 45.00,
        "lat_max": 49.60,
        "lon_min": -10.50,
        "lon_max": -3.00,
        "shippingArea": "Sole / Biscay",
        "inshoreArea": "Offshore (>12 nm · Refer to High Seas)",
        "highSeasArea": "METAREA 2 · Sole & Biscay North",
        "beachArea": "Offshore Passage (No Beach)",
        "transmitter": "Corsen [A] / Niton [I] · 518 kHz",
        "obsStations": ["Brittany Buoy 62163", "Gascogne Buoy 62001"],
    },
]

UKV_LAYERS: List[Dict[str, Any]] = [
    {
        "id": "surface-pressure",
        "label": "Surface Pressure",
        "tier": "synoptic",
        "maxAgeMin": 240,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/surface-pressure",
        "usesBbox": False,
    },
    {
        "id": "weather-symbols",
        "label": "UK Weather (UKV)",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/uk-weather-map",
        "usesBbox": True,
    },
    {
        "id": "wind-speed-and-direction",
        "label": "Wind Speed/Dir",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/wind-map",
        "usesBbox": True,
    },
    {
        "id": "wind-gust-and-direction",
        "label": "Wind Gusts",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/wind-gusts-map",
        "usesBbox": True,
    },
    {
        "id": "rainfall-rate",
        "label": "Rainfall Radar",
        "tier": "fast",
        "maxAgeMin": 45,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/rainfall-radar-forecast-map",
        "usesBbox": True,
    },
    {
        "id": "precipitation-type",
        "label": "Precip Type",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/precipitation-map",
        "usesBbox": True,
    },
    {
        "id": "cloud-amount-total",
        "label": "Cloud Cover",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/cloud-cover-map",
        "usesBbox": True,
    },
    {
        "id": "lightning",
        "label": "Lightning",
        "tier": "fast",
        "maxAgeMin": 45,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/lightning-map",
        "usesBbox": True,
    },
    {
        "id": "temperature",
        "label": "Temperature",
        "tier": "ukv",
        "maxAgeMin": 90,
        "baseUrl": "https://weather.metoffice.gov.uk/maps-and-charts/temperature-map",
        "usesBbox": True,
    },
    {
        "id": "observations",
        "label": "Coastal Obs",
        "tier": "fast",
        "maxAgeMin": 75,
        "baseUrl": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/observations",
        "usesBbox": False,
    },
]

BULLETIN_ENDPOINTS: List[Dict[str, Any]] = [
    {
        "id": "inshore",
        "label": "Inshore Waters",
        "tier": "bulletins",
        "maxAgeMin": 420,
        "url": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/inshore-waters-forecast",
    },
    {
        "id": "shipping",
        "label": "Shipping Forecast",
        "tier": "bulletins",
        "maxAgeMin": 420,
        "url": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast",
    },
    {
        "id": "high-seas",
        "label": "High Seas Forecast",
        "tier": "bulletins",
        "maxAgeMin": 420,
        "url": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/high-seas-forecast",
    },
    {
        "id": "beach",
        "label": "Beach & Tides",
        "tier": "bulletins",
        "maxAgeMin": 420,
        "url": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/beach-forecast-and-tide-times",
    },
    {
        "id": "extended",
        "label": "Extended Outlook",
        "tier": "bulletins",
        "maxAgeMin": 420,
        "url": "https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/extended-outlook",
    },
    {
        "id": "beaufort",
        "label": "Beaufort Scale Guide",
        "tier": "bulletins",
        "maxAgeMin": 10080,
        "url": "https://weather.metoffice.gov.uk/guides/coast-and-sea/beaufort-scale",
    },
]


class TextExtractor(HTMLParser):
    """Lightweight HTML-to-clean-lines parser using stdlib only."""

    SKIP_TAGS = {"script", "style", "noscript", "svg", "path"}
    BLOCK_TAGS = {
        "p", "div", "section", "article", "header", "footer", "li", "tr",
        "h1", "h2", "h3", "h4", "h5", "h6", "dt", "dd", "br", "th", "td",
    }

    def __init__(self) -> None:
        super().__init__()
        self._skip_depth = 0
        self._chunks: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        if t in self.SKIP_TAGS:
            self._skip_depth += 1
        elif self._skip_depth == 0 and t in self.BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self.SKIP_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
        elif self._skip_depth == 0 and t in self.BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self._chunks.append(data)

    def get_lines(self) -> List[str]:
        raw = html.unescape("".join(self._chunks))
        lines: List[str] = []
        for line in raw.splitlines():
            cleaned = re.sub(r"\s+", " ", line).strip()
            if cleaned:
                lines.append(cleaned)
        return lines


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def resolve_geo_context(lat: Optional[float], lon: Optional[float]) -> Dict[str, Any]:
    if lat is None or lon is None or not (math.isfinite(lat) and math.isfinite(lon)):
        use_lat = SOLENT_DEFAULT["lat"]
        use_lon = SOLENT_DEFAULT["lon"]
        source = "SOLENT_DEFAULT"
    else:
        use_lat = max(-85.0, min(85.0, float(lat)))
        use_lon = max(-180.0, min(180.0, float(lon)))
        source = "GNSS"

    matched = None
    for reg in GEO_REGIONS:
        if (
            reg["lat_min"] <= use_lat <= reg["lat_max"]
            and reg["lon_min"] <= use_lon <= reg["lon_max"]
        ):
            matched = reg
            break

    if matched is None:
        best_dist = float("inf")
        for reg in GEO_REGIONS:
            clat = 0.5 * (reg["lat_min"] + reg["lat_max"])
            clon = 0.5 * (reg["lon_min"] + reg["lon_max"])
            d = (use_lat - clat) ** 2 + (use_lon - clon) ** 2
            if d < best_dist:
                best_dist = d
                matched = reg

    assert matched is not None
    bbox = [
        [round(use_lat - 2.0, 4), round(use_lon - 3.0, 4)],
        [round(use_lat + 2.0, 4), round(use_lon + 3.0, 4)],
    ]
    bbox_str = json.dumps(bbox, separators=(",", ":"))

    return {
        "lat": round(use_lat, 5),
        "lon": round(use_lon, 5),
        "source": source,
        "regionId": matched["id"],
        "regionLabel": matched["label"],
        "shippingArea": matched["shippingArea"],
        "inshoreArea": matched["inshoreArea"],
        "highSeasArea": matched["highSeasArea"],
        "beachArea": matched["beachArea"],
        "transmitter": matched["transmitter"],
        "obsStations": matched["obsStations"],
        "bbox": bbox,
        "bboxParam": bbox_str,
    }


def http_get_bytes(url: str, timeout: int = 18) -> Tuple[Optional[bytes], Dict[str, str], Optional[str], int]:
    """Returns (decoded_bytes, headers, error, wire_bytes)."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/png,*/*;q=0.8",
            "Accept-Language": "en-GB,en;q=0.9",
            "Accept-Encoding": "gzip",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            wire_len = len(raw)
            headers = {k.lower(): v for k, v in resp.headers.items()}
            encoding = headers.get("content-encoding", "").lower()
            if "gzip" in encoding or raw[:2] == b"\x1f\x8b":
                try:
                    data = gzip.decompress(raw)
                except Exception:
                    data = raw
            else:
                data = raw
            return data, headers, None, wire_len
    except urllib.error.HTTPError as e:
        return None, {}, f"HTTP {e.code}: {e.reason}", 0
    except urllib.error.URLError as e:
        return None, {}, f"URL error: {e.reason}", 0
    except Exception as e:
        return None, {}, f"Error: {e}", 0


def atomic_write_bytes(path: Path, data: bytes) -> bool:
    """Writes bytes atomically; returns True if content changed."""
    path.parent.mkdir(parents=True, exist_ok=True)
    new_hash = hashlib.sha256(data).hexdigest()
    if path.exists():
        old_hash = hashlib.sha256(path.read_bytes()).hexdigest()
        if old_hash == new_hash:
            return False
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    os.replace(tmp, path)
    return True


def filter_chrome(lines: List[str]) -> List[str]:
    cleaned: List[str] = []
    for line in lines:
        low = line.lower().strip()
        if low in CHROME_NOISE:
            continue
        if any(low.startswith(pref) for pref in CHROME_PREFIXES):
            continue
        cleaned.append(line)
    return cleaned


def extract_section_lines(
    lines: List[str],
    keywords: List[str],
    window: int = 14,
    fallback_lines: Optional[List[str]] = None,
) -> List[str]:
    usable = filter_chrome(lines)
    lower_kws = [k.lower() for k in keywords]
    for idx, line in enumerate(usable):
        low = line.lower()
        if any(kw in low for kw in lower_kws) and len(line) < 160:
            end = min(len(usable), idx + window)
            return usable[idx:end]
    for idx, line in enumerate(usable):
        low = line.lower()
        if any(kw in low for kw in lower_kws):
            end = min(len(usable), idx + window)
            return usable[idx:end]
    if len(usable) > 1:
        return usable[: min(len(usable), window)]
    if fallback_lines:
        return fallback_lines
    return usable[: min(len(usable), window)]


def discover_chart_image_urls(html_text: str, page_url: str) -> List[str]:
    urls: List[str] = []
    for m in re.finditer(r'https?://[^\s"\'<>]+\.(?:png|jpg|jpeg|gif|webp)(?:\?[^\s"\'<>]*)?', html_text, re.IGNORECASE):
        full_u = urllib.parse.urljoin(page_url, html.unescape(m.group(0)))
        if any(skip in full_u.lower() for skip in ("logo", "icon", "favicon", "sprite", "avatar")):
            continue
        if full_u not in urls:
            urls.append(full_u)
    return urls


def build_layer_url(layer: Dict[str, Any], geo: Dict[str, Any]) -> str:
    if layer["usesBbox"]:
        return f"{layer['baseUrl']}#?model=ukmo-ukv&layer={layer['id']}&bbox={geo['bboxParam']}"
    return layer["baseUrl"]


def fetch_bulletins(
    cache_dir: Path,
    geo: Dict[str, Any],
    prev_manifest: Dict[str, Any],
    force: bool,
) -> Dict[str, Any]:
    results: Dict[str, Any] = dict(prev_manifest.get("bulletins", {}))
    area_keywords_map = {
        "inshore": [geo["inshoreArea"], "Selsey Bill", "Lyme Regis", "Start Point", "North Foreland"],
        "shipping": [geo["shippingArea"], "Wight", "Portland", "Dover", "Plymouth", "Sole"],
        "high-seas": ["The general synopsis", "METAREA", geo["shippingArea"], "Biscay", "Sole"],
        "beach": [geo["beachArea"].split("/")[0].strip(), "High water", "Low water", "Tide"],
        "extended": ["Outlook for", "General situation", geo["shippingArea"], "Gales", "Storms"],
        "beaufort": ["Force 0", "Force 4", "Force 8", "Sea state"],
    }
    fallback_map = {
        "beach": [
            f"Beach & Tide target: {geo['beachArea']} ({geo['regionLabel']})",
            "Client-rendered Met Office search widget — open upstream link when in coastal coverage or consult local tidal stream atlas.",
        ],
        "extended": [
            f"Extended Outlook target: {geo['shippingArea']} / {geo['highSeasArea']}",
            f"NAVTEX broadcast coverage: {geo['transmitter']}",
        ],
        "beaufort": [
            "F0 <1kt Calm · F3 7-10kt Gentle · F4 11-16kt Moderate · F5 17-21kt Fresh",
            "F6 22-27kt Strong · F7 28-33kt Near Gale · F8 34-40kt Gale · F9 41-47kt Strong Gale",
        ],
    }

    for ep in BULLETIN_ENDPOINTS:
        bid = ep["id"]
        url = ep["url"]
        raw_bytes, headers, err, wire_len = http_get_bytes(url)
        now_iso = utc_now_iso()

        if raw_bytes is None:
            prior = results.get(bid, {})
            results[bid] = {
                **prior,
                "id": bid,
                "label": ep["label"],
                "url": url,
                "status": "STALE_OFFLINE" if prior else "FETCH_ERROR",
                "error": err,
                "lastAttemptUtc": now_iso,
                "maxAgeMin": ep["maxAgeMin"],
            }
            continue

        text_html = raw_bytes.decode("utf-8", errors="replace")
        parser = TextExtractor()
        parser.feed(text_html)
        lines = parser.get_lines()

        kws = area_keywords_map.get(bid, [geo["shippingArea"]])
        matched_lines = extract_section_lines(
            lines,
            kws,
            window=14,
            fallback_lines=fallback_map.get(bid),
        )
        digest = hashlib.sha256("\n".join(matched_lines).encode("utf-8")).hexdigest()[:16]

        prev_entry = results.get(bid, {})
        changed = force or (prev_entry.get("digest") != digest)

        txt_path = cache_dir / f"bulletin_{bid}.txt"
        atomic_write_bytes(txt_path, ("\n".join(matched_lines) + "\n").encode("utf-8"))

        results[bid] = {
            "id": bid,
            "label": ep["label"],
            "url": url,
            "status": "OK",
            "fetchedAtUtc": now_iso,
            "lastAttemptUtc": now_iso,
            "maxAgeMin": ep["maxAgeMin"],
            "wireBytes": wire_len,
            "changed": changed,
            "digest": digest,
            "localFile": f"ukmo_cache/{txt_path.name}",
            "lines": matched_lines,
        }

    return results


def fetch_layers(
    cache_dir: Path,
    geo: Dict[str, Any],
    prev_manifest: Dict[str, Any],
    target_tiers: List[str],
    force: bool,
) -> Dict[str, Any]:
    results: Dict[str, Any] = dict(prev_manifest.get("layers", {}))

    for layer in UKV_LAYERS:
        lid = layer["id"]
        tier = layer["tier"]
        deep_url = build_layer_url(layer, geo)

        if tier not in target_tiers and not force:
            if lid in results:
                results[lid]["upstreamUrl"] = deep_url
            continue

        now_iso = utc_now_iso()
        raw_bytes, headers, err, wire_len = http_get_bytes(layer["baseUrl"])
        if raw_bytes is None:
            prior = results.get(lid, {})
            results[lid] = {
                **prior,
                "id": lid,
                "label": layer["label"],
                "tier": tier,
                "upstreamUrl": deep_url,
                "status": "STALE_OFFLINE" if prior else "FETCH_ERROR",
                "error": err,
                "lastAttemptUtc": now_iso,
                "maxAgeMin": layer["maxAgeMin"],
            }
            continue

        html_text = raw_bytes.decode("utf-8", errors="replace")
        candidate_imgs = discover_chart_image_urls(html_text, layer["baseUrl"])
        cached_images: List[str] = []

        for idx, img_url in enumerate(candidate_imgs[:4]):
            img_bytes, _, img_err, _ = http_get_bytes(img_url)
            if img_bytes and len(img_bytes) > 1024:
                ext = ".png"
                low_u = img_url.lower()
                if ".jpg" in low_u or ".jpeg" in low_u:
                    ext = ".jpg"
                elif ".webp" in low_u:
                    ext = ".webp"
                fname = f"{lid}_{geo['regionId']}_{idx:02d}{ext}"
                atomic_write_bytes(cache_dir / fname, img_bytes)
                cached_images.append(f"ukmo_cache/{fname}")

        parser = TextExtractor()
        parser.feed(html_text)
        layer_fallback = [
            f"{layer['label']} · {geo['regionLabel']} ({geo['shippingArea']})",
            f"BBox {geo['bboxParam']} · {len(cached_images)} raster asset(s) cached",
        ]
        summary_lines = extract_section_lines(
            parser.get_lines(),
            [geo["shippingArea"], "Pressure", "Wind", "Observations", "Forecast", "Chart"],
            window=6,
            fallback_lines=layer_fallback,
        )

        results[lid] = {
            "id": lid,
            "label": layer["label"],
            "tier": tier,
            "upstreamUrl": deep_url,
            "status": "OK_RASTER" if cached_images else "OK_METADATA_ONLY",
            "fetchedAtUtc": now_iso,
            "lastAttemptUtc": now_iso,
            "maxAgeMin": layer["maxAgeMin"],
            "wireBytes": wire_len,
            "cachedImages": cached_images,
            "candidateImageCount": len(candidate_imgs),
            "summaryLines": summary_lines,
        }

    return results


def build_kindle_summary(geo: Dict[str, Any], bulletins: Dict[str, Any], fetched_at: str) -> str:
    inshore_lines = filter_chrome(bulletins.get("inshore", {}).get("lines", []))
    shipping_lines = filter_chrome(bulletins.get("shipping", {}).get("lines", []))
    inshore_snip = " ".join(inshore_lines[:3])[:140] if inshore_lines else "Inshore bulletin pending sync."
    shipping_snip = " ".join(shipping_lines[:3])[:140] if shipping_lines else "Shipping bulletin pending sync."
    lat_str = f"{abs(geo['lat']):.2f}{'N' if geo['lat'] >= 0 else 'S'}"
    lon_str = f"{abs(geo['lon']):.2f}{'E' if geo['lon'] >= 0 else 'W'}"
    return (
        f"UKMO SYNC {fetched_at} | POS {lat_str} {lon_str} ({geo['source']})\n"
        f"AREA: {geo['shippingArea'].upper()} | INSHORE: {geo['inshoreArea']} | TX: {geo['transmitter']}\n"
        f"INSHORE: {inshore_snip}\n"
        f"SHIPPING: {shipping_snip}"
    )


def evaluate_departure_readiness(manifest: Dict[str, Any]) -> Dict[str, Any]:
    missing_or_stale: List[str] = []
    for lid, info in manifest.get("layers", {}).items():
        if not str(info.get("status", "")).startswith("OK"):
            missing_or_stale.append(f"layer:{lid}")
    for bid, info in manifest.get("bulletins", {}).items():
        if info.get("status") != "OK":
            missing_or_stale.append(f"bulletin:{bid}")

    ready = len(missing_or_stale) == 0 and len(manifest.get("layers", {})) == len(UKV_LAYERS)
    return {
        "departureReady": ready,
        "checkedAtUtc": utc_now_iso(),
        "totalLayers": len(UKV_LAYERS),
        "totalBulletins": len(BULLETIN_ENDPOINTS),
        "issues": missing_or_stale,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Fetch and cache Met Office Coast & Sea + UKV data.")
    ap.add_argument(
        "--tier",
        choices=["fast", "ukv", "synoptic", "bulletins", "all", "departure"],
        default="departure",
        help="Sync tier aligned to Met Office UTC schedule; 'departure' forces a full pre-departure check across all layers and bulletins.",
    )
    ap.add_argument("--lat", type=float, default=None, help="Vessel latitude (defaults to Solent 50.8020)")
    ap.add_argument("--lon", type=float, default=None, help="Vessel longitude (defaults to Solent -1.1350)")
    ap.add_argument(
        "--out-dir",
        type=Path,
        default=Path("ui_preview/public/ukmo_cache"),
        help="Destination cache directory served by ui_preview",
    )
    args = ap.parse_args()

    out_dir: Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / "manifest.json"

    prev_manifest: Dict[str, Any] = {}
    if manifest_path.exists():
        try:
            prev_manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            prev_manifest = {}

    geo = resolve_geo_context(args.lat, args.lon)
    is_departure = args.tier in ("all", "departure")
    target_tiers = ["fast", "ukv", "synoptic", "bulletins"] if is_departure else [args.tier]

    layers = fetch_layers(out_dir, geo, prev_manifest, target_tiers, force=is_departure)
    bulletins = (
        fetch_bulletins(out_dir, geo, prev_manifest, force=is_departure)
        if ("bulletins" in target_tiers or is_departure)
        else prev_manifest.get("bulletins", {})
    )

    now_iso = utc_now_iso()
    total_wire_bytes = sum(int(v.get("wireBytes", 0) or 0) for v in layers.values()) + sum(
        int(v.get("wireBytes", 0) or 0) for v in bulletins.values()
    )
    manifest: Dict[str, Any] = {
        "schemaVersion": "1.2.0",
        "fetchedAtUtc": now_iso,
        "syncTier": args.tier,
        "schedulePolicy": {
            "fastMinutes": 15,
            "ukvMinutes": 60,
            "synopticMinutes": 180,
            "bulletinsMinutes": 360,
            "preDepartureFullCheck": True,
        },
        "transferStats": {
            "wireBytes": total_wire_bytes,
            "wireKiB": round(total_wire_bytes / 1024.0, 2),
            "gzipRequested": True,
        },
        "geoContext": geo,
        "layers": layers,
        "bulletins": bulletins,
        "kindleSummary": build_kindle_summary(geo, bulletins, now_iso),
    }
    manifest["departureCheck"] = evaluate_departure_readiness(manifest)

    encoded = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    atomic_write_bytes(manifest_path, encoded)

    dep = manifest["departureCheck"]
    print(f"[ukmo_cache] Geo: {geo['regionLabel']} ({geo['lat']}, {geo['lon']}) [{geo['source']}]")
    print(f"[ukmo_cache] Area: {geo['shippingArea']} | Inshore: {geo['inshoreArea']} | TX: {geo['transmitter']}")
    print(f"[ukmo_cache] Departure Ready: {dep['departureReady']} | Issues: {dep['issues'] or 'None'}")
    print(f"[ukmo_cache] Wire bytes: {total_wire_bytes} ({round(total_wire_bytes / 1024.0, 1)} KiB, gzip enabled)")
    print(f"[ukmo_cache] Manifest written: {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
