import type { Metadata } from "next";
import Link from "next/link";
import {
  UserPlus,
  Search,
  Briefcase,
  Building2,
  FileSearch,
  Network,
  Shield,
  Zap,
  MessageSquare,
  FileText,
  HelpCircle,
  Check,
  ChevronRight,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PLANS_PUBLIC } from "@/lib/plans-data";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "CVthèque | Plateforme recrutement candidats et recruteurs, tous secteurs",
  description:
    "Plateforme de recrutement tous secteurs : déposez votre CV, postulez aux offres, échangez avec les recruteurs. Recruteurs : base de profils qualifiés, offres d'emploi, assistant IA et score de match.",
  keywords: [
    "recrutement",
    "plateforme recrutement",
    "offres d'emploi",
    "candidature gratuite",
    "emploi France",
    "CVthèque",
    "candidats",
    "recruteurs",
    "tous secteurs",
    "score de match",
    "assistant IA",
  ],
  openGraph: {
    title: "CVthèque | Candidats et recruteurs, tous secteurs",
    description: "Connectez candidats et recruteurs. Offres d'emploi, recherche IA, score de match. Inscription gratuite.",
    url: SITE_URL,
    type: "website",
    siteName: "CVthèque",
  },
  twitter: {
    card: "summary_large_image",
    title: "CVthèque | Candidats et recruteurs, tous secteurs",
    description: "Connectez candidats et recruteurs. Offres d'emploi, recherche IA, score de match. Inscription gratuite.",
  },
  alternates: { canonical: SITE_URL },
  robots: { index: true, follow: true },
};

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "CVthèque",
    url: SITE_URL,
    description: "Plateforme de recrutement tous secteurs : candidats et recruteurs.",
    potentialAction: [
      { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/offres?title={search_term_string}` }, "query-input": "required name=search_term_string" },
      { "@type": "ViewAction", target: `${SITE_URL}/offres`, name: "Voir les offres d'emploi" },
    ],
  };

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "CVthèque",
    url: SITE_URL,
    description: "Plateforme de recrutement connectant candidats et recruteurs, tous secteurs.",
    sameAs: [],
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "La CVthèque est-elle gratuite pour les candidats ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Oui. L'inscription et l'utilisation de la plateforme sont gratuites pour les candidats : dépôt de CV, consultation des offres, candidatures, score de match et assistant IA.",
        },
      },
      {
        "@type": "Question",
        name: "Qu'est-ce que le plan Starter pour les recruteurs ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Le plan Starter est gratuit : recherche de candidats avec filtres avancés, assistant IA en langage naturel, score de match sur les résultats, 5 révélations de contacts par mois, 3 recherches sauvegardées et favoris illimités.",
        },
      },
      {
        "@type": "Question",
        name: "Comment fonctionne le score de match ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Le score de match compare le profil du candidat à l'offre (compétences, expérience, localisation, etc.). En plan Pro, les recruteurs voient une explication détaillée : points forts, axes d'amélioration et recommandations.",
        },
      },
      {
        "@type": "Question",
        name: "Mes données sont-elles protégées ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Oui. Nous sommes attentifs à la conformité RGPD. Les coordonnées des candidats ne sont révélées qu'après une action explicite du recruteur (révélation de contact), dans le cadre des offres et du consentement.",
        },
      },
      {
        "@type": "Question",
        name: "Puis-je essayer le plan Pro gratuitement ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Oui. Le plan Pro propose 14 jours d'essai gratuit. Vous bénéficiez de 50 révélations de contacts par mois, de l'explication détaillée du score de match et du support prioritaire.",
        },
      },
    ],
  };

  return (
    <div className="min-h-screen-safe min-h-screen bg-[var(--feed-bg)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[var(--gray-200)] bg-[var(--white)]">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,var(--hero-gradient-start)_0%,var(--hero-gradient-mid)_40%,var(--hero-gradient-end)_100%)] opacity-80" />
          <div className="layout-container relative py-16 sm:py-20 lg:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-[var(--foreground)] sm:text-5xl lg:text-6xl">
                La plateforme qui connecte{" "}
                <span className="text-[var(--primary)]">candidats</span> et{" "}
                <span className="text-[var(--primary)]">recruteurs</span>
              </h1>
              <p className="mt-6 text-lg text-[var(--gray-500)] sm:text-xl">
                Tous secteurs : déposez votre CV, postulez aux offres et échangez avec les recruteurs. Ou accédez à une base de profils qualifiés et publiez vos offres.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/register?role=candidate"
                  className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-8 py-4 text-base font-semibold text-white shadow-md transition-all hover:bg-[var(--primary-hover)] hover:shadow-lg sm:w-auto min-tap-target"
                >
                  <UserPlus className="h-5 w-5" />
                  Candidat — Créer un profil
                </Link>
                <Link
                  href="/register?role=recruiter"
                  className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[var(--primary)] bg-transparent px-8 py-4 text-base font-semibold text-[var(--primary)] transition-all hover:bg-[var(--secondary)] sm:w-auto min-tap-target"
                >
                  <Search className="h-5 w-5" />
                  Recruteur — Accéder à la base
                </Link>
              </div>
              <p className="mt-6 text-xs text-[var(--gray-500)]">
                Inscription gratuite · Sans engagement
              </p>
            </div>
          </div>
        </section>

        {/* Stats / Social proof strip */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--white)] py-8" aria-label="Chiffres clés">
          <div className="layout-container max-w-6xl">
            <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6 text-center">
              <div>
                <p className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">Candidats</p>
                <p className="mt-0.5 text-sm text-[var(--gray-500)]">Tous secteurs et domaines</p>
              </div>
              <div className="hidden h-10 w-px bg-[var(--gray-200)] sm:block" aria-hidden />
              <div>
                <p className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">Offres actives</p>
                <p className="mt-0.5 text-sm text-[var(--gray-500)]">CDI, CDD, freelance, remote</p>
              </div>
              <div className="hidden h-10 w-px bg-[var(--gray-200)] sm:block" aria-hidden />
              <div>
                <p className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">Recruteurs</p>
                <p className="mt-0.5 text-sm text-[var(--gray-500)]">Entreprises & cabinets</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--feed-bg)] py-16 sm:py-20">
          <div className="layout-container max-w-6xl">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Pourquoi choisir la CVthèque ?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-[var(--gray-500)]">
              Une plateforme ouverte à tous les secteurs et spécialités pour candidats et recruteurs.
            </p>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm transition-all hover:border-[var(--accent-teal)]/30 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
                  <FileSearch className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Profils qualifiés</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  CV parsés, compétences et séniorité pour cibler les bons profils.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm transition-all hover:border-[var(--primary)]/30 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                  <Briefcase className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Offres & candidatures</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Publiez des offres, recevez des candidatures et gérez votre pipeline.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm transition-all hover:border-[var(--accent-violet)]/30 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                  <Network className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Réseau pro</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Demandes de connexion, acceptation et échanges comme sur LinkedIn.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm transition-all hover:border-[var(--accent-amber)]/30 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]">
                  <Zap className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Recherche avancée</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Filtres par lieu, séniorité, compétences et disponibilité.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--feed-bg)] py-16 sm:py-20" aria-labelledby="how-it-works-heading">
          <div className="layout-container max-w-6xl">
            <h2 id="how-it-works-heading" className="text-center text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Comment ça marche ?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-[var(--gray-500)]">
              En quelques étapes, créez votre profil ou trouvez vos prochains talents.
            </p>
            <div className="mt-12 grid gap-12 lg:grid-cols-2">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                  <UserPlus className="h-5 w-5 text-[var(--primary)]" />
                  Candidats
                </h3>
                <ol className="mt-6 space-y-6">
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white">1</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Inscrivez-vous et déposez votre CV</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Complétez votre profil (compétences, expérience, localisation) pour être visible des recruteurs.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white">2</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Parcourez les offres et postulez</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Consultez les offres, voyez votre score de match et postulez en un clic.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white">3</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Échangez avec les recruteurs</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Acceptez les demandes de connexion et gérez vos candidatures depuis votre tableau de bord.</p>
                    </div>
                  </li>
                </ol>
                <Link href="/register?role=candidate" className="mt-6 inline-flex min-h-[44px] items-center gap-1 py-2 text-sm font-semibold text-[var(--primary)] hover:underline min-tap-target">
                  Créer mon profil candidat <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                  <Building2 className="h-5 w-5 text-[var(--accent-emerald)]" />
                  Recruteurs
                </h3>
                <ol className="mt-6 space-y-6">
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-emerald)] text-sm font-bold text-white">1</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Créez votre compte recruteur</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Inscription gratuite. Accédez à la base de profils tech et à l’assistant IA.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-emerald)] text-sm font-bold text-white">2</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Recherchez et publiez des offres</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Filtres avancés ou recherche en langage naturel. Score de match candidat–offre sur chaque résultat.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-emerald)] text-sm font-bold text-white">3</span>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">Révélez les contacts et recrutez</p>
                      <p className="mt-0.5 text-sm text-[var(--gray-500)]">Consultez les candidatures, révélez les coordonnées (selon votre offre) et contactez les talents.</p>
                    </div>
                  </li>
                </ol>
                <Link href="/register?role=recruiter" className="mt-6 inline-flex min-h-[44px] items-center gap-1 py-2 text-sm font-semibold text-[var(--accent-emerald)] hover:underline min-tap-target">
                  Accéder en recruteur <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Who is it for */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--white)] py-16 sm:py-20">
          <div className="layout-container max-w-6xl">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Deux espaces, une même plateforme
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-[var(--gray-500)]">
              Inscrivez-vous en tant que candidat ou recruteur selon votre besoin.
            </p>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:gap-12">
              <Link
                href="/register?role=candidate"
                className="group flex flex-col rounded-2xl border-2 border-[var(--gray-200)] bg-[var(--feed-bg)] p-8 transition-all hover:border-[var(--primary)] hover:bg-[var(--secondary)]/30 hover:shadow-lg"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)] text-white shadow-md transition-transform group-hover:scale-105">
                  <UserPlus className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-[var(--foreground)]">
                  Candidats développeurs
                </h3>
                <p className="mt-2 text-[var(--gray-500)]">
                  Déposez votre CV, complétez votre profil et soyez visible. Consultez les offres, postulez en un clic et acceptez les demandes de connexion des recruteurs.
                </p>
                <span className="mt-6 inline-flex items-center font-semibold text-[var(--primary)] group-hover:underline">
                  Créer mon profil candidat
                  <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
              <Link
                href="/register?role=recruiter"
                className="group flex flex-col rounded-2xl border-2 border-[var(--gray-200)] bg-[var(--feed-bg)] p-8 transition-all hover:border-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-bg)]/30 hover:shadow-lg"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-emerald)] text-white shadow-md transition-transform group-hover:scale-105">
                  <Building2 className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-[var(--foreground)]">
                  Recruteurs & entreprises
                </h3>
                <p className="mt-2 text-[var(--gray-500)]">
                  Recherchez des profils tech, publiez des offres, consultez les candidatures et développez votre réseau. Favoris, pipelines et statistiques inclus.
                </p>
                <span className="mt-6 inline-flex items-center font-semibold text-[var(--accent-emerald)] group-hover:underline">
                  Accéder en tant que recruteur
                  <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* Testimonial / Social proof quote */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--feed-bg)] py-12 sm:py-16" aria-label="Témoignage">
          <div className="layout-container max-w-3xl text-center">
            <blockquote className="text-lg font-medium text-[var(--foreground)] sm:text-xl">
              « Une plateforme simple pour trouver des profils tech qualifiés. Le score de match et l’assistant IA nous font gagner du temps sur le sourcing. »
            </blockquote>
            <p className="mt-4 text-sm text-[var(--gray-500)]">
              Recruteur tech · Plan Pro
            </p>
          </div>
        </section>

        {/* Pricing — Tarifs */}
        <section id="tarifs" className="border-b border-[var(--gray-200)] bg-[var(--white)] py-16 sm:py-20">
          <div className="layout-container max-w-6xl">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
                Des offres adaptées à chaque besoin
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[var(--gray-500)]">
                Commencez gratuitement. Passez en Pro pour plus de contacts et d&apos;outils IA. Enterprise sur mesure pour les équipes.
              </p>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {PLANS_PUBLIC.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-2xl border-2 bg-[var(--feed-bg)] p-6 transition-all hover:shadow-lg ${
                    plan.highlighted
                      ? "border-[var(--primary)] shadow-md"
                      : "border-[var(--gray-200)]"
                  }`}
                >
                  {plan.badge && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[var(--muted)] px-3 py-0.5 text-xs font-medium uppercase text-[var(--muted-foreground)]">
                      {plan.badge}
                    </span>
                  )}
                  {plan.highlighted && (
                    <span className="absolute right-4 top-4 rounded-full bg-[var(--primary)] px-2.5 py-0.5 text-xs font-medium text-white">
                      Recommandé
                    </span>
                  )}
                  <h3 className="text-lg font-semibold text-[var(--foreground)]">{plan.name}</h3>
                  <p className="mt-1 text-sm text-[var(--gray-500)]">{plan.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-[var(--foreground)]">
                      {plan.priceLabel ?? plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-sm text-[var(--gray-500)]">{plan.period}</span>
                    )}
                  </div>
                  {plan.trial && (
                    <p className="mt-1 text-xs font-medium text-[var(--primary)]">{plan.trial}</p>
                  )}
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-[var(--gray-500)]">
                    {plan.features.slice(0, 5).map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden />
                        {f}
                      </li>
                    ))}
                    {plan.features.length > 5 && (
                      <li className="text-xs text-[var(--gray-500)]">
                        + {plan.features.length - 5} autres avantages
                      </li>
                    )}
                  </ul>
                  <div className="mt-6">
                    {plan.id === "starter" && (
                      <Link
                        href="/register?role=recruiter"
                        className="block w-full rounded-full border-2 border-[var(--primary)] py-3 text-center text-sm font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--secondary)]"
                      >
                        Commencer gratuitement
                      </Link>
                    )}
                    {plan.id === "pro" && (
                      <Link
                        href="/register?role=recruiter"
                        className="block w-full rounded-full bg-[var(--primary)] py-3 text-center text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)]"
                      >
                        Essayer Pro 14 jours
                      </Link>
                    )}
                    {plan.id === "enterprise" && (
                      <Link
                        href="/register?role=recruiter"
                        className="block w-full rounded-full border-2 border-[var(--gray-300)] py-3 text-center text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--gray-100)]"
                      >
                        Nous contacter
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center">
              <Link
                href="/tarifs"
                className="text-sm font-medium text-[var(--primary)] hover:underline"
              >
                Voir le détail des offres et des fonctionnalités IA →
              </Link>
            </p>
          </div>
        </section>

        {/* Ressources / Outils publics */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--white)] py-16 sm:py-20">
          <div className="layout-container max-w-6xl">
            <h2 className="text-center text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Ressources gratuites
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-[var(--gray-500)]">
              Quiz, conseils et questions d&apos;entretien pour vous préparer — sans créer de compte.
            </p>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/quiz/entretien"
                className="group flex flex-col rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] p-6 transition-all hover:border-[var(--primary)] hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] transition-transform group-hover:scale-105">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Quiz entretien</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Êtes-vous prêt(e) pour votre entretien ? 5 questions pour faire le point.
                </p>
                <span className="mt-4 text-sm font-medium text-[var(--primary)] group-hover:underline">Faire le quiz →</span>
              </Link>
              <Link
                href="/quiz/metier-tech"
                className="group flex flex-col rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] p-6 transition-all hover:border-[var(--accent-violet)] hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)] transition-transform group-hover:scale-105">
                  <Briefcase className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Quel métier tech ?</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Quel rôle vous correspond le mieux ? 3 questions pour vous orienter.
                </p>
                <span className="mt-4 text-sm font-medium text-[var(--accent-violet)] group-hover:underline">Découvrir →</span>
              </Link>
              <Link
                href="/conseils/entretien"
                className="group flex flex-col rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] p-6 transition-all hover:border-[var(--primary)] hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] transition-transform group-hover:scale-105">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Questions entretien</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Banque de questions : comportementales, techniques et à poser au recruteur.
                </p>
                <span className="mt-4 text-sm font-medium text-[var(--primary)] group-hover:underline">Voir les questions →</span>
              </Link>
              <Link
                href="/conseils/cv"
                className="group flex flex-col rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] p-6 transition-all hover:border-[var(--accent-teal)] hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)] transition-transform group-hover:scale-105">
                  <FileText className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">Conseils CV</h3>
                <p className="mt-2 text-sm text-[var(--gray-500)]">
                  Rédigez un CV tech qui attire l&apos;attention en 6 points clés.
                </p>
                <span className="mt-4 text-sm font-medium text-[var(--accent-teal)] group-hover:underline">Lire les conseils →</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-b border-[var(--gray-200)] bg-[var(--white)] py-16 sm:py-20" aria-labelledby="faq-heading">
          <div className="layout-container max-w-3xl">
            <h2 id="faq-heading" className="text-center text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Questions fréquentes
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-[var(--gray-500)]">
              Tout ce que vous devez savoir sur la CVthèque.
            </p>
            <ul className="mt-10 space-y-3">
              <li>
                <details className="group rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] transition-colors hover:border-[var(--gray-300)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    La CVthèque est-elle gratuite pour les candidats ?
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--gray-500)] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t border-[var(--gray-200)] px-5 pb-4 pt-2 text-sm text-[var(--gray-500)]">
                    Oui. L’inscription et l’utilisation de la plateforme sont gratuites pour les candidats : dépôt de CV, consultation des offres, candidatures, score de match et assistant IA.
                  </div>
                </details>
              </li>
              <li>
                <details className="group rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] transition-colors hover:border-[var(--gray-300)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    Qu’est-ce que le plan Starter pour les recruteurs ?
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--gray-500)] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t border-[var(--gray-200)] px-5 pb-4 pt-2 text-sm text-[var(--gray-500)]">
                    Le plan Starter est gratuit : recherche de candidats avec filtres avancés, assistant IA en langage naturel, score de match sur les résultats, 5 révélations de contacts par mois, 3 recherches sauvegardées et favoris illimités.
                  </div>
                </details>
              </li>
              <li>
                <details className="group rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] transition-colors hover:border-[var(--gray-300)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    Comment fonctionne le score de match ?
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--gray-500)] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t border-[var(--gray-200)] px-5 pb-4 pt-2 text-sm text-[var(--gray-500)]">
                    Le score de match compare le profil du candidat à l’offre (compétences, expérience, localisation, etc.). En plan Pro, les recruteurs voient une explication détaillée : points forts, axes d’amélioration et recommandations.
                  </div>
                </details>
              </li>
              <li>
                <details className="group rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] transition-colors hover:border-[var(--gray-300)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    Mes données sont-elles protégées ?
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--gray-500)] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t border-[var(--gray-200)] px-5 pb-4 pt-2 text-sm text-[var(--gray-500)]">
                    Oui. Nous sommes attentifs à la conformité RGPD. Les coordonnées des candidats ne sont révélées qu’après une action explicite du recruteur (révélation de contact), dans le cadre des offres et du consentement.
                  </div>
                </details>
              </li>
              <li>
                <details className="group rounded-xl border border-[var(--gray-200)] bg-[var(--feed-bg)] transition-colors hover:border-[var(--gray-300)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
                    Puis-je essayer le plan Pro gratuitement ?
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--gray-500)] transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t border-[var(--gray-200)] px-5 pb-4 pt-2 text-sm text-[var(--gray-500)]">
                    Oui. Le plan Pro propose 14 jours d’essai gratuit. Vous bénéficiez de 50 révélations de contacts par mois, de l’explication détaillée du score de match et du support prioritaire.
                  </div>
                </details>
              </li>
            </ul>
          </div>
        </section>

        {/* CTA + Trust */}
        <section className="relative border-b border-[var(--gray-200)] bg-[var(--feed-bg)] py-16 sm:py-20">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,var(--accent-emerald-bg)/20_100%)] pointer-events-none" />
          <div className="layout-container relative max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-emerald-bg)] px-4 py-2 text-sm font-medium text-[var(--accent-emerald)]">
              <Shield className="h-4 w-4" />
              Données sécurisées et conformes RGPD
            </div>
            <h2 className="mt-8 text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
              Prêt à démarrer ?
            </h2>
            <p className="mt-3 text-[var(--gray-500)]">
              Inscription gratuite. Choisissez votre profil et créez votre compte en quelques minutes.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/register"
                className="w-full rounded-full bg-[var(--primary)] px-8 py-4 text-center text-base font-semibold text-white shadow-md transition-all hover:bg-[var(--primary-hover)] sm:w-auto"
              >
                S&apos;inscrire gratuitement
              </Link>
              <Link
                href="/login"
                className="w-full rounded-full border-2 border-[var(--gray-300)] bg-[var(--white)] px-8 py-4 text-center text-base font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--gray-100)] sm:w-auto"
              >
                J&apos;ai déjà un compte
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
