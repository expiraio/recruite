import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { SalaryCalculator } from "@/components/public/SalaryCalculator";
import { Calculator, ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Calculateur salaire brut net | CVthèque — Conversion gratuit",
  description:
    "Convertissez votre salaire brut en net (et inversement). Statut cadre ou non-cadre, temps partiel, primes, prélèvement à la source. Estimation France, gratuit.",
  keywords: [
    "calculateur salaire",
    "brut net",
    "salaire brut en net",
    "conversion brut net",
    "salaire cadre",
    "salaire non-cadre",
    "estimation salaire France",
  ],
  openGraph: {
    title: "Calculateur salaire brut net | CVthèque",
    description: "Conversion salaire brut / net gratuit. Cadre, non-cadre, temps partiel, primes, prélèvement à la source.",
    url: `${SITE_URL}/outils/calculateur-salaire`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/outils/calculateur-salaire` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Calculateur salaire brut net | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function OutilsCalculateurSalairePage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-5xl">
          <header className="text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--secondary)] text-[var(--primary)]">
              <Calculator className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Calculateur salaire brut / net
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-[var(--gray-500)]">
              Convertissez votre salaire brut en net (et inversement). Choisissez votre statut, le temps de travail, le nombre de mois de prime et, optionnellement, le taux de prélèvement à la source pour une estimation personnalisée en France.
            </p>
          </header>

          <div className="mt-10">
            <SalaryCalculator variant="public" />
          </div>

          <section className="mt-12 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-[var(--foreground)]">
              Pourquoi convertir brut en net ?
            </h2>
            <ul className="mt-3 list-inside list-disc space-y-2 text-[var(--gray-600)]">
              <li>Préparer un entretien et défendre vos prétentions en connaissant l’équivalent net.</li>
              <li>Comparer des offres exprimées en brut avec ce que vous recevrez réellement.</li>
              <li>Vérifier une fiche de paie ou simuler un temps partiel (mi-temps, 80 %).</li>
            </ul>
            <p className="mt-4 text-sm text-[var(--gray-500)]">
              Ce simulateur donne une estimation indicative. Pour une estimation officielle, utilisez le simulateur Urssaf ou le simulateur de l’impôt sur le revenu (DGFiP).
            </p>
          </section>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/salaires"
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
            >
              <ArrowRight className="h-4 w-4 rotate-180" />
              Carte salariale
            </Link>
            <Link
              href="/conseils/salaire"
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
            >
              <ArrowRight className="h-4 w-4 rotate-180" />
              Négocier son salaire
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
            >
              Créer un compte gratuit
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
