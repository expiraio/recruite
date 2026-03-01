/**
 * Matching: candidate vs search criteria (skills, experience, location, salary, availability, workMode).
 * Produces overall score, sub-scores, explanation, strengths, concerns, recommendations.
 */

export type MatchCriteria = {
  skills?: string[];
  skillsOptional?: string[];
  skillsExcluded?: string[];
  experienceMin?: number;
  experienceMax?: number;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  availability?: string[];
  workMode?: string[];
  languageIds?: string[];
};

export type CandidateForMatch = {
  yearsOfExperience: number | null;
  location: string | null;
  expectedSalaryMin: number | null;
  expectedSalaryMax: number | null;
  availability: string | null;
  workMode: string | null;
  skillNames?: string[];
  languageIds?: string[];
};

export type SubScores = {
  skills: number;
  experience: number;
  location: number;
  salary: number;
  availability: number;
  workMode: number;
  cultureFit: number;
};

export type MatchResult = {
  overallScore: number;
  subScores: SubScores;
  explanation: string;
  strengths: string[];
  concerns: string[];
  recommendations: string[];
  /** When matching with an offer, the API may attach Match Réel breakdown. */
  matchReel?: unknown;
};

const WEIGHTS = {
  skills: 0.30,
  experience: 0.20,
  location: 0.15,
  salary: 0.10,
  availability: 0.10,
  workMode: 0.10,
  cultureFit: 0.05,
} as const;

/** Skills: required must all match (100 or 0); optional = % matched. Excluded = penalty. */
export function skillsScore(
  candidateSkills: string[],
  required?: string[],
  optional?: string[],
  excluded?: string[]
): number {
  const cand = new Set(candidateSkills.map((s) => s.toLowerCase().trim()));
  if (excluded?.length) {
    const hasExcluded = excluded.some((s) => cand.has(s.toLowerCase().trim()));
    if (hasExcluded) return 0;
  }
  if (required?.length) {
    const requiredSet = new Set(required.map((s) => s.toLowerCase().trim()));
    const matchCount = [...requiredSet].filter((s) => cand.has(s)).length;
    if (matchCount < requiredSet.size) return (matchCount / requiredSet.size) * 100;
  }
  if (optional?.length) {
    const optSet = new Set(optional.map((s) => s.toLowerCase().trim()));
    const matchCount = [...optSet].filter((s) => cand.has(s)).length;
    return (matchCount / optSet.size) * 100;
  }
  return 100;
}

/** Experience: in range = 100; above max = 80; below min = proportional down to 0. */
export function experienceScore(
  candidateYears: number | null,
  minYears?: number,
  maxYears?: number
): number {
  if (candidateYears == null) return minYears == null && maxYears == null ? 100 : 50;
  if (minYears == null && maxYears == null) return 100;
  if (minYears != null && maxYears != null) {
    if (candidateYears >= minYears && candidateYears <= maxYears) return 100;
    if (candidateYears > maxYears) return Math.max(0, 80 - (candidateYears - maxYears) * 5);
    return Math.max(0, (candidateYears / minYears) * 100);
  }
  if (minYears != null) {
    if (candidateYears >= minYears) return 100;
    return Math.max(0, (candidateYears / minYears) * 100);
  }
  if (maxYears != null) {
    if (candidateYears <= maxYears) return 100;
    return Math.max(0, 80 - (candidateYears - maxYears) * 5);
  }
  return 100;
}

/** Location: criteria contains in candidate or candidate contains criteria (case-insensitive). */
export function locationScore(candidateLocation: string | null, criteriaLocation?: string): number {
  if (!criteriaLocation?.trim()) return 100;
  const loc = (candidateLocation ?? "").toLowerCase().trim();
  const crit = criteriaLocation.toLowerCase().trim();
  if (!loc) return 0;
  if (loc.includes(crit) || crit.includes(loc)) return 100;
  const locWords = loc.split(/\s*[,;]\s*|\s+/);
  const critWords = crit.split(/\s*[,;]\s*|\s+/);
  const match = critWords.some((w) => locWords.some((l) => l.includes(w) || w.includes(l)));
  return match ? 70 : 0;
}

/** Salary: overlap of expected range with criteria range. */
export function salaryScore(
  candMin: number | null,
  candMax: number | null,
  critMin?: number,
  critMax?: number
): number {
  if (critMin == null && critMax == null) return 100;
  if (candMin == null && candMax == null) return 50;
  const cMin = candMin ?? 0;
  const cMax = candMax ?? Infinity;
  const rMin = critMin ?? 0;
  const rMax = critMax ?? Infinity;
  const overlapMin = Math.max(cMin, rMin);
  const overlapMax = Math.min(cMax, rMax);
  if (overlapMax < overlapMin) return 0;
  const overlap = overlapMax - overlapMin;
  const rangeSize = Math.max(rMax - rMin, 1);
  return Math.min(100, Math.round((overlap / rangeSize) * 100));
}

/** Availability: candidate in criteria list = 100. */
export function availabilityScore(candidateAvailability: string | null, criteriaList?: string[]): number {
  if (!criteriaList?.length) return 100;
  const a = (candidateAvailability ?? "").toLowerCase().trim();
  if (!a) return 0;
  const inList = criteriaList.some((c) => c.toLowerCase().trim() === a);
  return inList ? 100 : 0;
}

/** Work mode: candidate in criteria list = 100; "flexible" matches anything. */
export function workModeScore(candidateWorkMode: string | null, criteriaList?: string[]): number {
  if (!criteriaList?.length) return 100;
  const w = (candidateWorkMode ?? "").toLowerCase().trim();
  if (!w) return 0;
  if (w === "flexible") return 100;
  const inList = criteriaList.some((c) => c.toLowerCase().trim() === w);
  return inList ? 100 : 0;
}

/** Culture fit: simple combo of availability + workMode alignment (both met = 100). */
export function cultureFitScore(
  candidate: Pick<CandidateForMatch, "availability" | "workMode">,
  criteria: Pick<MatchCriteria, "availability" | "workMode">
): number {
  const av = availabilityScore(candidate.availability, criteria.availability);
  const wm = workModeScore(candidate.workMode, criteria.workMode);
  return Math.round((av + wm) / 2);
}

/** Weighted overall score 0–100. */
export function overallScore(subScores: SubScores): number {
  let total = 0;
  let weightSum = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    const v = subScores[k as keyof SubScores];
    if (typeof v === "number") {
      total += (v / 100) * w;
      weightSum += w;
    }
  }
  return weightSum === 0 ? 100 : Math.round((total / weightSum) * 100);
}

/** Human-readable explanation of the score. */
export function buildExplanation(subScores: SubScores): string {
  const parts: string[] = [];
  if (subScores.skills < 100) parts.push(`Compétences: ${subScores.skills}%`);
  else if (subScores.skills > 0) parts.push("Compétences: conformes");
  if (subScores.experience < 100) parts.push(`Expérience: ${subScores.experience}%`);
  if (subScores.location < 100 && subScores.location > 0) parts.push(`Localisation: partielle`);
  else if (subScores.location === 0) parts.push("Localisation: non correspondante");
  if (subScores.salary < 100 && subScores.salary > 0) parts.push(`Salaire: ${subScores.salary}%`);
  if (subScores.availability < 100) parts.push("Disponibilité: hors critères");
  if (subScores.workMode < 100) parts.push("Mode de travail: hors critères");
  return parts.length ? parts.join(". ") : "Profil aligné avec les critères.";
}

export function identifyStrengths(subScores: SubScores, candidate: CandidateForMatch): string[] {
  const s: string[] = [];
  if (subScores.skills >= 80) s.push("Compétences en adéquation avec le poste");
  if (subScores.experience >= 80) s.push("Niveau d’expérience adapté");
  if (subScores.location === 100) s.push("Localisation correspondante");
  if (subScores.salary >= 80) s.push("Attentes salariales dans la fourchette");
  if (subScores.availability === 100) s.push("Disponibilité conforme");
  if (subScores.workMode === 100) s.push("Mode de travail conforme");
  if (candidate.yearsOfExperience != null && candidate.yearsOfExperience >= 5)
    s.push("Expérience solide (5 ans ou plus)");
  if (candidate.skillNames && candidate.skillNames.length >= 5)
    s.push("Profil multi-compétences");
  return s;
}

export function identifyConcerns(subScores: SubScores, candidate: CandidateForMatch): string[] {
  const c: string[] = [];
  if (subScores.skills > 0 && subScores.skills < 60) c.push("Compétences partiellement couvertes");
  if (subScores.experience < 60) c.push("Expérience en dessous des attentes");
  if (subScores.location === 0) c.push("Localisation ne correspond pas");
  if (subScores.salary > 0 && subScores.salary < 50) c.push("Fourchette salariale éloignée");
  if (subScores.availability === 0) c.push("Disponibilité non alignée");
  if (subScores.workMode === 0) c.push("Mode de travail non aligné");
  if (candidate.yearsOfExperience != null && candidate.yearsOfExperience === 0)
    c.push("Très peu d’expérience");
  return c;
}

export function generateRecommendations(
  subScores: SubScores,
  candidate: CandidateForMatch,
  criteria: MatchCriteria
): string[] {
  const r: string[] = [];
  if (subScores.skills < 100 && criteria.skills?.length)
    r.push("Vérifier les compétences manquantes en entretien");
  if (subScores.experience < 80 && criteria.experienceMin != null)
    r.push("Prévoir une évaluation de l’expérience sur des cas concrets");
  if (subScores.location < 100 && criteria.location)
    r.push("Clarifier la mobilité ou le télétravail");
  if (subScores.salary < 100 && (criteria.salaryMin != null || criteria.salaryMax != null))
    r.push("Aborder les attentes salariales en début d’échange");
  if (subScores.availability !== 100 && criteria.availability?.length)
    r.push("Confirmer la date de prise de poste souhaitée");
  if (subScores.workMode !== 100 && criteria.workMode?.length)
    r.push("Préciser les conditions de travail (présentiel / télétravail)");
  if (r.length === 0) r.push("Profil bien aligné ; envisager une mise en relation.");
  return r;
}

/**
 * Compute full match result for a candidate against criteria.
 * No cache here; caller can cache by (candidateId, JSON.stringify(criteria)).
 */
export function computeMatch(candidate: CandidateForMatch, criteria: MatchCriteria): MatchResult {
  const skillNames = candidate.skillNames ?? [];
  const subScores: SubScores = {
    skills: skillsScore(skillNames, criteria.skills, criteria.skillsOptional, criteria.skillsExcluded),
    experience: experienceScore(
      candidate.yearsOfExperience,
      criteria.experienceMin,
      criteria.experienceMax
    ),
    location: locationScore(candidate.location, criteria.location),
    salary: salaryScore(
      candidate.expectedSalaryMin,
      candidate.expectedSalaryMax,
      criteria.salaryMin,
      criteria.salaryMax
    ),
    availability: availabilityScore(candidate.availability, criteria.availability),
    workMode: workModeScore(candidate.workMode, criteria.workMode),
    cultureFit: cultureFitScore(candidate, criteria),
  };

  const overall = overallScore(subScores);
  return {
    overallScore: overall,
    subScores,
    explanation: buildExplanation(subScores),
    strengths: identifyStrengths(subScores, candidate),
    concerns: identifyConcerns(subScores, candidate),
    recommendations: generateRecommendations(subScores, candidate, criteria),
  };
}
