import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Tendances recrutement 2025 | CVthèque",
  description:
    "IA, compétences recherchées, télétravail et diversité : ce qui compte pour les recruteurs en 2025. Conseils candidats et recruteurs, tous secteurs.",
  keywords: [
    "recrutement 2025",
    "tendances recrutement",
    "IA recrutement",
    "télétravail",
    "compétences recherchées",
    "recrutement",
  ],
  openGraph: {
    title: "Tendances recrutement 2025 | CVthèque",
    description: "IA, compétences recherchées, télétravail et diversité : ce qui compte pour les recruteurs.",
    url: `${SITE_URL}/conseils/tendances`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/conseils/tendances` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Tendances recrutement 2025 | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function ConseilsTendancesPage() {
  return (
    <PublicLayout
      title="Tendances du recrutement 2025"
      description="Ce que les recruteurs et les candidats peuvent attendre en 2025, tous secteurs."
    >
      <div className="space-y-8">
        <p className="text-[var(--gray-600)] leading-relaxed">
          Le recrutement évolue rapidement : usage de l&apos;IA pour la candidature et le sourcing, attentes renouvelées sur les compétences techniques et relationnelles, place du télétravail et de la flexibilité, et prise en compte croissante de la diversité des parcours. Voici les tendances qui marquent l&apos;année 2025 et qui peuvent vous aider à préparer votre candidature ou à ajuster vos pratiques d&apos;embauche, quel que soit votre secteur.
        </p>

        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">IA et outils d’aide</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            L’usage de l’IA pour rédiger des CV, lettres de motivation ou préparer des entretiens se généralise. Les recruteurs valorisent toujours l’authenticité et la capacité à expliquer ses choix : utilisez l’IA comme support, pas comme substitut. Les compétences en prompt engineering et en compréhension des modèles deviennent un plus pour certains postes.
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Compétences les plus recherchées</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Outre les stacks techniques (cloud, data, sécurité), les soft skills restent déterminants : travail en équipe, communication, adaptabilité et gestion du stress. Les profils capables de monter en compétence rapidement et de s’adapter à de nouveaux outils sont privilégiés. La diversité des parcours (reconversion, alternance) est de plus en plus reconnue.
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Télétravail et flexibilité</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Le télétravail hybride ou full-remote se généralise dans de nombreux secteurs. Les offres précisent de plus en plus le mode de travail (présentiel, hybride, remote) et les attentes en matière de présence. Côté candidat, indiquer clairement vos préférences (disponibilité, mode de travail) permet d’aligner les attentes dès le premier contact.
          </p>
        </section>
        <section className="rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-[var(--foreground)]">Diversité et processus de recrutement</h2>
          <p className="mt-2 text-[var(--gray-600)]">
            Les entreprises accordent une attention croissante à la diversité des profils : reconversion, alternance, autodidactes, parcours internationaux. Les process de recrutement tendent à mieux valoriser les compétences démontrables (projets, réalisations, certifications) en complément du diplôme. Pour les candidats, mettre en avant des réalisations concrètes et une capacité à apprendre reste un atout majeur. Côté recruteur, clarifier les critères essentiels du poste et éviter les biais inconscients permet d&apos;élargir le vivier tout en restant exigeant sur les compétences.
          </p>
        </section>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/conseils"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
            Retour au blog
          </Link>
          <Link
            href="/conseils/salaire"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline"
          >
            Lire : Négocier son salaire
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
