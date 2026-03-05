import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { parseCalendlySlug, getCalendlyAvailableSlots } from "@/lib/calendly";

describe("parseCalendlySlug", () => {
  it("returns slug from standard Calendly URL", () => {
    expect(parseCalendlySlug("https://calendly.com/username/30min")).toBe("30min");
    expect(parseCalendlySlug("https://calendly.com/john-doe/15min")).toBe("15min");
  });

  it("returns slug when path has trailing slash", () => {
    expect(parseCalendlySlug("https://calendly.com/username/30min/")).toBe("30min");
  });

  it("returns null for non-Calendly host", () => {
    expect(parseCalendlySlug("https://cal.com/username/30min")).toBe(null);
    expect(parseCalendlySlug("https://example.com/calendly.com/30min")).toBe(null);
  });

  it("returns null when path has only one segment", () => {
    expect(parseCalendlySlug("https://calendly.com/username")).toBe(null);
  });

  it("returns null for invalid URL", () => {
    expect(parseCalendlySlug("not-a-url")).toBe(null);
    expect(parseCalendlySlug("")).toBe(null);
  });

  it("is case-insensitive for hostname", () => {
    expect(parseCalendlySlug("https://CALENDLY.com/user/30min")).toBe("30min");
  });
});

describe("getCalendlyAvailableSlots", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns empty array when CALENDLY_ACCESS_TOKEN is not set", async () => {
    delete process.env.CALENDLY_ACCESS_TOKEN;
    const result = await getCalendlyAvailableSlots(
      "https://calendly.com/user/30min",
      new Date(),
      7
    );
    expect(result).toEqual([]);
  });

  it("returns empty array when URL is not Calendly", async () => {
    process.env.CALENDLY_ACCESS_TOKEN = "test-token";
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ resource: { uri: "https://api.calendly.com/users/xxx" } }) }))
    );
    const result = await getCalendlyAvailableSlots("https://other.com/page", new Date(), 7);
    expect(result).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns empty array when URL has only one path segment", async () => {
    process.env.CALENDLY_ACCESS_TOKEN = "test-token";
    const result = await getCalendlyAvailableSlots("https://calendly.com/only", new Date(), 7);
    expect(result).toEqual([]);
  });
});
