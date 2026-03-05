/**
 * Score d'inclusivité pour les offres d'emploi (détection de termes genrés ou exclusifs).
 * Liste de termes souvent perçus comme genrés en français avec des alternatives neutres ou épicènes.
 * Spec: 03 §2 Job description builder & SEO.
 */

export type InclusivitySuggestion = {
  term: string;
  suggestion: string;
};

export type InclusivityResult = {
  score: number;
  totalDetected: number;
  detected: Array<{ term: string; suggestion: string }>;
  message: string;
};

// Termes souvent perçus comme masculins ou exclusifs en recrutement → alternatives neutres ou épicènes
const GENDERED_TERMS: Array<{ pattern: RegExp; suggestion: string }> = [
  { pattern: /\bdirecteur\b/gi, suggestion: "responsable, direction" },
  { pattern: /\bdirectrice\b/gi, suggestion: "responsable, direction" },
  { pattern: /\bcommercial\b/gi, suggestion: "business development, ventes" },
  { pattern: /\bcommerciale\b/gi, suggestion: "business development, ventes" },
  { pattern: /\bhomme\s+ou\s+femme\b/gi, suggestion: "personne, candidat·e" },
  { pattern: /\bcandidat\s+\(h\/f\)\b/gi, suggestion: "candidat·e, personne" },
  { pattern: /\bh\/f\b/g, suggestion: "tout genre, candidat·e" },
  { pattern: /\bforce\s+de\s+proposition\b/gi, suggestion: "capacité à proposer des idées" },
  { pattern: /\besprit\s+compétitif\b/gi, suggestion: "goût du défi, esprit d'équipe" },
  { pattern: /\bagressif\b/gi, suggestion: "proactif, déterminé" },
  { pattern: /\bagressive\b/gi, suggestion: "proactive, déterminée" },
  { pattern: /\bautonome\b/gi, suggestion: "capacité à s'organiser" },
  { pattern: /\bcharismatique\b/gi, suggestion: "bonne communication" },
  { pattern: /\bdominant\b/gi, suggestion: "leadership, pilotage" },
  { pattern: /\bassertif\b/gi, suggestion: "capacité à s'exprimer clairement" },
  { pattern: /\bleader\b/gi, suggestion: "pilotage, animation d'équipe" },
  { pattern: /\bguerrier\b/gi, suggestion: "persévérant, engagé" },
  { pattern: /\b(?:un\s+)?(?:homme|femme)\s+(?:d'équipe|de\s+terrain)\b/gi, suggestion: "personne d'équipe, profil terrain" },
  { pattern: /\b(?:les\s+)?candidats\s+et\s+candidates\b/gi, suggestion: "les candidat·e·s, l'équipe" },
  { pattern: /\b(?:les\s+)?employés\s+et\s+employées\b/gi, suggestion: "le personnel, les collaborateurs" },
];

const MAX_PENALTY = 50;
const PENALTY_PER_TERM = 12;

/**
 * Analyse un texte (titre + description) et retourne un score d'inclusivité (0-100)
 * et la liste des termes détectés avec suggestions.
 */
export function computeInclusivityScore(title: string, description: string): InclusivityResult {
  const text = `${title ?? ""}\n${description ?? ""}`.toLowerCase();
  const detected: Array<{ term: string; suggestion: string }> = [];
  const seenTerms = new Set<string>();

  for (const { pattern, suggestion } of GENDERED_TERMS) {
    const matches = text.match(pattern);
    if (matches) {
      for (const m of matches) {
        const key = `${m.toLowerCase()}|${suggestion}`;
        if (!seenTerms.has(key)) {
          seenTerms.add(key);
          detected.push({ term: m, suggestion });
        }
      }
    }
  }

  const totalDetected = detected.length;
  const penalty = Math.min(MAX_PENALTY, totalDetected * PENALTY_PER_TERM);
  const score = Math.max(0, 100 - penalty);

  let message: string;
  if (score >= 80) {
    message = "Langage globalement inclusif.";
  } else if (score >= 60) {
    message = "Quelques formulations peuvent être rendues plus neutres.";
  } else {
    message = "Plusieurs termes genrés ou exclusifs détectés. En les adaptant, vous élargissez le vivier de candidatures.";
  }

  return { score, totalDetected, detected, message };
}
