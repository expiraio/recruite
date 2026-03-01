import { describe, it, expect } from "vitest";
import {
  skillsScore,
  experienceScore,
  locationScore,
  computeMatch,
  type CandidateForMatch,
  type MatchCriteria,
} from "./matching";

describe("skillsScore", () => {
  it("returns 100 when no criteria", () => {
    expect(skillsScore(["Java", "React"])).toBe(100);
  });

  it("returns 100 when all required skills match", () => {
    expect(skillsScore(["Java", "React"], ["Java", "React"])).toBe(100);
  });

  it("returns partial when some required skills match", () => {
    expect(skillsScore(["Java"], ["Java", "React"])).toBe(50);
  });

  it("returns 0 when excluded skill is present", () => {
    expect(skillsScore(["Java", "PHP"], undefined, undefined, ["PHP"])).toBe(0);
  });

  it("returns percentage for optional skills", () => {
    const score = skillsScore(["Java", "React"], undefined, ["Java", "React", "Node"]);
    expect(score).toBeCloseTo((2 / 3) * 100);
  });
});

describe("experienceScore", () => {
  it("returns 100 when no criteria", () => {
    expect(experienceScore(5)).toBe(100);
  });

  it("returns 100 when within range", () => {
    expect(experienceScore(5, 3, 7)).toBe(100);
  });

  it("returns < 100 when below min", () => {
    const s = experienceScore(1, 5, 10);
    expect(s).toBeLessThan(100);
    expect(s).toBeGreaterThanOrEqual(0);
  });

  it("returns 80 or less when above max", () => {
    expect(experienceScore(15, 3, 10)).toBeLessThanOrEqual(80);
  });
});

describe("locationScore", () => {
  it("returns 100 when no criteria location", () => {
    expect(locationScore("Paris")).toBe(100);
  });

  it("returns 100 when candidate location contains criteria", () => {
    expect(locationScore("Paris, France", "Paris")).toBe(100);
  });

  it("returns 0 when candidate has no location", () => {
    expect(locationScore(null, "Paris")).toBe(0);
  });

  it("returns 100 when criteria contained in candidate", () => {
    expect(locationScore("Lyon", "Lyon")).toBe(100);
  });
});

describe("computeMatch", () => {
  const candidate: CandidateForMatch = {
    yearsOfExperience: 5,
    location: "Paris",
    expectedSalaryMin: 40,
    expectedSalaryMax: 60,
    availability: "available",
    workMode: "remote",
    skillNames: ["Java", "React", "TypeScript"],
    languageIds: [],
  };

  it("returns result with overallScore and subScores", () => {
    const result = computeMatch(candidate, {});
    expect(result).toHaveProperty("overallScore");
    expect(result).toHaveProperty("subScores");
    expect(result).toHaveProperty("explanation");
    expect(result).toHaveProperty("strengths");
    expect(result).toHaveProperty("concerns");
    expect(result).toHaveProperty("recommendations");
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
  });

  it("returns higher score when skills match criteria", () => {
    const empty = computeMatch(candidate, {});
    const withMatch = computeMatch(candidate, { skills: ["Java"], skillsOptional: ["React"] });
    expect(withMatch.overallScore).toBeGreaterThanOrEqual(empty.overallScore);
  });
});
