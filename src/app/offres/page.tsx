import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicOffersList } from "./PublicOffersList";
import { Briefcase } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Offres d'emploi | CVthèque — CDI, CDD, stage, tous secteurs",
  description:
    "Consultez les offres d'emploi publiées sur la CVthèque : CDI, CDD, stage, télétravail, hybride. Postulez en un clic après création de compte candidat gratuit.",
  keywords: [
    "offres d'emploi",
    "emploi",
    "recrutement",
    "CDI",
    "CDD",
    "stage",
    "télétravail",
    "candidature",
    "CVthèque",
  ],
  openGraph: {
    title: "Offres d'emploi | CVthèque — Emploi tous secteurs",
    description: "Parcourez les offres d'emploi et postulez en un clic. Compte candidat gratuit.",
    url: `${SITE_URL}/offres`,
    type: "website",
    siteName: "CVthèque",
  },
  twitter: {
    card: "summary_large_image",
    title: "Offres d'emploi | CVthèque — CDI, CDD, stage",
    description: "Parcourez les offres d'emploi et postulez en un clic. Compte candidat gratuit.",
  },
  alternates: { canonical: `${SITE_URL}/offres` },
  other: { "geo.region": "FR" },
  robots: { index: true, follow: true },
};

export default function OffresPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Offres d'emploi | CVthèque",
    description: "Liste des offres d'emploi publiées sur la plateforme CVthèque : CDI, CDD, stage, télétravail.",
    url: `${SITE_URL}/offres`,
    inLanguage: "fr-FR",
    isPartOf: { "@type": "WebSite", name: "CVthèque", url: SITE_URL },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Offres d'emploi", item: `${SITE_URL}/offres` },
            ],
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="min-h-screen bg-[var(--feed-bg)]">
        <div className="layout-container max-w-6xl py-8 sm:py-12">
          <nav aria-label="Fil d'Ariane" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Offres d&apos;emploi</li>
            </ol>
          </nav>
          <header className="mb-8">
            <p className="section-label-exsit">Emploi</p>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Briefcase className="h-6 w-6" />
              </span>
              Offres d&apos;emploi
            </h1>
            <p className="section-subtitle-exsit mt-4 max-w-2xl">
              Parcourez les offres publiées par les recruteurs. Pour <strong>postuler</strong> ou enregistrer une offre en favori,{" "}
              <Link href="/register?role=candidate" className="font-medium text-[var(--primary)] hover:underline">
                créez un compte candidat gratuit
              </Link>
              , ou{" "}
              <Link href="/login" className="font-medium text-[var(--primary)] hover:underline">
                connectez-vous
              </Link>
              .
            </p>
            <nav className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Liens utiles">
              <Link href="/aide" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                Aide
              </Link>
              <Link href="/fonctionnalites" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                Fonctionnalités
              </Link>
              <Link href="/conseils/cv" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                Conseils CV
              </Link>
              <Link href="/conseils/entretien" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                Préparer un entretien
              </Link>
            </nav>
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              Astuce : utilisez les filtres (lieu, type de contrat, salaire) pour affiner les résultats.
            </p>
          </header>
          <Suspense
            fallback={
              <div className="space-y-3" role="status" aria-live="polite" aria-busy="true" aria-label="Chargement des offres">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 animate-pulse">
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)]" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-5 w-3/4 rounded bg-[var(--muted)]" />
                        <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
                        <div className="h-3 w-1/3 rounded bg-[var(--muted)]" />
                      </div>
                    </div>
                  </div>
                ))}
                <p className="text-sm text-[var(--muted-foreground)]">Chargement des offres…</p>
                <span className="sr-only">Veuillez patienter.</span>
              </div>
            }
          >
            <PublicOffersList />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
