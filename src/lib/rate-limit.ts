/**
 * In-memory rate limiter by identifier (e.g. IP).
 * For production at scale, consider Redis/Upstash. Suitable for single-instance or low traffic.
 */

const store = new Map<string, { count: number; resetAt: number }>();

function now() {
  return Date.now();
}

/**
 * Returns true if the request is allowed, false if rate limited.
 * @param identifier - e.g. IP address
 * @param limit - max requests per window
 * @param windowMs - window in milliseconds
 */
export function checkRateLimit(
  identifier: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const key = identifier.trim() || "anonymous";
  const n = now();
  let entry = store.get(key);

  if (!entry) {
    entry = { count: 1, resetAt: n + windowMs };
    store.set(key, entry);
    return { allowed: true, remaining: limit - 1, resetAt: entry.resetAt };
  }

  if (n >= entry.resetAt) {
    entry = { count: 1, resetAt: n + windowMs };
    store.set(key, entry);
    return { allowed: true, remaining: limit - 1, resetAt: entry.resetAt };
  }

  entry.count += 1;
  const remaining = Math.max(0, limit - entry.count);
  const allowed = entry.count <= limit;
  return { allowed, remaining, resetAt: entry.resetAt };
}

/** Optional: prune old entries to avoid unbounded growth. Call from cron or periodically. */
export function pruneRateLimitStore(maxAgeMs: number): void {
  const n = now();
  for (const [key, entry] of store.entries()) {
    if (n >= entry.resetAt + maxAgeMs) store.delete(key);
  }
}
