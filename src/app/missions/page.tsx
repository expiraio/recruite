import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicOffersList } from "@/app/offres/PublicOffersList";
import { Briefcase, Globe, Euro } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Missions freelance | CVthèque — CDD, missions, TJM",
  description:
    "Trouvez votre prochaine mission freelance : missions, CDD, missions en télétravail. Consultez les offres, postulez en un clic. Compte candidat gratuit.",
  keywords: [
    "missions freelance",
    "freelance",
    "mission",
    "CDD",
    "télétravail",
    "TJM",
    "recrutement",
    "CVthèque",
  ],
  openGraph: {
    title: "Missions freelance | CVthèque — Missions et CDD",
    description: "Parcourez les missions et offres freelance. Postulez en un clic avec un compte candidat gratuit.",
    url: `${SITE_URL}/missions`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/missions` },
  robots: { index: true, follow: true },
};

function MissionsList() {
  return <PublicOffersList missionsMode />;
}

export default function MissionsPage() {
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
                <Briefcase className="h-6 w-6" />
              </span>
              Trouvez votre prochaine mission
            </h1>
            <p className="section-subtitle-exsit mt-4 max-w-2xl">
              Missions, CDD et offres freelance publiées par les recruteurs. Pour <strong>postuler</strong> ou voir les missions qui matchent votre profil,{" "}
              <Link href="/register?role=candidate" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                créez un compte candidat gratuit
              </Link>
              , ou{" "}
              <Link href="/login" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                connectez-vous
              </Link>
              .
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/freelances"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--foreground)] shadow-sm hover:border-[var(--primary)]/30 hover:bg-[var(--secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <Globe className="h-4 w-4 text-[var(--primary)]" />
                Voir les freelances
              </Link>
              <Link
                href="/dashboard/freelance"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-4 py-2 text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary)]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <Euro className="h-4 w-4" />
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
                <p className="text-sm text-[var(--muted-foreground)]">Chargement des missions…</p>
              </div>
            }
          >
            <MissionsList />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
