import { describe, it, expect } from "vitest";
import {
  normalizeForMatch,
  findCanonicalInterest,
  INTEREST_SUGGESTIONS,
} from "@/lib/interests";

describe("normalizeForMatch", () => {
  it("lowercases and removes accents", () => {
    expect(normalizeForMatch("Santé")).toBe("sante");
    expect(normalizeForMatch("Éducation")).toBe("education");
    expect(normalizeForMatch("Développement")).toBe("developpement");
  });

  it("trims and collapses spaces", () => {
    expect(normalizeForMatch("  Open   source  ")).toBe("open source");
  });

  it("returns empty string for empty input", () => {
    expect(normalizeForMatch("")).toBe("");
    expect(normalizeForMatch("   ")).toBe("");
  });
});

describe("findCanonicalInterest", () => {
  it("returns exact match (case and accent insensitive)", () => {
    expect(findCanonicalInterest("sante")).toBe("Santé");
    expect(findCanonicalInterest("SANTÉ")).toBe("Santé");
    expect(findCanonicalInterest("Open source")).toBe("Open source");
  });

  it("returns null for empty or whitespace", () => {
    expect(findCanonicalInterest("")).toBe(null);
    expect(findCanonicalInterest("   ")).toBe(null);
  });

  it("returns null when no match", () => {
    expect(findCanonicalInterest("xyz unknown")).toBe(null);
  });

  it("returns canonical form for known suggestions", () => {
    expect(findCanonicalInterest("tech")).toBe("Tech");
    expect(findCanonicalInterest("intelligence artificielle")).toBe(
      "Intelligence artificielle"
    );
    expect(findCanonicalInterest("cybersecurite")).toBe("Cybersécurité");
  });
});

describe("INTEREST_SUGGESTIONS", () => {
  it("contains expected entries with correct spelling", () => {
    expect(INTEREST_SUGGESTIONS).toContain("Santé");
    expect(INTEREST_SUGGESTIONS).toContain("Open source");
    expect(INTEREST_SUGGESTIONS).toContain("Start-up");
    expect(INTEREST_SUGGESTIONS.length).toBeGreaterThan(40);
  });
});
