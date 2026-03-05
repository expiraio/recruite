/**
 * Intent detection for NL query over recruitment stats (no LLM).
 * Used by GET /api/recruiters/recruitment-stats/nl-query.
 */
export type NlQueryIntent =
  | "timeToHire"
  | "funnel"
  | "stale"
  | "costs"
  | "nps"
  | "sources"
  | "offers"
  | "dei"
  | "forecast"
  | null;

const INTENT_PATTERNS: Array<{ intent: NonNullable<NlQueryIntent>; pattern: RegExp }> = [
  { intent: "timeToHire", pattern: /délai|delai|time-to-hire|time to hire|embauche|durée|duree|combien de jours/ },
  { intent: "funnel", pattern: /entonnoir|funnel|pipeline|conversion|étapes|etapes/ },
  { intent: "stale", pattern: /attente|en attente|stale|bloqués|bloques|sans action/ },
  { intent: "costs", pattern: /coût|cout|coûts|dépense|depense|budget|cost|recrutement/ },
  { intent: "nps", pattern: /nps|satisfaction|expérience candidat|experience/ },
  { intent: "sources", pattern: /source|provenance|canal|origine/ },
  { intent: "offers", pattern: /poste|offre|ouvert|fermé|ferme|brouillon/ },
  { intent: "dei", pattern: /diversité|diversite|dei|genre|parité|parite/ },
  { intent: "forecast", pattern: /goulot|bottleneck|prévision|prevision|clôture|cloture|estim/ },
];

/**
 * Returns the intent key for the given query string, or null if none matches (fallback summary).
 */
export function getNlQueryIntent(q: string): NlQueryIntent {
  const normalized = q.trim().toLowerCase();
  if (!normalized) return null;
  for (const { intent, pattern } of INTENT_PATTERNS) {
    if (pattern.test(normalized)) return intent;
  }
  return null;
}
