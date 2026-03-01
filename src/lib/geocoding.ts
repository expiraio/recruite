/**
 * Open-source geocoding via Nominatim (OpenStreetMap).
 * Usage: 1 request per second, identify with User-Agent.
 * Use for single geocode on search; do not use for live autocomplete (against policy).
 */

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const USER_AGENT = "ViridialRecruite/1.0 (recruitment; geocode search center)";
const CACHE_MAX = 500;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export type GeocodeResult = {
  lat: number;
  lon: number;
  displayName: string;
  type?: string;
  importance?: number;
};

const geocodeCache = new Map<string, { result: GeocodeResult; at: number }>();

function cacheGet(q: string): GeocodeResult | null {
  const key = q.trim().toLowerCase();
  const entry = geocodeCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    geocodeCache.delete(key);
    return null;
  }
  return entry.result;
}

function cacheSet(q: string, result: GeocodeResult): void {
  const key = q.trim().toLowerCase();
  if (geocodeCache.size >= CACHE_MAX) {
    const first = geocodeCache.keys().next().value;
    if (first) geocodeCache.delete(first);
  }
  geocodeCache.set(key, { result, at: Date.now() });
}

let lastRequestTime = 0;
const MIN_INTERVAL_MS = 1100; // > 1 req/sec

async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, MIN_INTERVAL_MS - (now - lastRequestTime));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestTime = Date.now();
}

/**
 * Geocode a single address/place name (e.g. "Paris", "Lyon, France").
 * Returns the best match or null if not found. Results are cached 24h.
 */
export async function geocode(query: string): Promise<GeocodeResult | null> {
  const q = query.trim();
  if (!q) return null;
  const cached = cacheGet(q);
  if (cached) return cached;
  await throttle();
  const params = new URLSearchParams({
    q,
    format: "json",
    limit: "1",
    addressdetails: "0",
  });
  const res = await fetch(`${NOMINATIM_BASE}/search?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string; type?: string; importance?: number }>;
  const first = data?.[0];
  if (!first?.lat || !first?.lon) return null;
  const lat = parseFloat(first.lat);
  const lon = parseFloat(first.lon);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
  const result: GeocodeResult = {
    lat,
    lon,
    displayName: first.display_name ?? query,
    type: first.type,
    importance: first.importance,
  };
  cacheSet(q, result);
  return result;
}

/**
 * Search for places by name (e.g. for admin or one-off lookup).
 * Respects 1 req/sec; do not use for live autocomplete (use DB locations or Photon instead).
 */
export async function searchPlaces(query: string, limit = 5): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (!q) return [];
  await throttle();
  const params = new URLSearchParams({
    q,
    format: "json",
    limit: String(Math.min(limit, 10)),
    addressdetails: "0",
  });
  const res = await fetch(`${NOMINATIM_BASE}/search?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: 0 },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string; type?: string; importance?: number }>;
  if (!Array.isArray(data)) return [];
  return data
    .filter((r) => r?.lat != null && r?.lon != null)
    .map((r) => ({
      lat: parseFloat(r.lat),
      lon: parseFloat(r.lon),
      displayName: r.display_name ?? "",
      type: r.type,
      importance: r.importance,
    }))
    .filter((r) => !Number.isNaN(r.lat) && !Number.isNaN(r.lon));
}
