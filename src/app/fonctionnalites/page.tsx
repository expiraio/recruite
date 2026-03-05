import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import {
  FileSearch,
  Briefcase,
  Network,
  Zap,
  MessageSquare,
  Sparkles,
  BarChart3,
  Building2,
  UserCheck,
  FileText,
  DollarSign,
  EyeOff,
  Code2,
  Compass,
  Users,
  Target,
  Globe,
  ChevronRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Fonctionnalités | CVthèque — Recherche candidats, IA, offres, recrutement tous secteurs",
  description:
    "Découvrez les fonctionnalités de la CVthèque : recherche candidats avec filtres et IA, score de match, assistant recruteur, offres et candidatures, réseau pro, statistiques. Tous secteurs.",
  keywords: [
    "fonctionnalités CVthèque",
    "recherche candidats",
    "assistant IA recrutement",
    "score de match",
    "offres d'emploi",
    "candidatures",
  ],
  openGraph: {
    title: "Fonctionnalités | CVthèque",
    description: "Recherche IA, matching candidat-offre, offres, candidatures, réseau pro.",
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr"}/fonctionnalites`,
    type: "website",
    siteName: "CVthèque",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fonctionnalités | CVthèque — Recherche IA, offres, recrutement",
    description: "Recherche IA, matching candidat-offre, offres, candidatures, réseau pro.",
  },
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr"}/fonctionnalites`,
  },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

const FEATURES_CANDIDAT = [
  {
    icon: FileText,
    title: "Profil et CV",
    description: "Déposez votre CV, complétez votre profil (compétences, expérience, séniorité, lieu) et restez visible pour les recruteurs.",
  },
  {
    icon: Briefcase,
    title: "Offres et candidatures",
    description: "Parcourez les offres d’emploi, postulez en un clic, suivez vos candidatures et enregistrez vos offres favorites.",
  },
  {
    icon: Sparkles,
    title: "Score de match",
    description: "Chaque offre affiche un score de correspondance avec votre profil pour cibler les opportunités les plus pertinentes.",
  },
  {
    icon: MessageSquare,
    title: "Assistant IA candidat",
    description: "Posez des questions sur la plateforme, préparez vos candidatures et générez des messages de motivation avec l’IA.",
  },
  {
    icon: Globe,
    title: "Freelances & missions",
    description: "Indiquez votre ouverture aux missions, votre TJM et votre devise. Filtrez les offres missions et 100 % télétravail, utilisez le simulateur TJM.",
  },
];

const FEATURES_RECRUTEUR = [
  {
    icon: FileSearch,
    title: "Recherche candidats",
    description: "Filtres avancés : compétences, lieu, séniorité, expérience, langues. Recherches sauvegardées et favoris illimités.",
  },
  {
    icon: Sparkles,
    title: "Assistant IA et matching",
    description: "Recherche en langage naturel (ex. « commerciaux 5 ans à Lyon », « profils santé »). Score de match candidat–offre et explication détaillée en plan Pro.",
  },
  {
    icon: Briefcase,
    title: "Offres et candidatures reçues",
    description: "Publiez des offres, consultez les candidatures, révélez les coordonnées des candidats (selon votre quota de contacts).",
  },
  {
    icon: Network,
    title: "Réseau et connexions",
    description: "Envoyez des demandes de connexion aux candidats, acceptez ou refusez les demandes, gérez votre réseau comme sur LinkedIn.",
  },
  {
    icon: BarChart3,
    title: "Statistiques",
    description: "Tableau de bord recruteur : vues, candidatures, pipelines et indicateurs pour suivre votre activité.",
  },
  {
    icon: Building2,
    title: "Annuaire entreprises",
    description: "Consultez les entreprises qui recrutent et leurs offres publiées pour une vue sectorielle.",
  },
];

const FEATURES_COMMUN = [
  {
    icon: UserCheck,
    title: "Deux espaces distincts",
    description: "Un espace candidat et un espace recruteur, avec des parcours et des outils adaptés à chaque profil.",
  },
  {
    icon: Zap,
    title: "Ressources et outils",
    description: "Quiz entretien, quiz métier tech, conseils CV et questions d’entretien en accès libre. Outils candidats : lettre de motivation IA, préparation entretien.",
  },
];

const ROADMAP_FEATURES: Array<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tagline: string;
  description: string;
  monetization?: string;
  status: "available" | "in_progress" | "coming_soon";
  link?: string;
}> = [
  {
    icon: DollarSign,
    title: "Salary Truth",
    tagline: "Transparence salariale par la communauté",
    description:
      "Chaque offre affiche une fourchette salariale ou un badge « Salaire non communiqué » bien visible. Carte de chaleur salariale interactive construite à partir des contributions anonymes des membres (ex. Data Engineer Paris : Junior 42–52 k€, Senior 65–85 k€). Sur chaque offre : indicateur « X % sous le marché » pour ce profil et cette ville.",
    monetization: "Benchmark salarial détaillé pour les entreprises (accès payant).",
    status: "available",
  },
  {
    icon: EyeOff,
    title: "Blind First",
    tagline: "Candidature 100 % anonyme jusqu'au premier entretien",
    description:
      "En un clic, le candidat postule en mode anonyme. Le recruteur ne voit qu'une fiche compétences (années d'expérience, stack, missions similaires, prétention salariale) sans nom, photo ni école. L'identité n'est révélée qu'après que le recruteur a exprimé son intérêt. Score d'équité public par entreprise.",
    status: "available",
  },
  {
    icon: Code2,
    title: "Pre-Hire Project",
    tagline: "Remplacer le CV par une mini-mission payée",
    description:
      "Pour les postes éligibles, mini-mission de 2–4 h rémunérée (50–150 €). Les candidats réalisent la mission sur la plateforme (environnement de code ou canvas). Rémunération versée même en cas de non-retenue. Comparaison des rendus avec annotations IA. Frais plateforme 15 %.",
    monetization: "La plateforme prélève 15 % de la rémunération de chaque mission.",
    status: "in_progress",
  },
  {
    icon: Compass,
    title: "Career GPS",
    tagline: "Le GPS de carrière qui prédit ton prochain move",
    description:
      "Carte de navigation : postes « accessibles maintenant », « dans 12–18 mois » (compétences manquantes, formations), « dans 3–4 ans ». Mode reconversion : plan de transition (ex. Dev → Product Manager) basé sur des parcours réels.",
    status: "in_progress",
  },
  {
    icon: Users,
    title: "Team Preview",
    tagline: "Rencontre l'équipe avant de postuler",
    description:
      "Page équipe par offre : futur manager, collègues, style de travail. Ancienneté moyenne, dernier départ, mode bureau/remote. Notes anonymes des anciens collaborateurs sur leur manager (Glassdoor au niveau manager).",
    status: "available",
  },
];

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="card-exsit p-6 transition-all hover:border-[var(--primary)]/25 hover:shadow-[var(--exsit-card-shadow-hover)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-semibold text-[var(--foreground)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--gray-500)]">{description}</p>
    </div>
  );
}

function RoadmapCard({
  icon: Icon,
  title,
  tagline,
  description,
  monetization,
  status,
  link,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tagline: string;
  description: string;
  monetization?: string;
  status: "available" | "in_progress" | "coming_soon";
  link?: string;
}) {
  const statusConfig = {
    available: { label: "Disponible", className: "bg-[var(--status-success-bg)] text-[var(--status-success)]" },
    in_progress: { label: "En cours", className: "bg-[var(--primary)]/10 text-[var(--primary)]" },
    coming_soon: { label: "À venir", className: "bg-[var(--muted)] text-[var(--muted-foreground)]" },
  };
  const { label, className } = statusConfig[status];
  const card = (
    <div
      className={`card-exsit p-6 ${
        status === "available"
          ? "border-[var(--status-success)]/30"
          : "border-dashed"
      } ${link ? "transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)]" : ""}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--secondary)]/80 text-[var(--primary)]">
        <Icon className="h-6 w-6" />
      </div>
      <p className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${className}`}>
        {label}
      </p>
      <h3 className="mt-2 font-semibold text-[var(--foreground)]">{title}</h3>
      <p className="mt-0.5 text-sm font-medium text-[var(--muted-foreground)]">{tagline}</p>
      <p className="mt-3 text-sm text-[var(--gray-500)]">{description}</p>
      {monetization && (
        <p className="mt-2 text-xs text-[var(--gray-500)] italic">Monétisation : {monetization}</p>
      )}
      {link && status === "available" && (
        <Link href={link} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline">
          Découvrir
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
  return card;
}

export default function FonctionnalitesPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Fonctionnalités", item: `${SITE_URL}/fonctionnalites` },
            ],
          }),
        }}
      />
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-6xl">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Fonctionnalités</li>
            </ol>
          </nav>
          <p className="section-label-exsit text-center">Plateforme</p>
          <h1 className="section-title-exsit mt-2 text-center">
            Fonctionnalités
          </h1>
          <p className="section-subtitle-exsit mx-auto mt-3 text-center max-w-2xl">
            Une plateforme complète pour les candidats tech et les recruteurs : profil, recherche, IA, offres, candidatures et réseau pro.
          </p>

          <section className="mt-12 sm:mt-14">
            <h2 className="section-title-exsit text-xl">Pour les candidats</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Développeurs et profils techniques : visibilité, offres et outils pour candidater.
            </p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES_CANDIDAT.map((f) => (
                <FeatureCard key={f.title} icon={f.icon} title={f.title} description={f.description} />
              ))}
            </div>
          </section>

          <section className="mt-14">
            <h2 className="section-title-exsit text-xl">Pour les recruteurs</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Recherche, matching IA, offres, candidatures et statistiques.
            </p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES_RECRUTEUR.map((f) => (
                <FeatureCard key={f.title} icon={f.icon} title={f.title} description={f.description} />
              ))}
            </div>
          </section>

          <section className="mt-14">
            <h2 className="section-title-exsit text-xl">Commun</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Espaces distincts et ressources partagées.
            </p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {FEATURES_COMMUN.map((f) => (
                <FeatureCard key={f.title} icon={f.icon} title={f.title} description={f.description} />
              ))}
            </div>
          </section>

          <section className="mt-14" id="roadmap">
            <h2 className="section-title-exsit text-xl">Roadmap — innovations</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Certaines de ces fonctionnalités sont déjà disponibles, d&apos;autres en cours de déploiement ou à venir.
            </p>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ROADMAP_FEATURES.map((f) => (
                <RoadmapCard
                  key={f.title}
                  icon={f.icon}
                  title={f.title}
                  tagline={f.tagline}
                  description={f.description}
                  monetization={f.monetization}
                  status={f.status}
                  link={f.link}
                />
              ))}
            </div>
          </section>

          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Link
              href="/register?role=candidate"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              Créer un profil candidat
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register?role=recruiter"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[var(--primary)] px-6 py-3 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--secondary)]"
            >
              Accéder en recruteur
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/tarifs"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[var(--border)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--gray-100)]"
            >
              Voir les tarifs
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
