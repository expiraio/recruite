import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { FileText, MessageSquare, TrendingUp, Euro, ArrowRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

const ARTICLES = [
  {
    href: "/conseils/cv",
    title: "Conseils pour un CV percutant",
    description: "Résumé percutant, résultats chiffrés, compétences et lisibilité pour attirer les recruteurs.",
    icon: FileText,
  },
  {
    href: "/conseils/entretien",
    title: "Questions d'entretien d'embauche",
    description: "Questions comportementales, techniques et à poser au recruteur pour bien vous préparer.",
    icon: MessageSquare,
  },
  {
    href: "/conseils/tendances",
    title: "Tendances du recrutement 2025",
    description: "IA, compétences recherchées, télétravail et diversité : ce qui compte pour les recruteurs.",
    icon: TrendingUp,
  },
  {
    href: "/conseils/salaire",
    title: "Négocier son salaire",
    description: "Fourchettes, arguments et bonnes pratiques pour aborder la rémunération en entretien.",
    icon: Euro,
  },
];

export const metadata: Metadata = {
  title: "Blog & Conseils recrutement | CVthèque — Tous secteurs",
  description:
    "Conseils CV, questions d'entretien, tendances recrutement 2025 et négociation salariale. Ressources gratuites pour candidats et recruteurs, tous secteurs.",
  keywords: [
    "conseils CV",
    "recrutement",
    "questions entretien",
    "négociation salaire",
    "tendances recrutement 2025",
    "CV candidat",
    "préparation entretien",
    "carrière",
  ],
  openGraph: {
    title: "Blog & Conseils recrutement | CVthèque",
    description: "Conseils CV, entretien, tendances et salaire. Ressources pour candidats et recruteurs, tous secteurs.",
    url: `${SITE_URL}/conseils`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/conseils` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Blog & Conseils recrutement | CVthèque" },
  other: { "geo.region": "FR" },
};

export default function ConseilsHubPage() {
  return (
    <PublicLayout
      title="Blog & Conseils"
      description="Ressources pour candidats et recruteurs : CV, entretien, tendances et rémunération."
    >
      <section className="mb-10 text-[var(--gray-600)]">
        <p className="text-base leading-relaxed">
          Bienvenue sur le blog CVthèque. Vous y trouverez des <strong className="text-[var(--foreground)]">conseils pratiques</strong> pour
          réussir votre recherche d&apos;emploi dans la tech et l&apos;IT : rédaction de CV adaptée aux recruteurs techniques,
          préparation aux entretiens (questions comportementales et techniques), tendances du recrutement et négociation salariale.
        </p>
        <p className="mt-4 text-base leading-relaxed">
          Que vous soyez <strong className="text-[var(--foreground)]">développeur</strong>, ingénieur logiciel, data engineer, DevOps ou en
          reconversion vers les métiers du numérique, ces articles vous aident à vous démarquer. Les recruteurs peuvent aussi
          y trouver des repères sur les attentes des candidats et les bonnes pratiques d&apos;embauche en 2025.
        </p>
      </section>

      <h2 className="mb-6 text-xl font-semibold text-[var(--foreground)]">Articles et guides</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        {ARTICLES.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex gap-4 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm transition-all hover:border-[var(--primary)]/30 hover:shadow-md"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)]">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--gray-500)]">{item.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)]">
                  Lire l&apos;article
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-10 rounded-2xl border-2 border-[var(--primary)]/20 bg-[var(--secondary)]/30 p-6 sm:p-8">
        <h3 className="font-semibold text-[var(--foreground)]">Quiz et préparation</h3>
        <p className="mt-2 text-sm text-[var(--gray-500)]">
          Testez vos connaissances avec nos quiz : préparation entretien et orientation métier tech.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/quiz/entretien"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-95"
          >
            Quiz entretien
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/quiz/metier-tech"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gray-300)] bg-[var(--white)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--gray-50)]"
          >
            Quel métier tech pour moi ?
          </Link>
        </div>
      </div>

      <section className="mt-12 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Ressources complémentaires</h2>
        <p className="mt-2 text-sm text-[var(--gray-600)] leading-relaxed">
          En plus des articles ci-dessus, explorez notre <Link href="/quiz/entretien" className="font-medium text-[var(--primary)] hover:underline">quiz de préparation à l&apos;entretien</Link> et
          le <Link href="/quiz/metier-tech" className="font-medium text-[var(--primary)] hover:underline">quiz d&apos;orientation métier tech</Link> pour affiner votre stratégie de candidature.
          Créer un <Link href="/register?role=candidate" className="font-medium text-[var(--primary)] hover:underline">profil candidat sur CVthèque</Link> permet de déposer votre CV, d&apos;être visible auprès des recruteurs tech et d&apos;accéder aux outils d&apos;aide à la candidature.
        </p>
      </section>
    </PublicLayout>
  );
}
