import { describe, it, expect } from "vitest";
import { checkRateLimit, pruneRateLimitStore } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  it("allows requests under the limit", () => {
    const key = `test-allow-${Date.now()}-${Math.random()}`;
    const limit = 3;
    const windowMs = 60_000;

    const r1 = checkRateLimit(key, limit, windowMs);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(key, limit, windowMs);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(key, limit, windowMs);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("blocks requests over the limit", () => {
    const key = `test-block-${Date.now()}-${Math.random()}`;
    const limit = 2;
    const windowMs = 60_000;

    checkRateLimit(key, limit, windowMs);
    checkRateLimit(key, limit, windowMs);
    const r3 = checkRateLimit(key, limit, windowMs);

    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
    expect(r3.resetAt).toBeGreaterThan(Date.now());
  });

  it("returns resetAt in the future", () => {
    const key = `test-reset-${Date.now()}-${Math.random()}`;
    const windowMs = 15 * 60 * 1000;
    const { resetAt } = checkRateLimit(key, 5, windowMs);
    expect(resetAt).toBeGreaterThan(Date.now());
  });
});

describe("pruneRateLimitStore", () => {
  it("does not throw", () => {
    pruneRateLimitStore(60_000);
  });
});
