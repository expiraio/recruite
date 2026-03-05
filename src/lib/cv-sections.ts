/**
 * Build CV sections JSON from candidate profile for storage in CvDocument.
 * Matches the shape expected by the CV preview/editor (dashboard/cv and cv documents).
 */
import type { CandidateProfile, Experience, Education, Certification, Project, CandidateSkill, CandidateLanguage, ProficiencyLevel } from "@prisma/client";

type ProfileWithRelations = CandidateProfile & {
  skills: (CandidateSkill & { skill: { name: string } })[];
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
  projects: Project[];
  languages: (CandidateLanguage & { language: { name: string } })[];
};

export type CvSections = {
  identity: {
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
  };
  summary: {
    professionalSummary: string | null;
    bio: string | null;
  };
  experiences: Array<{
    id: string;
    companyName: string;
    position: string;
    location: string | null;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    achievements: string[];
    technologiesUsed: string[];
  }>;
  education: Array<{
    id: string;
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  skills: Array<{ skill: { name: string }; yearsOfExperience?: number | string | null }>;
  certifications: Array<{
    id: string;
    name: string;
    issuingOrganization: string | null;
    issueDate: string | null;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string | null;
    technologiesUsed: string[];
  }>;
  languages: Array<{ lang: string; level: string }>;
};

function toIsoDate(d: Date | null): string | null {
  if (!d) return null;
  return d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
}

function proficiencyLabel(level: ProficiencyLevel | null): string {
  if (!level) return "";
  const labels: Record<ProficiencyLevel, string> = {
    beginner: "Débutant",
    intermediate: "Intermédiaire",
    advanced: "Avancé",
    expert: "Expert",
  };
  return labels[level] || level;
}

export function buildCvSectionsFromProfile(profile: ProfileWithRelations): CvSections {
  return {
    identity: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      phone: profile.phone,
      location: profile.location,
      linkedinUrl: profile.linkedinUrl,
      githubUrl: profile.githubUrl,
      portfolioUrl: profile.portfolioUrl,
      profilePhotoUrl: profile.profilePhotoUrl,
      currentTitle: profile.currentTitle,
      yearsOfExperience: profile.yearsOfExperience,
    },
    summary: {
      professionalSummary: profile.professionalSummary,
      bio: profile.bio,
    },
    experiences: profile.experiences.map((e) => ({
      id: e.id,
      companyName: e.companyName,
      position: e.position,
      location: e.location,
      startDate: toIsoDate(e.startDate) ?? "",
      endDate: e.endDate ? toIsoDate(e.endDate) : null,
      isCurrent: e.isCurrent,
      description: e.description,
      achievements: e.achievements ?? [],
      technologiesUsed: e.technologiesUsed ?? [],
    })),
    education: profile.education.map((e) => ({
      id: e.id,
      institutionName: e.institutionName,
      degree: e.degree,
      fieldOfStudy: e.fieldOfStudy,
      startDate: e.startDate ? toIsoDate(e.startDate) : null,
      endDate: e.endDate ? toIsoDate(e.endDate) : null,
      isCurrent: e.isCurrent,
      description: e.description,
    })),
    skills: profile.skills.map((s) => ({
      skill: { name: s.skill.name },
      yearsOfExperience: s.yearsOfExperience != null ? Number(s.yearsOfExperience) : null,
    })),
    certifications: profile.certifications.map((c) => ({
      id: c.id,
      name: c.name,
      issuingOrganization: c.issuingOrganization,
      issueDate: c.issueDate ? toIsoDate(c.issueDate) : null,
    })),
    projects: profile.projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      technologiesUsed: p.technologiesUsed ?? [],
    })),
    languages: (profile.languages ?? []).map((cl) => ({
      lang: cl.language.name,
      level: proficiencyLabel(cl.proficiencyLevel),
    })),
  };
}
