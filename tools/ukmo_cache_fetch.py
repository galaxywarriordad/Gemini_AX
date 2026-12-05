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
    "Chrome/131.0.0.0 Safari/537.36 GeminiAX-MarineCache/1.3"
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
        "adjacentShipping": ["Portland", "Dover"],
        "inshoreArea": "Lyme Regis to Selsey Bill",
        "adjacentInshore": ["Start Point to Lyme Regis", "Selsey Bill to North Foreland"],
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
        "adjacentShipping": ["Wight", "Plymouth"],
        "inshoreArea": "Start Point to Lyme Regis",
        "adjacentInshore": ["Lyme Regis to Selsey Bill", "Land's End to Start Point"],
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
        "adjacentShipping": ["Portland", "Sole"],
        "inshoreArea": "Land's End to Start Point",
        "adjacentInshore": ["Start Point to Lyme Regis"],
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
        "adjacentShipping": ["Wight", "Thames"],
        "inshoreArea": "Selsey Bill to North Foreland",
        "adjacentInshore": ["Lyme Regis to Selsey Bill", "North Foreland to Harwich"],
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
        "adjacentShipping": ["Dover", "Humber"],
        "inshoreArea": "North Foreland to Harwich",
        "adjacentInshore": ["Selsey Bill to North Foreland"],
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
        "shippingArea": "Sole",
        "adjacentShipping": ["Plymouth", "Fastnet"],
        "inshoreArea": "Offshore (>12 nm · Refer to High Seas)",
        "adjacentInshore": ["Land's End to Start Point"],
        "highSeasArea": "METAREA 2 · Sole & Biscay North",
        "beachArea": "Offshore Passage (No Beach)",
        "transmitter": "Corsen [A] / Niton [I] · 518 kHz",
        "obsStations": ["Brittany Buoy 62163", "Gascogne Buoy 62001"],
    },
]

KNOWN_AREAS = [
    "Wight", "Portland", "Plymouth", "Dover", "Thames", "Humber", "Sole",
    "Fastnet", "Irish Sea", "Lundy", "Shannon", "Rockall", "Malin", "Hebrides",
    "Bailey", "Fair Isle", "Faeroes", "Southeast Iceland", "Utsire", "Forties",
    "Cromarty", "Forth", "Tyne", "Dogger", "Fisher", "German Bight",
]

WIND_DIR_MAP: Dict[str, str] = {
    "north-northeast": "NNE",
    "north northeast": "NNE",
    "north-northwest": "NNW",
    "north northwest": "NNW",
    "northeast": "NE",
    "northwest": "NW",
    "east-northeast": "ENE",
    "east northeast": "ENE",
    "east-southeast": "ESE",
    "east southeast": "ESE",
    "south-southeast": "SSE",
    "south southeast": "SSE",
    "south-southwest": "SSW",
    "south southwest": "SSW",
    "west-southwest": "WSW",
    "west southwest": "WSW",
    "west-northwest": "WNW",
    "west northwest": "WNW",
    "southeast": "SE",
    "southwest": "SW",
    "northeasterly": "NE",
    "northwesterly": "NW",
    "southeasterly": "SE",
    "southwesterly": "SW",
    "northerly": "N",
    "easterly": "E",
    "southerly": "S",
    "westerly": "W",
    "north": "N",
    "east": "E",
    "south": "S",
    "west": "W",
    "variable": "VARIABLE",
}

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
        "adjacentShipping": matched.get("adjacentShipping", []),
        "inshoreArea": matched["inshoreArea"],
        "adjacentInshore": matched.get("adjacentInshore", []),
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


def _parse_met_time(time_str: str, date_str: Optional[str], fallback_dt: dt.datetime) -> str:
    hh, mm = 0, 0
    m_hm = re.match(r"^(\d{1,2}):(\d{2})$", time_str.strip())
    if m_hm:
        hh = min(23, int(m_hm.group(1)))
        mm = min(59, int(m_hm.group(2)))
    base_date = fallback_dt.date()
    if date_str:
        m_d = re.search(r"(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})", date_str)
        if m_d:
            try:
                parsed_d = dt.datetime.strptime(
                    f"{int(m_d.group(1)):02d} {m_d.group(2).title()} {m_d.group(3)}",
                    "%d %b %Y",
                ).date()
                base_date = parsed_d
            except ValueError:
                pass
    return dt.datetime(
        base_date.year, base_date.month, base_date.day, hh, mm, tzinfo=dt.timezone.utc
    ).strftime("%Y-%m-%dT%H:%M:%SZ")


def extract_timing_and_synopsis(lines: List[str], fetched_at_utc: str) -> Tuple[Dict[str, Any], Optional[str]]:
    clean = filter_chrome(lines)
    joined = " ".join(clean)
    try:
        fetched_dt = dt.datetime.strptime(fetched_at_utc, "%Y-%m-%dT%H:%M:%SZ").replace(
            tzinfo=dt.timezone.utc
        )
    except ValueError:
        fetched_dt = dt.datetime.now(dt.timezone.utc)

    issued_at_utc = fetched_at_utc
    valid_from_utc: Optional[str] = None
    valid_to_utc: Optional[str] = None
    window_label: Optional[str] = None

    m_issued = re.search(
        r"issued\s+at[:\s]+(\d{1,2}:\d{2})\s*\(?utc\)?(?:\s+on\s+([A-Za-z]+\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4}))?",
        joined,
        re.IGNORECASE,
    )
    if m_issued:
        issued_at_utc = _parse_met_time(m_issued.group(1), m_issued.group(2), fetched_dt)

    m_period = re.search(
        r"(?:for\s+the\s+period\s+)?(\d{1,2}:\d{2})\s*\(?utc\)?\s+on\s+([A-Za-z]+\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4})\s+to\s+(\d{1,2}:\d{2})\s*\(?utc\)?\s+on\s+([A-Za-z]+\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4})",
        joined,
        re.IGNORECASE,
    )
    if m_period:
        t1, d1, t2, d2 = m_period.groups()
        valid_from_utc = _parse_met_time(t1, d1, fetched_dt)
        valid_to_utc = _parse_met_time(t2, d2, fetched_dt)
        window_label = f"{t1} UTC {d1} to {t2} UTC {d2}"
    elif "24 hour forecast" in joined.lower():
        window_label = "24h Forecast + Outlook"

    general_synopsis: Optional[str] = None
    for idx, line in enumerate(clean):
        low = line.lower()
        if "general synopsis" in low or "general situation" in low:
            chunk = clean[idx : min(len(clean), idx + 4)]
            syn_text = " ".join(chunk)
            general_synopsis = syn_text[:420]
            break

    return (
        {
            "issuedAtUtc": issued_at_utc,
            "validFromUtc": valid_from_utc,
            "validToUtc": valid_to_utc,
            "windowLabel": window_label,
        },
        general_synopsis,
    )


def _extract_wind_dir(text: str) -> Optional[str]:
    low = text.lower()
    for phrase in sorted(WIND_DIR_MAP.keys(), key=len, reverse=True):
        if re.search(r"\b" + re.escape(phrase) + r"\b", low):
            return WIND_DIR_MAP[phrase]
    return None


def _extract_force_range(text: str) -> Tuple[Optional[int], Optional[int]]:
    low = text.lower()
    forces: List[int] = []
    for m in re.finditer(r"\bforce\s+(\d{1,2})(?:\s*(?:to|-|or)\s*(\d{1,2}))?\b", low):
        forces.append(int(m.group(1)))
        if m.group(2):
            forces.append(int(m.group(2)))
    if not forces and any(k in low for k in ("wind", "variable", "breeze", "gale", "storm", "calm")):
        for m in re.finditer(r"\b([0-9]|1[0-2])\s*(?:to|-|or)\s*([0-9]|1[0-2])\b", low):
            forces.append(int(m.group(1)))
            forces.append(int(m.group(2)))
    if not forces:
        return None, None
    clamped = [max(0, min(12, f)) for f in forces]
    return min(clamped), max(clamped)


def _extract_shift(text: str) -> Dict[str, Optional[str]]:
    low = text.lower()
    for pat, kind in [
        (r"\b(backing\s+[a-z\-]+(?:\s+(?:or\s+[a-z\-]+\s+)?\d{1,2}\s*(?:to|or)\s*\d{1,2})?)\b", "backing"),
        (r"\b(veering\s+[a-z\-]+(?:\s+(?:or\s+[a-z\-]+\s+)?\d{1,2}\s*(?:to|or)\s*\d{1,2})?)\b", "veering"),
        (r"\b(becoming\s+[a-z\-]+(?:\s+(?:or\s+[a-z\-]+\s+)?\d{1,2}\s*(?:to|or)\s*\d{1,2})?)\b", "steady"),
    ]:
        m = re.search(pat, low)
        if m:
            raw_s = m.group(1).strip()
            resolved_kind = kind
            if "veer" in raw_s:
                resolved_kind = "veering"
            elif "back" in raw_s:
                resolved_kind = "backing"
            return {"type": resolved_kind, "raw": raw_s}
    if "variable" in low:
        return {"type": "variable", "raw": "variable"}
    return {"type": None, "raw": None}


def _extract_gust_note(text: str) -> Optional[str]:
    m = re.search(r"([^.!?]*\b(?:gust(?:s|ing)?|occasionally\s+\d{1,2}|squall(?:s|y)?)\b[^.!?]*)", text, re.IGNORECASE)
    return m.group(1).strip() if m else None


def _extract_sea_state(text: str) -> Tuple[Optional[str], Optional[str]]:
    low = text.lower()
    ordered = [
        ("Phenomenal", "phenomenal"),
        ("Very High", "very high"),
        ("High", "high"),
        ("Very Rough", "very rough"),
        ("Rough", "rough"),
        ("Moderate", "moderate"),
        ("Slight", "slight"),
        ("Smooth", "smooth"),
    ]
    for label, needle in ordered:
        if re.search(r"\b" + re.escape(needle) + r"\b", low):
            m_sent = re.search(
                r"([^.!?]*\b(?:" + re.escape(needle) + r"|sea\s+state|swell)\b[^.!?]*\.?)",
                text,
                re.IGNORECASE,
            )
            raw_s = m_sent.group(1).strip() if m_sent else label
            return label, raw_s
    return None, None


def _extract_weather_tags(text: str) -> Tuple[List[str], Optional[str]]:
    low = text.lower()
    rules = [
        ("Squalls", r"\bsquall(?:s|y)?\b"),
        ("Thunder", r"\bthunder(?:storm|y)?\b"),
        ("Fog", r"\bfog(?:gy)?\b"),
        ("Mist", r"\bmist(?:y)?\b"),
        ("Drizzle", r"\bdrizzle\b"),
        ("Showers", r"\bshower(?:s|y)?\b"),
        ("Rain", r"\brain(?:s|y)?\b"),
        ("Haze", r"\bhaze\b"),
        ("Fair", r"\bfair\b"),
    ]
    tags: List[str] = []
    for tag, pat in rules:
        if re.search(pat, low):
            tags.append(tag)
    m_w = re.search(r"([^.!?]*\b(?:" + "|".join(r for _, r in rules) + r")\b[^.!?]*\.?)", low)
    raw_w = m_w.group(1).strip() if m_w else (", ".join(tags) if tags else None)
    return tags, raw_w


def _extract_visibility(text: str) -> Tuple[Optional[str], Optional[str]]:
    low = text.lower()
    for label, pat in [
        ("Very Poor", r"\bvery poor\b"),
        ("Fog", r"\bfog\b"),
        ("Poor", r"\bpoor\b"),
        ("Moderate", r"\bmoderate\b"),
        ("Good", r"\bgood\b"),
    ]:
        if re.search(pat, low):
            m_v = re.search(r"([^.!?]*\b(?:visibility|" + pat + r")\b[^.!?]*\.?)", text, re.IGNORECASE)
            raw_v = m_v.group(1).strip() if m_v else label
            return label, raw_v
    return None, None


def _parse_block_fields(
    block_text: str,
    scope_used: str,
    source_area_label: str,
    fallback_applied: bool,
) -> Dict[str, Any]:
    wind_dir = _extract_wind_dir(block_text)
    force_min, force_max = _extract_force_range(block_text)
    shift = _extract_shift(block_text)
    gust_note = _extract_gust_note(block_text)
    sea_state, sea_state_raw = _extract_sea_state(block_text)
    weather_tags, weather_raw = _extract_weather_tags(block_text)
    visibility, visibility_raw = _extract_visibility(block_text)

    wind_summary: Optional[str] = None
    m_wind = re.search(
        r"([^.!?]*\b(?:wind|variable|force\s+\d|northerly|southerly|easterly|westerly|north|south|east|west)\b[^.!?]*\.?)",
        block_text,
        re.IGNORECASE,
    )
    if m_wind:
        wind_summary = m_wind.group(1).strip()

    has_core = any(
        x is not None for x in (wind_dir, force_min, force_max, sea_state, visibility)
    )

    return {
        "hasCoreData": has_core,
        "scopeUsed": scope_used,
        "sourceAreaLabel": source_area_label,
        "fallbackApplied": fallback_applied,
        "windSummary": wind_summary,
        "windDir": wind_dir,
        "forceMin": force_min,
        "forceMax": force_max,
        "shift": shift,
        "gustNote": gust_note,
        "seaState": sea_state,
        "seaStateRaw": sea_state_raw,
        "weatherTags": weather_tags,
        "weatherRaw": weather_raw,
        "visibility": visibility,
        "visibilityRaw": visibility_raw,
    }


def _find_area_slice_text(clean_lines: List[str], area_name: str, window: int = 12) -> Optional[str]:
    target = area_name.strip().lower()
    if not target:
        return None
    for idx, line in enumerate(clean_lines):
        low = line.lower().strip()
        if low == target or low.startswith(target + " ") or (target in low and len(line) < 90):
            return " ".join(clean_lines[idx : min(len(clean_lines), idx + window)])
    return None


def parse_bulletin_structured(
    bid: str,
    lines: List[str],
    geo: Dict[str, Any],
    fetched_at_utc: str,
    matched_lines: List[str],
) -> Dict[str, Any]:
    clean = filter_chrome(lines)
    timing, general_synopsis = extract_timing_and_synopsis(clean, fetched_at_utc)

    primary_key = geo["shippingArea"] if bid != "inshore" else geo["inshoreArea"]
    adjacent_candidates: List[str] = (
        list(geo.get("adjacentShipping", []))
        if bid != "inshore"
        else list(geo.get("adjacentInshore", []))
    )
    for k in KNOWN_AREAS:
        if k.lower() != primary_key.lower() and k not in adjacent_candidates:
            adjacent_candidates.append(k)

    areas: Dict[str, Any] = {}
    primary_parsed: Optional[Dict[str, Any]] = None

    # Tier 1: Exact target area
    exact_text = _find_area_slice_text(clean, primary_key, window=12)
    if exact_text:
        cand = _parse_block_fields(
            exact_text,
            scope_used="EXACT_AREA",
            source_area_label=primary_key,
            fallback_applied=False,
        )
        if cand["hasCoreData"]:
            primary_parsed = cand

    # Tier 2: Wider / adjacent area escalation if exact area had no core fields
    if primary_parsed is None:
        for adj_name in adjacent_candidates:
            adj_text = _find_area_slice_text(clean, adj_name, window=10)
            if not adj_text:
                continue
            cand = _parse_block_fields(
                adj_text,
                scope_used="ADJACENT_REGION",
                source_area_label=adj_name,
                fallback_applied=True,
            )
            if cand["hasCoreData"]:
                primary_parsed = cand
                break

    # Tier 3: Synopsis / bulletin-wide fallback if still empty
    if primary_parsed is None:
        syn_pool = " ".join(
            [s for s in (general_synopsis, " ".join(matched_lines), " ".join(clean[:24])) if s]
        )
        cand = _parse_block_fields(
            syn_pool,
            scope_used="SYNOPTIC_FALLBACK",
            source_area_label=geo.get("highSeasArea") or geo.get("regionLabel") or "Synopsis",
            fallback_applied=True,
        )
        primary_parsed = cand

    areas[primary_key] = primary_parsed

    # Also parse any other clearly present known sea areas for multi-area inspection
    for other_area in KNOWN_AREAS:
        if other_area.lower() == primary_key.lower() or len(areas) >= 8:
            continue
        other_text = _find_area_slice_text(clean, other_area, window=8)
        if other_text:
            other_p = _parse_block_fields(
                other_text,
                scope_used="EXACT_AREA",
                source_area_label=other_area,
                fallback_applied=False,
            )
            if other_p["hasCoreData"]:
                areas[other_area] = other_p

    # Gale / Storm / Strong Wind warning scan
    scan_corpus = " ".join([general_synopsis or "", " ".join(matched_lines), " ".join(clean[:40])]).lower()
    matched_keywords: List[str] = []
    severity = "NONE"

    hazard_checks: List[Tuple[str, str, str]] = [
        ("STORM", "Hurricane force 12", r"\bhurricane\s+force\s+12\b"),
        ("STORM", "Violent storm force 11", r"\bviolent\s+storm\s+force\s+11\b"),
        ("STORM", "Storm force 10", r"\bstorm\s+force\s+10\b"),
        ("GALE", "Severe gale force 9", r"\bsevere\s+gale\s+force\s+9\b"),
        ("GALE", "Gale warning / Force 8+", r"\b(?:gale\s+warning|gales?\s+imminent|gale\s+force\s+8|force\s+(?:8|9|10|11|12))\b"),
        ("STRONG_WIND", "Strong wind / Squalls", r"\b(?:strong\s+wind|force\s+(?:6|7)|squall(?:s|y)?)\b"),
    ]
    sev_rank = {"NONE": 0, "STRONG_WIND": 1, "GALE": 2, "STORM": 3}

    for lvl, label_kw, pat in hazard_checks:
        if re.search(pat, scan_corpus):
            matched_keywords.append(label_kw)
            if sev_rank[lvl] > sev_rank[severity]:
                severity = lvl

    affected_areas: List[str] = []
    for a_name, a_info in areas.items():
        a_blob = " ".join(
            [
                str(a_info.get("windSummary") or ""),
                str(a_info.get("gustNote") or ""),
                " ".join(a_info.get("weatherTags") or []),
            ]
        ).lower()
        f_max = a_info.get("forceMax")
        if (isinstance(f_max, int) and f_max >= 6) or any(
            tok in a_blob for tok in ("gale", "storm", "force 8", "force 9", "force 10", "squall")
        ):
            affected_areas.append(a_name)

    has_warning = severity != "NONE"
    headline: Optional[str] = None
    if has_warning:
        area_tag = ", ".join(affected_areas[:3]) if affected_areas else primary_key
        f_min = primary_parsed.get("forceMin")
        f_max = primary_parsed.get("forceMax")
        force_tag = (
            f" F{f_min}-{f_max}"
            if isinstance(f_min, int) and isinstance(f_max, int)
            else ""
        )
        headline = f"{severity}{force_tag} · {area_tag}"

    return {
        "timing": timing,
        "generalSynopsis": general_synopsis,
        "warnings": {
            "hasWarning": has_warning,
            "severity": severity,
            "matchedKeywords": matched_keywords,
            "affectedAreas": affected_areas,
            "headline": headline,
        },
        "areas": areas,
    }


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
        parsed_block = parse_bulletin_structured(bid, lines, geo, now_iso, matched_lines)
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
            "parsed": parsed_block,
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
    inshore_entry = bulletins.get("inshore", {})
    shipping_entry = bulletins.get("shipping", {})
    inshore_lines = filter_chrome(inshore_entry.get("lines", []))
    shipping_lines = filter_chrome(shipping_entry.get("lines", []))
    inshore_snip = " ".join(inshore_lines[:3])[:140] if inshore_lines else "Inshore bulletin pending sync."
    shipping_snip = " ".join(shipping_lines[:3])[:140] if shipping_lines else "Shipping bulletin pending sync."
    lat_str = f"{abs(geo['lat']):.2f}{'N' if geo['lat'] >= 0 else 'S'}"
    lon_str = f"{abs(geo['lon']):.2f}{'E' if geo['lon'] >= 0 else 'W'}"

    warn_headline = None
    for b_id in ("shipping", "inshore", "high-seas"):
        w = (bulletins.get(b_id, {}).get("parsed") or {}).get("warnings") or {}
        if w.get("hasWarning") and w.get("headline"):
            warn_headline = w["headline"]
            break

    base = (
        f"UKMO SYNC {fetched_at} | POS {lat_str} {lon_str} ({geo['source']})\n"
        f"AREA: {geo['shippingArea'].upper()} | INSHORE: {geo['inshoreArea']} | TX: {geo['transmitter']}\n"
        f"INSHORE: {inshore_snip}\n"
        f"SHIPPING: {shipping_snip}"
    )
    if warn_headline:
        return f"WARN: {warn_headline}\n{base}"
    return base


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
        "schemaVersion": "1.3.0",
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
