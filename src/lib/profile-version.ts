import type { CandidateProfile } from "@prisma/client";

const SNAPSHOT_KEYS = [
  "firstName",
  "lastName",
  "phone",
  "location",
  "linkedinUrl",
  "githubUrl",
  "portfolioUrl",
  "currentTitle",
  "yearsOfExperience",
  "availability",
  "workMode",
  "expectedSalaryMin",
  "expectedSalaryMax",
  "bio",
  "professionalSummary",
  "status",
] as const;

export type ProfileSnapshot = Partial<Pick<CandidateProfile, (typeof SNAPSHOT_KEYS)[number]>>;

export function buildProfileSnapshot(profile: CandidateProfile): ProfileSnapshot {
  const snapshot: ProfileSnapshot = {};
  for (const key of SNAPSHOT_KEYS) {
    if (key in profile && profile[key as keyof CandidateProfile] !== undefined) {
      (snapshot as Record<string, unknown>)[key] = profile[key as keyof CandidateProfile];
    }
  }
  return snapshot;
}

export function applySnapshotToData(snapshot: ProfileSnapshot): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const key of SNAPSHOT_KEYS) {
    if (snapshot[key as keyof ProfileSnapshot] !== undefined) {
      data[key] = snapshot[key as keyof ProfileSnapshot];
    }
  }
  return data;
}
