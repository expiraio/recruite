import { describe, it, expect } from "vitest";
import { computeInclusivityScore } from "@/lib/inclusivity-score";

describe("computeInclusivityScore", () => {
  it("returns score 100 and empty detected for neutral text", () => {
    const r = computeInclusivityScore("Développeur Full Stack", "Mission : concevoir des APIs.");
    expect(r.score).toBe(100);
    expect(r.totalDetected).toBe(0);
    expect(r.detected).toHaveLength(0);
    expect(r.message).toContain("inclusif");
  });

  it("detects gendered terms and suggests alternatives", () => {
    const r = computeInclusivityScore("Directeur technique", "Nous cherchons un directeur.");
    expect(r.totalDetected).toBeGreaterThan(0);
    expect(r.detected.some((d) => d.term.toLowerCase().includes("directeur"))).toBe(true);
    expect(r.detected.some((d) => d.suggestion.includes("responsable"))).toBe(true);
    expect(r.score).toBeLessThan(100);
  });

  it("detects h/f and candidat (h/f)", () => {
    const r = computeInclusivityScore("Ingénieur (h/f)", "Poste ouvert h/f.");
    expect(r.totalDetected).toBeGreaterThan(0);
    expect(r.score).toBeLessThan(100);
  });

  it("detects force de proposition and autonome", () => {
    const r = computeInclusivityScore(
      "Chef de projet",
      "Profil : force de proposition, autonome, leader."
    );
    expect(r.totalDetected).toBeGreaterThanOrEqual(2);
    expect(r.score).toBeLessThan(100);
  });

  it("deduplicates same term with same suggestion", () => {
    const r = computeInclusivityScore(
      "Directeur",
      "Le directeur et le directeur adjoint."
    );
    const directeurEntries = r.detected.filter((d) => d.term.toLowerCase().includes("directeur"));
    expect(directeurEntries.length).toBeLessThanOrEqual(2); // directeur + directrice or same term once
  });

  it("returns message for score >= 80", () => {
    const r = computeInclusivityScore("Dev Backend", "Mission technique.");
    expect(r.score).toBe(100);
    expect(r.message).toMatch(/inclusif/);
  });

  it("returns message for score 60-79", () => {
    const r = computeInclusivityScore("Directeur", "Description courte.");
    expect(r.score).toBeLessThan(100);
    if (r.score >= 60 && r.score < 80) {
      expect(r.message).toMatch(/formulations|neutres/);
    }
  });

  it("penalty caps at 50 so score >= 50", () => {
    const r = computeInclusivityScore(
      "Directeur commercial (h/f)",
      "Force de proposition, autonome, leader, charismatique, candidat (h/f), employés et employées."
    );
    expect(r.score).toBeGreaterThanOrEqual(50);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("handles empty title and description", () => {
    const r = computeInclusivityScore("", "");
    expect(r.score).toBe(100);
    expect(r.totalDetected).toBe(0);
    expect(r.detected).toHaveLength(0);
  });
});
