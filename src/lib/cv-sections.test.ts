import { describe, it, expect } from "vitest";
import { buildCvSectionsFromProfile } from "./cv-sections";
import type { CvSections } from "./cv-sections";

type MinimalProfile = {
  firstName: string;
  lastName: string;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  profilePhotoUrl: string | null;
  currentTitle: string | null;
  yearsOfExperience: number | null;
  professionalSummary: string | null;
  bio: string | null;
  skills: Array<{ skill: { name: string }; yearsOfExperience?: number | string | null }>;
  experiences: Array<{
    id: string;
    companyName: string;
    position: string;
    location: string | null;
    startDate: Date;
    endDate: Date | null;
    isCurrent: boolean;
    description: string | null;
    achievements: string[] | null;
    technologiesUsed: string[] | null;
  }>;
  education: Array<{
    id: string;
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    startDate: Date | null;
    endDate: Date | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuingOrganization: string | null;
    issueDate: Date | null;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string | null;
    technologiesUsed: string[] | null;
  }>;
  languages?: Array<{ language: { name: string }; proficiencyLevel: string }>;
};

function emptyProfile(): MinimalProfile {
  return {
    firstName: "",
    lastName: "",
    phone: null,
    location: null,
    linkedinUrl: null,
    githubUrl: null,
    portfolioUrl: null,
    profilePhotoUrl: null,
    currentTitle: null,
    yearsOfExperience: null,
    professionalSummary: null,
    bio: null,
    skills: [],
    experiences: [],
    education: [],
    certifications: [],
    projects: [],
    languages: [],
  };
}

describe("buildCvSectionsFromProfile", () => {
  it("returns identity and summary from minimal profile", () => {
    const profile = emptyProfile();
    profile.firstName = "Marie";
    profile.lastName = "Dupont";
    profile.currentTitle = "Développeuse";
    profile.yearsOfExperience = 5;
    profile.professionalSummary = "Résumé pro.";
    profile.bio = null;

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.identity.firstName).toBe("Marie");
    expect(sections.identity.lastName).toBe("Dupont");
    expect(sections.identity.currentTitle).toBe("Développeuse");
    expect(sections.identity.yearsOfExperience).toBe(5);
    expect(sections.summary.professionalSummary).toBe("Résumé pro.");
    expect(sections.summary.bio).toBeNull();
  });

  it("maps contact and URLs into identity", () => {
    const profile = emptyProfile();
    profile.phone = "+33612345678";
    profile.location = "Paris";
    profile.linkedinUrl = "https://linkedin.com/in/marie";
    profile.githubUrl = "https://github.com/marie";
    profile.portfolioUrl = "https://marie.dev";

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.identity.phone).toBe("+33612345678");
    expect(sections.identity.location).toBe("Paris");
    expect(sections.identity.linkedinUrl).toBe("https://linkedin.com/in/marie");
    expect(sections.identity.githubUrl).toBe("https://github.com/marie");
    expect(sections.identity.portfolioUrl).toBe("https://marie.dev");
  });

  it("maps experiences with ISO dates and arrays", () => {
    const profile = emptyProfile();
    profile.experiences = [
      {
        id: "exp-1",
        companyName: "Acme",
        position: "Dev",
        location: "Lyon",
        startDate: new Date("2020-06-01"),
        endDate: new Date("2023-12-31"),
        isCurrent: false,
        description: "Backend",
        achievements: ["A1", "A2"],
        technologiesUsed: ["Node", "Postgres"],
      },
      {
        id: "exp-2",
        companyName: "Startup",
        position: "Lead",
        location: null,
        startDate: new Date("2024-01-01"),
        endDate: null,
        isCurrent: true,
        description: null,
        achievements: null,
        technologiesUsed: null,
      },
    ];

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.experiences).toHaveLength(2);
    expect(sections.experiences[0]).toMatchObject({
      id: "exp-1",
      companyName: "Acme",
      position: "Dev",
      location: "Lyon",
      startDate: "2020-06-01",
      endDate: "2023-12-31",
      isCurrent: false,
      description: "Backend",
      achievements: ["A1", "A2"],
      technologiesUsed: ["Node", "Postgres"],
    });
    expect(sections.experiences[1].startDate).toBe("2024-01-01");
    expect(sections.experiences[1].endDate).toBeNull();
    expect(sections.experiences[1].isCurrent).toBe(true);
    expect(sections.experiences[1].achievements).toEqual([]);
    expect(sections.experiences[1].technologiesUsed).toEqual([]);
  });

  it("maps education with ISO dates", () => {
    const profile = emptyProfile();
    profile.education = [
      {
        id: "edu-1",
        institutionName: "Université",
        degree: "Master",
        fieldOfStudy: "Info",
        startDate: new Date("2015-09-01"),
        endDate: new Date("2017-06-30"),
        isCurrent: false,
        description: "Parcours data",
      },
    ];

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.education).toHaveLength(1);
    expect(sections.education[0]).toMatchObject({
      id: "edu-1",
      institutionName: "Université",
      degree: "Master",
      fieldOfStudy: "Info",
      startDate: "2015-09-01",
      endDate: "2017-06-30",
      isCurrent: false,
      description: "Parcours data",
    });
  });

  it("maps skills with skill name and yearsOfExperience", () => {
    const profile = emptyProfile();
    profile.skills = [
      { skill: { name: "JavaScript" }, yearsOfExperience: 5 },
      { skill: { name: "TypeScript" }, yearsOfExperience: "3" },
      { skill: { name: "React" } },
    ];

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.skills).toHaveLength(3);
    expect(sections.skills[0]).toEqual({ skill: { name: "JavaScript" }, yearsOfExperience: 5 });
    expect(sections.skills[1]).toEqual({ skill: { name: "TypeScript" }, yearsOfExperience: 3 });
    expect(sections.skills[2]).toEqual({ skill: { name: "React" }, yearsOfExperience: null });
  });

  it("maps certifications and projects", () => {
    const profile = emptyProfile();
    profile.certifications = [
      { id: "c1", name: "AWS", issuingOrganization: "Amazon", issueDate: new Date("2022-05-01") },
      { id: "c2", name: "OCP", issuingOrganization: null, issueDate: null },
    ];
    profile.projects = [
      { id: "p1", name: "Projet A", description: "Desc", technologiesUsed: ["Vue", "Node"] },
      { id: "p2", name: "Projet B", description: null, technologiesUsed: null },
    ];

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.certifications[0]).toMatchObject({ id: "c1", name: "AWS", issuingOrganization: "Amazon", issueDate: "2022-05-01" });
    expect(sections.certifications[1].issueDate).toBeNull();
    expect(sections.projects[0]).toMatchObject({ id: "p1", name: "Projet A", description: "Desc", technologiesUsed: ["Vue", "Node"] });
    expect(sections.projects[1].technologiesUsed).toEqual([]);
  });

  it("maps languages with French proficiency labels", () => {
    const profile = emptyProfile();
    profile.languages = [
      { language: { name: "Anglais" }, proficiencyLevel: "advanced" },
      { language: { name: "Espagnol" }, proficiencyLevel: "intermediate" },
      { language: { name: "Français" }, proficiencyLevel: "expert" },
      { language: { name: "Italien" }, proficiencyLevel: "beginner" },
    ];

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.languages).toHaveLength(4);
    expect(sections.languages?.map((l) => ({ lang: l.lang, level: l.level }))).toEqual([
      { lang: "Anglais", level: "Avancé" },
      { lang: "Espagnol", level: "Intermédiaire" },
      { lang: "Français", level: "Expert" },
      { lang: "Italien", level: "Débutant" },
    ]);
  });

  it("returns empty arrays and null summary when profile is empty", () => {
    const profile = emptyProfile();
    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.experiences).toEqual([]);
    expect(sections.education).toEqual([]);
    expect(sections.skills).toEqual([]);
    expect(sections.certifications).toEqual([]);
    expect(sections.projects).toEqual([]);
    expect(sections.languages).toEqual([]);
    expect(sections.summary.professionalSummary).toBeNull();
    expect(sections.summary.bio).toBeNull();
  });

  it("handles missing languages (undefined) as empty array", () => {
    const profile = emptyProfile();
    delete (profile as { languages?: unknown }).languages;

    const sections = buildCvSectionsFromProfile(profile as never) as CvSections;

    expect(sections.languages).toEqual([]);
  });
});
