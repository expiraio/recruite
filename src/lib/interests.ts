/**
 * Centres d'intérêt : suggestions avec orthographe correcte et helpers de matching.
 * Used by ProfileCrudSections for autocomplete and spelling correction.
 */

export const INTEREST_SUGGESTIONS = [
  "Tech",
  "Santé",
  "Finance",
  "Éducation",
  "Environnement",
  "Énergie",
  "Commerce",
  "Médiation",
  "Média",
  "Open source",
  "Intelligence artificielle",
  "Data science",
  "Cybersécurité",
  "Cloud",
  "Mobile",
  "Web",
  "Design",
  "Marketing digital",
  "Vente",
  "RH",
  "Juridique",
  "Consulting",
  "R&D",
  "Logistique",
  "Immobilier",
  "Assurance",
  "Banque",
  "Start-up",
  "Scale-up",
  "PME",
  "Grande entreprise",
  "Secteur public",
  "Culture",
  "Sport",
  "Solidarité",
  "Innovation",
  "Développement durable",
  "Économie sociale",
  "Agroalimentaire",
  "Industrie",
  "BTP",
  "Tourisme",
  "Mode",
  "Luxe",
  "Automobile",
  "Aéronautique",
  "Télétravail",
  "Freelance",
  "Portage salarial",
  "Entrepreneuriat",
  "Digital nomad",
  "Management",
  "Leadership",
  "Product management",
  "UX / UI",
  "DevOps",
  "Front-end",
  "Back-end",
  "Full stack",
  "Blockchain",
  "IoT",
  "Machine learning",
];

/**
 * Normalize string for accent-insensitive, case-insensitive matching.
 */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Return the canonical (correctly spelled) interest from the list, or null.
 */
export function findCanonicalInterest(typed: string): string | null {
  const n = normalizeForMatch(typed);
  if (!n) return null;
  const exact = INTEREST_SUGGESTIONS.find((s) => normalizeForMatch(s) === n);
  if (exact) return exact;
  const starts = INTEREST_SUGGESTIONS.find(
    (s) => normalizeForMatch(s).startsWith(n) || n.startsWith(normalizeForMatch(s))
  );
  return starts ?? null;
}
