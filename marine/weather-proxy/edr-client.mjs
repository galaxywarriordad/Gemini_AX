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

export function extractTimeSeriesFromCoverageJson(coverageJson, paramKey) {
  const coverages = Array.isArray(coverageJson?.coverages) ? coverageJson.coverages : [];
  for (const cov of coverages) {
    const range = cov?.ranges?.[paramKey];
    const tValues = cov?.domain?.axes?.t?.values;
    if (range && Array.isArray(range.values) && Array.isArray(tValues)) {
      const axisNames = Array.isArray(range.axisNames) ? range.axisNames : ['t'];
      const shape = Array.isArray(range.shape) ? range.shape : [range.values.length];
      const tIndex = axisNames.indexOf('t');

      if (axisNames.length === 1 && tIndex === 0) {
        return tValues.map((time, i) => ({ time, value: range.values[i] ?? null }));
      }
      if (tIndex === 0 && shape.length >= 2) {
        const stride = shape.slice(1).reduce((acc, n) => acc * Number(n || 1), 1);
        return tValues.map((time, i) => ({
          time,
          value: range.values[i * stride] ?? null,
          slice: range.values.slice(i * stride, (i + 1) * stride),
        }));
      }
      return tValues.map((time, i) => ({ time, value: range.values[i] ?? null }));
    }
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
