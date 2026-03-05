import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Target, Users, Shield, Sparkles, Zap } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "À propos | CVthèque — Plateforme recrutement tous secteurs",
  description:
    "CVthèque connecte candidats et recruteurs, tous secteurs et domaines. Découvrez notre mission, notre plateforme et les outils IA pour le recrutement.",
  openGraph: {
    title: "À propos | CVthèque",
    description: "Mission, vision et valeurs de la plateforme de recrutement, tous secteurs.",
    url: `${SITE_URL}/a-propos`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/a-propos` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "À propos | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function AProposPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <p className="section-label-exsit">Plateforme</p>
          <h1 className="section-title-exsit mt-2">
            À propos de la CVthèque
          </h1>
          <p className="section-subtitle-exsit mt-3">
            La CVthèque est une plateforme de recrutement ouverte à tous les secteurs et domaines d&apos;activité. Elle met en relation les candidats et les recruteurs dans un écosystème simple, transparent et orienté résultats : tech, commerce, santé, industrie, services, etc.
          </p>

          <section className="mt-12 space-y-8">
            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">Notre mission</h2>
                <p className="mt-2 text-[var(--gray-500)]">
                  Simplifier le recrutement : permettre aux candidats de se faire connaître et de postuler facilement, et aux recruteurs d’accéder à des profils qualifiés, tous secteurs confondus, avec des outils de recherche et de matching pour gagner du temps.
                </p>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">Pour qui ?</h2>
                <p className="mt-2 text-[var(--gray-500)]">
                  <strong>Candidats</strong> : tous profils et spécialités (tech, commercial, marketing, santé, industrie, etc.) qui souhaitent déposer leur CV, consulter des offres, postuler en un clic et accepter des demandes de connexion. <strong>Recruteurs</strong> : entreprises, cabinets et indépendants qui recherchent des talents, publient des offres et gèrent leurs candidatures et leur pipeline.
                </p>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">IA et matching</h2>
                <p className="mt-2 text-[var(--gray-500)]">
                  L’Assistant IA permet des recherches en langage naturel et un score de match entre candidats et offres. En plan Pro, les recruteurs bénéficient d’explications détaillées (points forts, axes d’amélioration) pour prioriser les entretiens.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">Sécurité et conformité</h2>
                <p className="mt-2 text-[var(--gray-500)]">
                  Vos données sont hébergées et traitées dans le respect du RGPD. Les coordonnées des candidats ne sont révélées qu’après action du recruteur (révélation de contact), dans le cadre des offres et du consentement candidat.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-12 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="inline-flex min-h-[44px] min-tap-target items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              <Zap className="h-4 w-4" aria-hidden />
              Créer un compte
            </Link>
            <Link
              href="/fonctionnalites"
              className="inline-flex min-h-[44px] min-tap-target items-center gap-2 rounded-full border-2 border-[var(--border)] bg-[var(--card)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Voir les fonctionnalités
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
