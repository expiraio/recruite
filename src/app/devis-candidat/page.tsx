import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ContactForm } from "@/components/public/ContactForm";
import { FileText, MessageSquare, Target, Receipt } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Devis candidat | CVthèque — Relecture CV, coaching, bilan",
  description:
    "Demandez un devis pour les services candidats : relecture de CV, préparation entretien, bilan de compétences. Réponse sous 48 h.",
  openGraph: {
    title: "Devis candidat | CVthèque",
    description: "Relecture CV, coaching entretien, bilan de compétences. Demandez un devis gratuit.",
    url: `${SITE_URL}/devis-candidat`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/devis-candidat` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

export default function DevisCandidatPage() {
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
        <div className="layout-container max-w-2xl">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li>
                <Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                  Accueil
                </Link>
              </li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li>
                <Link href="/aide" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                  Aide
                </Link>
              </li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Devis candidat</li>
            </ol>
          </nav>

          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <p className="section-label-exsit">Services candidats</p>
              <h1 className="section-title-exsit mt-1">
                Demander un devis
              </h1>
              <p className="section-subtitle-exsit mt-2">
                Relecture de CV, préparation aux entretiens, bilan de compétences : décrivez votre besoin et nous vous enverrons une proposition personnalisée sous 48 h.
              </p>
            </div>
          </div>

          <section className="mt-10" aria-labelledby="services-heading">
            <h2 id="services-heading" className="text-lg font-semibold text-[var(--foreground)]">
              Services proposés
            </h2>
            <ul className="mt-4 space-y-4">
              <li className="card-exsit flex gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">Relecture et optimisation de CV</p>
                  <p className="mt-0.5 text-sm text-[var(--gray-500)]">
                    Retour personnalisé sur la forme et le fond de votre CV pour maximiser votre visibilité auprès des recruteurs.
                  </p>
                </div>
              </li>
              <li className="card-exsit flex gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">Préparation aux entretiens</p>
                  <p className="mt-0.5 text-sm text-[var(--gray-500)]">
                    Simulation d&apos;entretien, questions types et conseils pour aborder sereinement vos prochains rendez-vous.
                  </p>
                </div>
              </li>
              <li className="card-exsit flex gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">Bilan de compétences / orientation</p>
                  <p className="mt-0.5 text-sm text-[var(--gray-500)]">
                    Point sur votre profil, vos atouts et les pistes adaptées à votre situation (évolution, reconversion, secteur).
                  </p>
                </div>
              </li>
            </ul>
          </section>

          <section className="mt-10 card-exsit p-6" aria-labelledby="form-heading">
            <h2 id="form-heading" className="text-lg font-semibold text-[var(--foreground)]">
              Demander un devis
            </h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Indiquez le service qui vous intéresse et votre situation ; nous vous recontacterons avec une proposition (tarif et modalités).
            </p>
            <div className="mt-6">
              <ContactForm
                defaultSubject="candidate_devis"
                defaultCompany={null}
                defaultName={null}
                defaultEmail={null}
              />
            </div>
          </section>

          <p className="mt-8">
            <Link
              href="/aide"
              className="text-sm font-medium text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded"
            >
              ← Retour à l&apos;aide
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
