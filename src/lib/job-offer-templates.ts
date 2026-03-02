/**
 * Predefined job offer templates to speed up offer creation (03 — job builder minimal).
 * Recruiters can "Partir d'un modèle" when creating a new offer.
 */

export type JobOfferTemplate = {
  id: string;
  name: string;
  title: string;
  description: string;
  location?: string;
  employmentType?: string;
  seniority?: string;
  workMode?: string;
  skillsKeywords?: string;
};

export const JOB_OFFER_TEMPLATES: JobOfferTemplate[] = [
  {
    id: "fullstack",
    name: "Développeur Full Stack",
    title: "Développeur Full Stack",
    description: `## Contexte
Nous recherchons un·e développeur·euse Full Stack pour rejoindre notre équipe produit.

## Missions
- Développer et maintenir les fonctionnalités de notre plateforme
- Participer aux revues de code et à l'amélioration continue
- Collaborer avec le produit et le design

## Profil recherché
- Expérience en développement web (front et back)
- Maîtrise d'au moins un framework front (React, Vue, Angular) et d'un langage serveur (Node.js, Python, etc.)
- Sens du travail en équipe et de la communication

## Ce que nous offrons
- Environnement technique moderne
- Télétravail possible
- Équipe à taille humaine`,
    employmentType: "full_time",
    seniority: "mid_senior",
    workMode: "hybrid",
    skillsKeywords: "React, TypeScript, Node.js",
  },
  {
    id: "product-manager",
    name: "Product Manager",
    title: "Product Manager",
    description: `## Contexte
Nous cherchons un·e Product Manager pour piloter la roadmap de notre produit.

## Missions
- Définir la vision produit et la roadmap
- Animer la découverte utilisateur et le suivi des métriques
- Coordonner les équipes technique, design et métier

## Profil recherché
- Expérience en product management (B2B ou B2C)
- Capacité à prioriser et à arbitrer
- Excellente communication écrite et orale

## Ce que nous offrons
- Impact direct sur le produit
- Autonomie et responsabilités`,
    employmentType: "full_time",
    seniority: "mid_senior",
    workMode: "hybrid",
    skillsKeywords: "Product management, Roadmap, Discovery",
  },
  {
    id: "designer-ux",
    name: "Designer UX / UI",
    title: "Designer UX / UI",
    description: `## Contexte
Nous recrutons un·e Designer UX/UI pour renforcer notre équipe design.

## Missions
- Concevoir des interfaces utilisateur claires et accessibles
- Réaliser des parcours utilisateur et des maquettes
- Participer aux tests utilisateurs et à l'itération

## Profil recherché
- Expérience en design d'interfaces (web et/ou mobile)
- Maîtrise de Figma (ou équivalent)
- Sens de l'utilisateur et de l'accessibilité

## Ce que nous offrons
- Projets variés et impactants
- Collaboration étroite avec le produit et l'engineering`,
    employmentType: "full_time",
    seniority: "associate",
    workMode: "hybrid",
    skillsKeywords: "Figma, UX, UI, Design system",
  },
  {
    id: "data-engineer",
    name: "Data Engineer",
    title: "Data Engineer",
    description: `## Contexte
Nous recherchons un·e Data Engineer pour structurer et fiabiliser notre stack données.

## Missions
- Concevoir et maintenir les pipelines de données
- Garantir la qualité et la disponibilité des données
- Travailler avec les équipes data science et produit

## Profil recherché
- Expérience en ingénierie données (ETL, data modeling)
- Connaissance de l'écosystème (SQL, Python, Spark, etc.)
- Rigueur et sens du service

## Ce que nous offrons
- Stack moderne et évolutive
- Visibilité sur l'ensemble de la chaîne données`,
    employmentType: "full_time",
    seniority: "mid_senior",
    workMode: "remote",
    skillsKeywords: "Python, SQL, ETL, Data pipeline",
  },
  {
    id: "stage-dev",
    name: "Stage Développement",
    title: "Stage Développement (6 mois)",
    description: `## Contexte
Nous proposons un stage de 6 mois en développement pour une personne en formation (école d'ingénieur, master informatique).

## Missions
- Participer au développement de notre produit
- Apprendre les bonnes pratiques (tests, revues de code, déploiement)
- Travailler sur des fonctionnalités réelles en équipe

## Profil recherché
- Formation en informatique (Bac+4/5 en cours)
- Connaissances en programmation (web ou backend)
- Curiosité et motivation

## Ce que nous offrons
- Encadrement par des développeurs seniors
- Environnement bienveillant pour apprendre
- Gratification conforme à la réglementation`,
    employmentType: "internship",
    seniority: "internship",
    workMode: "hybrid",
    skillsKeywords: "Développement web, Python ou JavaScript",
  },
];
