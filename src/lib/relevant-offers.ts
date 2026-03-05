import { prisma } from "@/lib/prisma";

function words(str: string | null | undefined): string[] {
  if (!str || typeof str !== "string") return [];
  return str
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Compute raw match score between an offer and a candidate profile. Use normalizeMatchScore for 0–100. */
export function scoreOffer(
  offer: {
    title: string;
    description: string;
    location: string | null;
    seniority: string | null;
    workMode: string | null;
    skillsKeywords: string | null;
  },
  profile: {
    currentTitle: string | null;
    location: string | null;
    seniority: string | null;
    workMode: string | null;
    skillNames: string[];
  }
): number {
  let score = 0;
  const titleWords = words(offer.title);
  const descLower = (offer.description ?? "").toLowerCase();
  const offerLocation = (offer.location ?? "").toLowerCase().trim();
  const candidateLocation = (profile.location ?? "").toLowerCase().trim();

  const currentTitleWords = words(profile.currentTitle);
  const sharedTitle = titleWords.filter((w) => currentTitleWords.includes(w)).length;
  score += Math.min(5, sharedTitle) * 3;

  const titleInDesc = titleWords.filter((w) => w.length > 2 && descLower.includes(w)).length;
  score += Math.min(3, titleInDesc);

  if (candidateLocation && offerLocation) {
    if (offerLocation.includes(candidateLocation) || candidateLocation.includes(offerLocation)) score += 4;
    else if (words(offer.location ?? "").some((w) => words(profile.location).includes(w))) score += 2;
  }

  if (profile.seniority && offer.seniority && profile.seniority === offer.seniority) score += 3;

  // Mode de travail : offre flexible = tout le monde, sinon correspondance exacte
  if (offer.workMode && profile.workMode) {
    if (offer.workMode === "flexible") score += 2;
    else if (offer.workMode === profile.workMode) score += 4;
  }

  for (const skill of profile.skillNames) {
    if (skill.length > 2 && descLower.includes(skill.toLowerCase())) score += 2;
  }

  // Compétences clés de l'offre : bonus si le candidat a ces compétences
  if (offer.skillsKeywords) {
    const keywords = offer.skillsKeywords
      .split(/[,;]/)
      .map((k) => k.trim().toLowerCase())
      .filter((k) => k.length > 1);
    for (const kw of keywords) {
      if (profile.skillNames.some((s) => s.toLowerCase().includes(kw) || kw.includes(s.toLowerCase())))
        score += 3;
      if (descLower.includes(kw)) score += 1;
    }
  }

  return score;
}

/** Normalize raw score to 0–100 for display. */
export function normalizeMatchScore(rawScore: number): number {
  return Math.min(100, Math.max(0, Math.round((rawScore / 50) * 100)));
}

export type CandidateProfileForMatch = {
  currentTitle: string | null;
  location: string | null;
  seniority: string | null;
  workMode: string | null;
  skillNames: string[];
};

/** Load candidate profile shape needed for scoreOffer (for job detail page). */
export async function getCandidateProfileForMatch(userId: string): Promise<CandidateProfileForMatch | null> {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: {
      currentTitle: true,
      location: true,
      seniority: true,
      workMode: true,
      skills: { select: { skill: { select: { name: true } } } },
    },
  });
  if (!profile) return null;
  const skillNames = profile.skills?.map((s) => s.skill.name).filter(Boolean) ?? [];
  return {
    currentTitle: profile.currentTitle ?? null,
    location: profile.location ?? null,
    seniority: profile.seniority ?? null,
    workMode: profile.workMode ?? null,
    skillNames,
  };
}

/** Profile + work context + experiences for Match Réel (candidate view on job offer). */
export type CandidateProfileForMatchReel = CandidateProfileForMatch & {
  workStyle?: string | null;
  workEnvironment?: string | null;
  autonomyNeed?: string | null;
  workPace?: string | null;
  experiences: { startDate: Date; endDate: Date | null; isCurrent: boolean }[];
};

export async function getCandidateProfileForMatchReel(userId: string): Promise<CandidateProfileForMatchReel | null> {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: {
      currentTitle: true,
      location: true,
      seniority: true,
      workMode: true,
      workStyle: true,
      workEnvironment: true,
      autonomyNeed: true,
      workPace: true,
      skills: { select: { skill: { select: { name: true } } } },
      experiences: { select: { startDate: true, endDate: true, isCurrent: true } },
    },
  });
  if (!profile) return null;
  const skillNames = profile.skills?.map((s) => s.skill.name).filter(Boolean) ?? [];
  return {
    currentTitle: profile.currentTitle ?? null,
    location: profile.location ?? null,
    seniority: profile.seniority ?? null,
    workMode: profile.workMode ?? null,
    skillNames,
    workStyle: profile.workStyle ?? null,
    workEnvironment: profile.workEnvironment ?? null,
    autonomyNeed: profile.autonomyNeed ?? null,
    workPace: profile.workPace ?? null,
    experiences: profile.experiences ?? [],
  };
}

export type RelevantOfferItem = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  workMode: string | null;
  skillsKeywords: string | null;
  publishedAt: Date | null;
  company: { id: string; companyName: string; companyWebsite: string | null; logoUrl: string | null } | null;
  recruiter: { firstName: string; lastName: string };
  matchScore?: number;
};

/**
 * Returns job offers most relevant to the candidate's profile (title, location, seniority, skills).
 * Pass optional preFetchedProfile to avoid a second profile fetch when the caller already has it (e.g. dashboard).
 */
export async function getRelevantOffersForCandidate(
  userId: string,
  limit: number,
  preFetchedProfile?: {
    currentTitle: string | null;
    location: string | null;
    seniority: string | null;
    workMode: string | null;
    skillNames: string[];
  }
): Promise<RelevantOfferItem[]> {
  const profile = preFetchedProfile ?? await prisma.candidateProfile.findUnique({
    where: { userId },
    select: {
      currentTitle: true,
      location: true,
      seniority: true,
      workMode: true,
      skills: { select: { skill: { select: { name: true } } } },
    },
  }).then((p) => {
    if (!p) return null;
    const skillNames = p.skills?.map((s) => s.skill.name).filter(Boolean) ?? [];
    return {
      currentTitle: p.currentTitle ?? null,
      location: p.location ?? null,
      seniority: p.seniority ?? null,
      workMode: p.workMode ?? null,
      skillNames,
    };
  });

  const skillNames = profile?.skillNames ?? [];
  const profileForScore = {
    currentTitle: profile?.currentTitle ?? null,
    location: profile?.location ?? null,
    seniority: profile?.seniority ?? null,
    workMode: profile?.workMode ?? null,
    skillNames,
  };

  const offers = await prisma.jobOffer.findMany({
    where: { status: "published" },
    orderBy: { publishedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      employmentType: true,
      seniority: true,
      workMode: true,
      skillsKeywords: true,
      publishedAt: true,
      company: { select: { id: true, companyName: true, companyWebsite: true, logoUrl: true } },
      recruiter: { select: { firstName: true, lastName: true } },
    },
  });

  const scored = offers.map((offer) => ({
    offer,
    score: scoreOffer(
      {
        title: offer.title,
        description: offer.description,
        location: offer.location,
        seniority: offer.seniority,
        workMode: offer.workMode,
        skillsKeywords: offer.skillsKeywords,
      },
      profileForScore
    ),
  }));

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      new Date(b.offer.publishedAt ?? 0).getTime() - new Date(a.offer.publishedAt ?? 0).getTime()
  );
  return scored.slice(0, limit).map(({ offer, score }) => ({
    ...offer,
    matchScore: normalizeMatchScore(score),
  }));
}
