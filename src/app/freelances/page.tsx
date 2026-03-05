import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicFreelancersList } from "./PublicFreelancersList";
import { UserCircle, Briefcase, LogIn } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Freelances ouverts aux missions | CVthèque — Annuaire profils freelance",
  description:
    "Découvrez les freelances ouverts aux missions : compétences, TJM, localisation. Recruteurs : trouvez votre profil et contactez-le via la plateforme. Inscription recruteur gratuite.",
  keywords: [
    "freelances",
    "annuaire freelance",
    "missions",
    "TJM",
    "recrutement",
    "CVthèque",
    "profils freelance",
  ],
  openGraph: {
    title: "Freelances ouverts aux missions | CVthèque",
    description: "Annuaire des freelances ouverts aux missions. Filtrez par compétences, TJM, lieu. Compte recruteur gratuit pour les contacter.",
    url: `${SITE_URL}/freelances`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/freelances` },
  robots: { index: true, follow: true },
};

export default function FreelancesPage() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="min-h-screen bg-[var(--feed-bg)]">
        <div className="layout-container max-w-6xl py-8 sm:py-12">
          <header className="mb-8">
            <p className="section-label-exsit">Freelance & missions</p>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <UserCircle className="h-6 w-6" />
              </span>
              Freelances ouverts aux missions
            </h1>
            <p className="section-subtitle-exsit mt-4 max-w-2xl">
              Parcourez les profils de candidats qui ont indiqué être <strong>ouverts aux missions</strong> (TJM, compétences, lieu). Pour les contacter ou publier une mission,{" "}
              <Link href="/register?role=recruiter" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                créez un compte recruteur gratuit
              </Link>
              , ou{" "}
              <Link href="/login" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                connectez-vous
              </Link>
              .
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/missions"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--foreground)] shadow-sm hover:border-[var(--primary)]/30 hover:bg-[var(--secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <Briefcase className="h-4 w-4 text-[var(--primary)]" />
                Voir les missions
              </Link>
              <Link
                href="/dashboard/freelance"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-4 py-2 text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary)]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <LogIn className="h-4 w-4" />
                Espace freelance (connexion)
              </Link>
            </div>
            <nav className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Liens utiles">
              <Link href="/offres" className="text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
                Toutes les offres
              </Link>
              <Link href="/aide/freelances-nomades" className="text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
                Guide freelances & nomades
              </Link>
              <Link href="/deals" className="text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
                Deals membres
              </Link>
            </nav>
          </header>
          <Suspense
            fallback={
              <div className="space-y-3" aria-busy="true" aria-live="polite">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 animate-pulse">
                      <div className="flex items-start gap-4">
                        <div className="h-14 w-14 shrink-0 rounded-full bg-[var(--muted)]" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="h-5 w-2/3 rounded bg-[var(--muted)]" />
                          <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
                          <div className="h-4 w-1/3 rounded bg-[var(--muted)]" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">Chargement des freelances…</p>
              </div>
            }
          >
            <PublicFreelancersList />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
