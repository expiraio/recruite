/**
 * Talent Broker: compute scout level from successful placements count.
 */
export type ScoutLevel = "debutant" | "confirme" | "expert" | "pro";

export function getScoutLevelFromPlacements(placements: number): ScoutLevel {
  if (placements >= 25) return "pro";
  if (placements >= 10) return "expert";
  if (placements >= 3) return "confirme";
  return "debutant";
}

/** Commission rate by scout level (doc: 5% / 7% / 9% / 12%). */
const COMMISSION_RATE_BY_LEVEL: Record<ScoutLevel, number> = {
  debutant: 0.05,
  confirme: 0.07,
  expert: 0.09,
  pro: 0.12,
};

export function getCommissionRateByLevel(level: ScoutLevel): number {
  return COMMISSION_RATE_BY_LEVEL[level] ?? 0.05;
}

/**
 * Compute full scout commission in cents from annual salary.
 * @param salaryAnnualEuros - annual gross salary in euros (e.g. 35_000 for 35k€)
 * @param level - scout level
 * @returns commission amount in cents
 */
export function computeCommissionFullCents(salaryAnnualEuros: number, level: ScoutLevel): number {
  const rate = getCommissionRateByLevel(level);
  const euros = salaryAnnualEuros * rate;
  return Math.round(euros * 100);
}
