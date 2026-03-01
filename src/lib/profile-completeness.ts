import type { CandidateProfile } from "@prisma/client";

type ProfileWithRelations = CandidateProfile & {
  skills?: unknown[];
  experiences?: unknown[];
  education?: unknown[];
  certifications?: unknown[];
  projects?: unknown[];
  languages?: unknown[];
};

const WEIGHTS = {
  firstName: 5,
  lastName: 5,
  phone: 5,
  location: 5,
  currentTitle: 8,
  yearsOfExperience: 3,
  professionalSummary: 12,
  availability: 2,
  workMode: 2,
  linkedinUrl: 3,
  githubUrl: 3,
  portfolioUrl: 3,
  cvFileUrl: 15,
  experiences: 12,
  education: 8,
  skills: 10,
  certifications: 2,
  projects: 2,
  languages: 5,
};

const TOTAL_WEIGHT = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);

export function calculateProfileCompleteness(profile: ProfileWithRelations): number {
  let score = 0;
  if (profile.firstName?.trim()) score += WEIGHTS.firstName;
  if (profile.lastName?.trim()) score += WEIGHTS.lastName;
  if (profile.phone?.trim()) score += WEIGHTS.phone;
  if (profile.location?.trim()) score += WEIGHTS.location;
  if (profile.currentTitle?.trim()) score += WEIGHTS.currentTitle;
  if (profile.yearsOfExperience != null) score += WEIGHTS.yearsOfExperience;
  if (profile.professionalSummary?.trim()) score += WEIGHTS.professionalSummary;
  if (profile.availability) score += WEIGHTS.availability;
  if (profile.workMode) score += WEIGHTS.workMode;
  if (profile.linkedinUrl?.trim()) score += WEIGHTS.linkedinUrl;
  if (profile.githubUrl?.trim()) score += WEIGHTS.githubUrl;
  if (profile.portfolioUrl?.trim()) score += WEIGHTS.portfolioUrl;
  if (profile.cvFileUrl?.trim()) score += WEIGHTS.cvFileUrl;
  const expCount = profile.experiences?.length ?? 0;
  score += expCount > 0 ? WEIGHTS.experiences : 0;
  const eduCount = profile.education?.length ?? 0;
  score += eduCount > 0 ? WEIGHTS.education : 0;
  const skillCount = profile.skills?.length ?? 0;
  score += skillCount > 0 ? WEIGHTS.skills : 0;
  const certCount = profile.certifications?.length ?? 0;
  score += certCount > 0 ? WEIGHTS.certifications : 0;
  const projCount = profile.projects?.length ?? 0;
  score += projCount > 0 ? WEIGHTS.projects : 0;
  const langCount = profile.languages?.length ?? 0;
  score += langCount > 0 ? WEIGHTS.languages : 0;
  return Math.round((score / TOTAL_WEIGHT) * 100);
}
