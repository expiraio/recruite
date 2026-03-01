/**
 * Données des offres (partagées page d'accueil, /tarifs, dashboard/plans).
 * Les libellés et fonctionnalités sont synchronisés avec le dashboard recruteur.
 */

export type PlanPublic = {
  id: string;
  name: string;
  price: string;
  priceLabel?: string | null;
  period: string;
  description: string;
  badge?: string;
  trial?: string;
  /** Optional value line under price (e.g. "~1 € / révélation") */
  valueNote?: string;
  features: string[];
  highlighted: boolean;
  /** Numeric price for schema/calculations (EUR per month). undefined = custom/devis */
  priceAmount?: number;
};

export const PLANS_PUBLIC: PlanPublic[] = [
  {
    id: "starter",
    name: "Starter",
    price: "0",
    priceLabel: "Gratuit",
    period: "",
    description: "Découvrez la plateforme sans engagement",
    badge: "Freemium",
    priceAmount: 0,
    features: [
      "Recherche candidats (filtres avancés)",
      "5 révélations de contacts / mois",
      "3 recherches sauvegardées",
      "Favoris illimités",
      "Assistant IA : recherche en langage naturel",
      "Score de match candidat–offre sur les résultats",
    ],
    highlighted: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "49",
    priceLabel: null,
    period: "€/mois",
    description: "Pour les recruteurs actifs",
    badge: "Populaire",
    trial: "14 jours gratuits",
    valueNote: "Soit ~1 € par révélation (50 contacts/mois)",
    priceAmount: 49,
    features: [
      "Tout Starter inclus",
      "50 révélations de contacts / mois",
      "Recherches sauvegardées illimitées",
      "Explication détaillée du score de match (points forts, axes d'amélioration)",
      "Assistant IA : réponses détaillées et priorité",
      "Support prioritaire par email",
      "Alertes recherche (bientôt disponible)",
    ],
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Sur devis",
    priceLabel: null,
    period: "",
    description: "Équipes et volumes importants",
    badge: "Sur mesure",
    features: [
      "Tout Pro inclus",
      "Contacts illimités ou quotas sur mesure",
      "API & intégrations (ATS, RH)",
      "Gestion multi-utilisateurs et rôles",
      "Account manager dédié",
      "SLA et support sur mesure",
    ],
    highlighted: false,
  },
];

export const FEATURE_MATRIX_PUBLIC: Array<{
  feature: string;
  starter: string;
  pro: string;
  enterprise: string;
  section?: string;
}> = [
  { feature: "Révélations de contacts / mois", starter: "5", pro: "50", enterprise: "Illimité" },
  { feature: "Recherches sauvegardées", starter: "3", pro: "Illimité", enterprise: "Illimité" },
  { feature: "Favoris candidats", starter: "Illimité", pro: "Illimité", enterprise: "Illimité" },
  { feature: "Recherche par filtres avancés", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "", starter: "", pro: "", enterprise: "", section: "Fonctionnalités IA" },
  { feature: "Assistant IA (recherche en langage naturel)", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "Score de match candidat–offre", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "Explication détaillée du match (points forts, recommandations)", starter: "—", pro: "Oui", enterprise: "Oui" },
  { feature: "Priorité réponses Assistant IA", starter: "—", pro: "Oui", enterprise: "Oui" },
  { feature: "", starter: "", pro: "", enterprise: "", section: "Support & intégrations" },
  { feature: "Alertes recherche", starter: "—", pro: "Bientôt", enterprise: "Oui" },
  { feature: "Support", starter: "Communauté", pro: "Prioritaire", enterprise: "Dédié" },
  { feature: "API / Intégrations", starter: "—", pro: "—", enterprise: "Oui" },
  { feature: "Gestion équipe & rôles", starter: "—", pro: "—", enterprise: "Oui" },
];
