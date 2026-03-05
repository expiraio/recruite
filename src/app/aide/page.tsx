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
  ChevronRight,
  Tag,
  Receipt,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Aide & Ressources | CVthèque",
  description:
    "Tout pour bien utiliser la CVthèque : recherche par IA, fonctionnalités candidats et recruteurs, conseils CV et entretien, contact.",
  openGraph: {
    title: "Aide & Ressources | CVthèque",
    description: "Guides et ressources pour candidats et recruteurs.",
    url: `${SITE_URL}/aide`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/aide` },
  robots: { index: true, follow: true },
  twitter: { card: "summary_large_image", title: "Aide & Ressources | CVthèque" },
  other: { "geo.region": "FR" },
};

const HELP_LINKS = [
  { href: "/offres", title: "Offres d'emploi", description: "Parcourir toutes les offres publiées sur la plateforme.", icon: Briefcase },
  { href: "/fonctionnalites", title: "Fonctionnalités", description: "Ce que la CVthèque propose aux candidats et aux recruteurs.", icon: BookOpen },
  { href: "/tarifs", title: "Tarifs recruteurs", description: "Plans Starter, Pro et Enterprise : révélations, IA et support.", icon: Building2 },
  { href: "/aide/freelances-nomades", title: "Freelances & nomades", description: "Missions, TJM, télétravail et outils pour gérer votre activité.", icon: Briefcase },
  { href: "/conseils/cv", title: "Conseils CV", description: "Rédigez un CV qui attire l'attention en 6 points clés.", icon: FileText },
  { href: "/conseils/entretien", title: "Questions d'entretien", description: "Banque de questions : comportementales, techniques et à poser au recruteur.", icon: MessageSquare },
  { href: "/conseils", title: "Conseils carrière", description: "Conseils et tendances recrutement.", icon: FileText },
  { href: "/aide/recherche-ia", title: "Recherche IA", description: "Conseils et bonnes pratiques pour la recherche par IA.", icon: Sparkles },
  { href: "/deals", title: "Deals membres", description: "Réductions et avantages réservés aux membres.", icon: Tag },
  { href: "/devis-candidat", title: "Devis candidat", description: "Demander un devis pour relecture CV, coaching ou bilan de compétences.", icon: Receipt },
  { href: "/talent-broker", title: "Talent Broker (scout)", description: "Recommandez des candidats et gagnez des récompenses.", icon: Target },
  { href: "/contact", title: "Nous contacter", description: "Une question ? Envoyez-nous un message.", icon: MessageSquare },
];

export default function AidePage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Aide", item: `${SITE_URL}/aide` },
            ],
          }),
        }}
      />
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-10 sm:py-14">
        <div className="layout-container max-w-3xl">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Aide & Ressources</li>
            </ol>
          </nav>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="section-label-exsit">Ressources</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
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
            <h2 id="guides-heading" className="section-title-exsit text-lg">
              Guides et pages utiles
            </h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Accédez aux fonctionnalités, guides freelance, conseils et outils.
            </p>
            <ul className="mt-4 space-y-3">
              {HELP_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="card-exsit flex items-start gap-4 p-4 transition-all hover:border-[var(--primary)]/25 hover:shadow-[var(--exsit-card-shadow-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--muted)] text-[var(--primary)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)]">{item.title}</p>
                        <p className="mt-0.5 text-sm text-[var(--gray-500)]">{item.description}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-10 card-exsit p-6" aria-labelledby="quick-start-heading">
            <h2 id="quick-start-heading" className="section-title-exsit text-lg">
              Démarrer rapidement
            </h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Créez un compte candidat ou recruteur en quelques minutes.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Link
                href="/register?role=candidate"
                className="flex items-center gap-3 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4 transition-colors hover:bg-[var(--primary)]/10 hover:border-[var(--primary)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <UserPlus className="h-6 w-6 shrink-0 text-[var(--primary)]" />
                <div>
                  <p className="font-medium text-[var(--foreground)]">Candidat</p>
                  <p className="text-sm text-[var(--gray-500)]">Créer un profil, déposer son CV, postuler</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden />
              </Link>
              <Link
                href="/register?role=recruiter"
                className="flex items-center gap-3 rounded-xl border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald-bg)]/50 p-4 transition-colors hover:bg-[var(--accent-emerald-bg)]/80 hover:border-[var(--accent-emerald)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
              >
                <Search className="h-6 w-6 shrink-0 text-[var(--accent-emerald)]" />
                <div>
                  <p className="font-medium text-[var(--foreground)]">Recruteur</p>
                  <p className="text-sm text-[var(--gray-500)]">Rechercher des candidats, publier des offres</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-emerald)]" aria-hidden />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
