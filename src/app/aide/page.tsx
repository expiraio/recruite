import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import {
  HelpCircle,
  Sparkles,
  BookOpen,
  FileText,
  MessageSquare,
  Briefcase,
  Building2,
  Target,
  ArrowRight,
  UserPlus,
  Search,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Aide & Ressources | CVthèque",
  description:
    "Tout pour bien utiliser la CVthèque : recherche par IA, fonctionnalités candidats et recruteurs, conseils CV et entretien, contact.",
  openGraph: {
    title: "Aide & Ressources | CVthèque",
    description: "Guides et ressources pour candidats et recruteurs.",
    url: "/aide",
  },
};

const HELP_LINKS = [
  {
    href: "/fonctionnalites",
    title: "Fonctionnalités de la plateforme",
    description: "Découvrez ce que la CVthèque propose aux candidats et aux recruteurs.",
    icon: BookOpen,
  },
  {
    href: "/aide/recherche-ia",
    title: "Conseils recherche IA",
    description: "Recherche par IA pour recruteurs (candidats) et candidats (offres). Conseils et bonnes pratiques.",
    icon: Sparkles,
  },
  {
    href: "/conseils",
    title: "Conseils carrière",
    description: "Conseils CV, questions d'entretien et tendances recrutement.",
    icon: FileText,
  },
  {
    href: "/conseils/cv",
    title: "Conseils CV",
    description: "Rédigez un CV qui attire l'attention en 6 points clés.",
    icon: FileText,
  },
  {
    href: "/conseils/entretien",
    title: "Questions d'entretien",
    description: "Banque de questions : comportementales, techniques et à poser au recruteur.",
    icon: MessageSquare,
  },
  {
    href: "/offres",
    title: "Voir les offres d'emploi",
    description: "Parcourir toutes les offres publiées sur la plateforme.",
    icon: Briefcase,
  },
  {
    href: "/talent-broker",
    title: "Talent Broker (scout)",
    description: "Devenez scout et recommandez des candidats pour gagner des récompenses.",
    icon: Target,
  },
  {
    href: "/tarifs",
    title: "Tarifs recruteurs",
    description: "Plans Starter, Pro et Enterprise : révélations, IA et support.",
    icon: Building2,
  },
  {
    href: "/contact",
    title: "Nous contacter",
    description: "Une question ? Envoyez-nous un message.",
    icon: MessageSquare,
  },
];

export default function AidePage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <PublicHeader />
      <main className="py-10 sm:py-14">
        <div className="layout-container max-w-3xl">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
                Aide & Ressources
              </h1>
              <p className="mt-1 text-[var(--gray-500)]">
                Guides, conseils et liens utiles pour bien utiliser la plateforme.
              </p>
            </div>
          </div>

          <p className="mt-6 text-[var(--gray-600)] leading-relaxed">
            Que vous soyez <strong className="text-[var(--foreground)]">candidat</strong> ou{" "}
            <strong className="text-[var(--foreground)]">recruteur</strong>, retrouvez ici tout ce qu&apos;il faut pour
            comprendre la CVthèque, trouver des offres ou des talents, et préparer vos candidatures ou entretiens.
          </p>

          <section className="mt-10" aria-labelledby="guides-heading">
            <h2 id="guides-heading" className="text-lg font-semibold text-[var(--foreground)]">
              Guides et pages utiles
            </h2>
            <ul className="mt-4 space-y-3">
              {HELP_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-start gap-4 rounded-xl border border-[var(--border)] bg-[var(--white)] p-4 transition-colors hover:border-[var(--primary)]/30 hover:bg-[var(--secondary)]/30"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--muted)] text-[var(--primary)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)]">{item.title}</p>
                        <p className="mt-0.5 text-sm text-[var(--gray-500)]">{item.description}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 shrink-0 text-[var(--gray-400)]" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--white)] p-6" aria-labelledby="quick-start-heading">
            <h2 id="quick-start-heading" className="text-lg font-semibold text-[var(--foreground)]">
              Démarrer rapidement
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Link
                href="/register?role=candidate"
                className="flex items-center gap-3 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4 transition-colors hover:bg-[var(--primary)]/10"
              >
                <UserPlus className="h-6 w-6 shrink-0 text-[var(--primary)]" />
                <div>
                  <p className="font-medium text-[var(--foreground)]">Candidat</p>
                  <p className="text-sm text-[var(--gray-500)]">Créer un profil, déposer son CV, postuler</p>
                </div>
              </Link>
              <Link
                href="/register?role=recruiter"
                className="flex items-center gap-3 rounded-xl border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald-bg)]/50 p-4 transition-colors hover:bg-[var(--accent-emerald-bg)]/80"
              >
                <Search className="h-6 w-6 shrink-0 text-[var(--accent-emerald)]" />
                <div>
                  <p className="font-medium text-[var(--foreground)]">Recruteur</p>
                  <p className="text-sm text-[var(--gray-500)]">Rechercher des candidats, publier des offres</p>
                </div>
              </Link>
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
