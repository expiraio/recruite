/**
 * Match Réel — Score de Réussite Prévisionnelle
 * 3 dimensions : Compétences, Contexte de travail, Trajectoire.
 */

export type WorkContext = {
  workStyle?: "solo" | "team" | "balanced" | null;
  workEnvironment?: "startup" | "structured" | "balanced" | null;
  autonomyNeed?: "high" | "low" | "balanced" | null;
  workPace?: "deep" | "fast" | "balanced" | null;
};

/** Score 0–100 : alignement contexte candidat ↔ poste. balanced compte comme match avec tout. */
export function workContextScore(
  candidate: WorkContext | null | undefined,
  offer: WorkContext | null | undefined
): number {
  if (!candidate || !offer) return 100; // pas de données = pas de pénalité
  const c = candidate as Record<string, string | null | undefined>;
  const o = offer as Record<string, string | null | undefined>;
  const keys: (keyof WorkContext)[] = ["workStyle", "workEnvironment", "autonomyNeed", "workPace"];
  let match = 0;
  let count = 0;
  for (const k of keys) {
    const cv = c[k];
    const ov = o[k];
    if (cv == null || ov == null || cv === "" || ov === "") continue;
    count++;
    if (cv === "balanced" || ov === "balanced" || cv === ov) match += 1;
    else match += 0; // opposition directe (solo vs team, startup vs structured, etc.)
  }
  if (count === 0) return 100;
  return Math.round((match / count) * 100);
}

export type ExperienceForTrajectory = {
  startDate: Date | string;
  endDate?: Date | string | null;
  isCurrent?: boolean;
};

/** Durée en mois entre deux dates. */
function monthsBetween(start: Date, end: Date): number {
  const m = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  return Math.max(0, m);
}

export type TrajectorySummary = {
  averageTenureMonths: number;
  totalJobs: number;
  /** Mois dans le poste actuel (si isCurrent). */
  currentRoleMonths: number | null;
};

export function trajectoryFromExperiences(
  experiences: ExperienceForTrajectory[]
): TrajectorySummary {
  if (!experiences?.length) {
    return { averageTenureMonths: 0, totalJobs: 0, currentRoleMonths: null };
  }
  const now = new Date();
  let totalMonths = 0;
  let currentRoleMonths: number | null = null;
  for (const exp of experiences) {
    const start = typeof exp.startDate === "string" ? new Date(exp.startDate) : exp.startDate;
    const end = exp.isCurrent
      ? now
      : exp.endDate
        ? typeof exp.endDate === "string"
          ? new Date(exp.endDate)
          : exp.endDate
        : now;
    const months = monthsBetween(start, end);
    totalMonths += months;
    if (exp.isCurrent) currentRoleMonths = months;
  }
  const totalJobs = experiences.length;
  const averageTenureMonths = totalJobs ? Math.round(totalMonths / totalJobs) : 0;
  return { averageTenureMonths, totalJobs, currentRoleMonths };
}

/**
 * Score 0–100 : stabilité / adéquation trajectoire.
 * - Pas d'expériences → 100 (pas de signal négatif).
 * - Moyenne ≥ 24 mois → 100.
 * - Moyenne 12–24 → 80–100.
 * - Moyenne 6–12 → 60–80.
 * - Moyenne < 6 → 40–60.
 * Si offerWantsLongTerm, on pénalise un peu plus les très courts.
 */
export function trajectoryScore(
  trajectory: TrajectorySummary,
  _offerWantsLongTerm?: boolean
): number {
  if (trajectory.totalJobs === 0) return 100;
  const avg = trajectory.averageTenureMonths;
  if (avg >= 24) return 100;
  if (avg >= 18) return 95;
  if (avg >= 12) return 85;
  if (avg >= 6) return 70;
  if (avg >= 3) return 55;
  return 45;
}

export type MatchReelInput = {
  /** Score compétences 0–100 (existant). */
  skillsScore: number;
  /** Contexte candidat. */
  candidateWorkContext: WorkContext | null | undefined;
  /** Contexte offre. */
  offerWorkContext: WorkContext | null | undefined;
  /** Expériences pour trajectoire. */
  experiences: ExperienceForTrajectory[];
  /** Optionnel : poste orienté long terme. */
  offerLongTerm?: boolean;
};

export type MatchReelResult = {
  overall: number;
  skillsScore: number;
  workContextScore: number;
  trajectoryScore: number;
  trajectorySummary: TrajectorySummary;
  alerts: string[];
  strengths: string[];
  concerns: string[];
};

const WEIGHT_SKILLS = 0.5;
const WEIGHT_WORK_CONTEXT = 0.3;
const WEIGHT_TRAJECTORY = 0.2;

/**
 * Calcule le Score de Réussite Prévisionnelle (Match Réel).
 */
export function computeMatchReel(input: MatchReelInput): MatchReelResult {
  const { skillsScore, candidateWorkContext, offerWorkContext, experiences, offerLongTerm } = input;
  const trajectorySummary = trajectoryFromExperiences(experiences);
  const workContextScoreVal = workContextScore(candidateWorkContext, offerWorkContext);
  const trajectoryScoreVal = trajectoryScore(trajectorySummary, offerLongTerm);

  const overall = Math.round(
    skillsScore * WEIGHT_SKILLS +
      workContextScoreVal * WEIGHT_WORK_CONTEXT +
      trajectoryScoreVal * WEIGHT_TRAJECTORY
  );
  const overallClamped = Math.min(100, Math.max(0, overall));

  const strengths: string[] = [];
  const concerns: string[] = [];
  const alerts: string[] = [];

  if (skillsScore >= 80) strengths.push("Compétences en adéquation avec le poste");
  if (workContextScoreVal >= 80 && (candidateWorkContext && offerWorkContext))
    strengths.push("Contexte de travail aligné avec l’équipe");
  if (trajectoryScoreVal >= 85)
    strengths.push("Trajectoire stable (durée moyenne dans les postes)");

  if (skillsScore > 0 && skillsScore < 60)
    concerns.push("Compétences partiellement couvertes");
  if (workContextScoreVal < 70 && workContextScoreVal > 0 && candidateWorkContext && offerWorkContext)
    concerns.push("Contexte de travail différent du poste (autonomie, rythme, équipe)");
  if (trajectoryScoreVal < 70 && trajectorySummary.totalJobs > 0) {
    concerns.push(
      `Mobilité élevée (durée moyenne ${trajectorySummary.averageTenureMonths} mois par poste)`
    );
    if (offerLongTerm)
      alerts.push(
        "Ce candidat change de poste assez souvent ; votre poste est orienté long terme. À prendre en compte."
      );
  }

  if (
    workContextScoreVal < 80 &&
    workContextScoreVal > 0 &&
    candidateWorkContext?.autonomyNeed === "high" &&
    offerWorkContext?.autonomyNeed === "low"
  )
    alerts.push(
      "Profil suggérant un besoin d’autonomie élevé — votre équipe est très encadrée. Voulez-vous quand même le contacter ?"
    );

  return {
    overall: overallClamped,
    skillsScore,
    workContextScore: workContextScoreVal,
    trajectoryScore: trajectoryScoreVal,
    trajectorySummary,
    alerts,
    strengths,
    concerns,
  };
}
