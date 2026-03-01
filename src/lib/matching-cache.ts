/**
 * Matching cache: in-memory TTL cache for match results.
 * Key: candidateId + criteria hash. Optional: replace with Redis (REDIS_URL) for multi-instance.
 */

import type { MatchResult } from "./matching";

const TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ENTRIES = 500;

type Entry = { result: MatchResult; expiresAt: number };

const cache = new Map<string, Entry>();

function hashCriteria(criteria: Record<string, unknown>): string {
  try {
    return JSON.stringify(criteria);
  } catch {
    return "";
  }
}

export function getCachedMatch(candidateId: string, criteria: Record<string, unknown>): MatchResult | null {
  const key = `${candidateId}:${hashCriteria(criteria)}`;
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.result;
}

export function setCachedMatch(
  candidateId: string,
  criteria: Record<string, unknown>,
  result: MatchResult
): void {
  if (cache.size >= MAX_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  const key = `${candidateId}:${hashCriteria(criteria)}`;
  cache.set(key, { result, expiresAt: Date.now() + TTL_MS });
}
