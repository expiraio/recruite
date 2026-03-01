import { describe, it, expect } from "vitest";
import { calculateProfileCompleteness } from "./profile-completeness";

describe("calculateProfileCompleteness", () => {
  const emptyProfile = {
    firstName: "",
    lastName: "",
    phone: null,
    location: null,
    currentTitle: null,
    yearsOfExperience: null,
    professionalSummary: null,
    availability: null,
    workMode: null,
    linkedinUrl: null,
    githubUrl: null,
    portfolioUrl: null,
    cvFileUrl: null,
    experiences: [],
    education: [],
    skills: [],
    certifications: [],
    projects: [],
    languages: [],
  };

  it("returns 0 for empty profile", () => {
    expect(calculateProfileCompleteness(emptyProfile as never)).toBe(0);
  });

  it("returns > 0 when name and title are set", () => {
    const profile = {
      ...emptyProfile,
      firstName: "Jean",
      lastName: "Dupont",
      currentTitle: "Développeur",
    };
    expect(calculateProfileCompleteness(profile as never)).toBeGreaterThan(0);
  });

  it("returns 100 when all fields are filled", () => {
    const profile = {
      ...emptyProfile,
      firstName: "Jean",
      lastName: "Dupont",
      phone: "0612345678",
      location: "Paris",
      currentTitle: "Développeur",
      yearsOfExperience: 5,
      professionalSummary: "Résumé",
      availability: "available",
      workMode: "remote",
      linkedinUrl: "https://linkedin.com/in/j",
      githubUrl: "https://github.com/j",
      portfolioUrl: "https://j.dev",
      cvFileUrl: "https://example.com/cv.pdf",
      experiences: [{}],
      education: [{}],
      skills: [{}],
      certifications: [{}],
      projects: [{}],
      languages: [{}],
    };
    expect(calculateProfileCompleteness(profile as never)).toBe(100);
  });

  it("returns value between 0 and 100 for partial profile", () => {
    const profile = {
      ...emptyProfile,
      firstName: "Jean",
      lastName: "Dupont",
      currentTitle: "Dev",
      experiences: [{}],
      skills: [{}, {}],
    };
    const score = calculateProfileCompleteness(profile as never);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
