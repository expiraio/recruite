import type { Metadata } from "next";
import Link from "next/link";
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
  robots: { index: true, follow: true },
};

export default function OffresPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Offres d'emploi | CVthèque",
    description: "Liste des offres d'emploi publiées sur la plateforme CVthèque : CDI, CDD, stage, télétravail.",
    url: `${SITE_URL}/offres`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [],
    },
  };

  return (
    <>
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
          <header className="mb-8">
            <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Briefcase className="h-6 w-6" />
              </span>
              Offres d&apos;emploi
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-[var(--gray-600)]">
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
              <Link href="/aide" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline">
                Aide
              </Link>
              <Link href="/fonctionnalites" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline">
                Fonctionnalités
              </Link>
              <Link href="/conseils/cv" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline">
                Conseils CV
              </Link>
              <Link href="/conseils/entretien" className="text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline">
                Préparer un entretien
              </Link>
            </nav>
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              Astuce : utilisez les filtres (lieu, type de contrat, salaire) pour affiner les résultats.
            </p>
          </header>
          <PublicOffersList />
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
