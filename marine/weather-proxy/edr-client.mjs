export function formatEdrPoint(lat, lon) {
  // EDR /position requires POINT(longitude latitude)
  return `POINT(${Number(lon)} ${Number(lat)})`;
}

export function buildEdrPositionUrl({
  baseUrl,
  collection,
  instance,
  lat,
  lon,
  parameterNames = [],
  datetime,
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const url = new URL(
    `${cleanBase}/collections/${encodeURIComponent(collection)}/instances/${encodeURIComponent(instance)}/position`
  );
  url.searchParams.set('coords', formatEdrPoint(lat, lon));
  if (Array.isArray(parameterNames) && parameterNames.length > 0) {
    url.searchParams.set('parameter-name', parameterNames.join(','));
  }
  if (datetime) {
    url.searchParams.set('datetime', datetime);
  }
  return url.toString();
}

export function extractTimeSeriesFromCoverageJson(coverageJson, paramKey, preferredPercentile = '50') {
  const coverages = Array.isArray(coverageJson?.coverages) ? coverageJson.coverages : [];
  for (const cov of coverages) {
    const range = cov?.ranges?.[paramKey];
    const tValues = cov?.domain?.axes?.t?.values;
    if (!range || !Array.isArray(range.values) || !Array.isArray(tValues)) continue;

    const axisNames = Array.isArray(range.axisNames) ? range.axisNames : ['t'];
    const shape = Array.isArray(range.shape) ? range.shape : [];
    const pValues = cov?.domain?.axes?.percentiles?.values;

    // Case 1: 2D ["percentiles", "t"] with shape [P, T]
    if (axisNames.length === 2 && axisNames[0] === 'percentiles' && axisNames[1] === 't') {
      const pLen = Number(shape[0] || (Array.isArray(pValues) ? pValues.length : 1) || 1);
      const tLen = Number(shape[1] || tValues.length || 0);
      let pIdx = 0;
      if (Array.isArray(pValues) && pValues.length > 0) {
        const found = pValues.findIndex((v) => String(v) === String(preferredPercentile));
        pIdx = found >= 0 ? found : Math.min(pLen - 1, Math.floor(pLen / 2));
      } else if (pLen > 1) {
        pIdx = Math.min(pLen - 1, Math.floor(pLen / 2));
      }
      const offset = pIdx * tLen;
      const count = Math.min(tValues.length, Math.max(0, range.values.length - offset));
      return tValues.slice(0, count).map((time, tIdx) => ({
        time,
        value: range.values[offset + tIdx] ?? null,
      }));
    }

    // Case 2: 1D ["t"]
    if (axisNames.length === 1 && axisNames[0] === 't') {
      return tValues.map((time, i) => ({
        time,
        value: range.values[i] ?? null,
      }));
    }

    // Generic fallback
    return tValues.map((time, i) => ({
      time,
      value: range.values[i] ?? null,
    }));
  }
  return [];
}

export async function fetchEdrJson({ url, apiKey }) {
  const res = await fetch(url, {
    headers: {
      apikey: apiKey,
      accept: 'application/json',
    },
  });

  if (res.status === 204) {
    return { status: 204, noContent: true, data: null };
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const msg = data?.message || `EDR HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return { status: res.status, noContent: false, data };
}
