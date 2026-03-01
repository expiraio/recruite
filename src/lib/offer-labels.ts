/** Shared labels for job offer filters and display (employment type, seniority, work mode). */

export const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

export const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

export const WORK_MODE_LABELS: Record<string, string> = {
  remote: "Télétravail",
  hybrid: "Hybride",
  onsite: "Sur site",
  flexible: "Flexible",
};
