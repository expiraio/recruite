import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import {
  Globe,
  Briefcase,
  Euro,
  Target,
  Zap,
  FileText,
  ArrowRight,
  ChevronLeft,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Freelances & nomades digitaux | Aide CVthèque",
  description:
    "Offres 100% remote, missions payées Pre-Hire, bounties scout, deals membres et outils TJM pour freelances et digital nomads.",
  openGraph: {
    title: "Freelances & nomades digitaux | CVthèque",
    description: "Travaillez d'où vous voulez : offres remote, missions payées, outils TJM.",
    url: `${SITE_URL}/aide/freelances-nomades`,
    type: "article",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/aide/freelances-nomades` },
  robots: { index: true, follow: true },
};

export default function AideFreelancesNomadesPage() {
  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <Link
            href="/aide"
            className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <ChevronLeft className="h-4 w-4" />
            Retour à l&apos;aide
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
              <Globe className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
                Freelances &amp; nomades digitaux
              </h1>
              <p className="mt-1 text-[var(--muted-foreground)]">
                Travaillez d&apos;où vous voulez : offres remote, missions payées et outils pour gérer votre activité.
              </p>
            </div>
          </div>

          <p className="mt-6 text-[var(--muted-foreground)] leading-relaxed">
            La CVthèque propose des fonctionnalités pensées pour les <strong className="text-[var(--foreground)]">freelances</strong> et{" "}
            <strong className="text-[var(--foreground)]">digital nomads</strong> : filtre télétravail, transparence salariale, mini-missions rémunérées, récompenses scout et simulateurs TJM.
          </p>

          <div className="mt-8 rounded-2xl border border-[var(--primary)]/25 bg-[var(--primary)]/5 p-5 shadow-[var(--shadow-sm)]">
            <p className="font-semibold text-[var(--foreground)]">Vous êtes candidat ?</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Gérez votre profil freelance, consultez les missions et accédez aux outils TJM depuis votre tableau de bord.
            </p>
            <Link
              href="/dashboard/freelance"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
            >
              Accéder à mon espace Freelance & missions
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <section className="mt-12 card-exsit p-6" aria-labelledby="profil-heading">
            <h2 id="profil-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Briefcase className="h-5 w-5 text-[var(--primary)]" />
              Profil candidat
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-[var(--muted-foreground)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)] mt-0.5" />
                <span><strong className="text-[var(--foreground)]">Ouvert aux missions</strong> et <strong className="text-[var(--foreground)]">TJM</strong> : renseignez-les dans votre profil pour apparaître dans l&apos;<Link href="/freelances" className="font-medium text-[var(--primary)] hover:underline">annuaire Freelances</Link> et être contacté par les recruteurs.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)] mt-0.5" />
                <span><strong className="text-[var(--foreground)]">Mode de travail</strong> : indiquez &laquo; Télétravail &raquo; pour matcher les offres 100% remote.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)] mt-0.5" />
                <span><strong className="text-[var(--foreground)]">Centres d&apos;intérêt</strong> : ajoutez &laquo; Freelance &raquo;, &laquo; Digital nomad &raquo;, &laquo; Portage salarial &raquo; pour être repéré par les recruteurs.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)] mt-0.5" />
                <span>La localisation est optionnelle : vous pouvez rester générique si vous travaillez de partout.</span>
              </li>
            </ul>
          </section>

          <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]" aria-labelledby="offres-heading">
            <h2 id="offres-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Globe className="h-5 w-5 text-[var(--primary)]" />
              Offres d&apos;emploi &amp; missions
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)]">
              La page <strong className="text-[var(--foreground)]">Missions</strong> affiche uniquement les offres type mission/freelance (CDD, contrat). La page <strong className="text-[var(--foreground)]">Offres</strong> propose le filtre <strong className="text-[var(--foreground)]">Télétravail</strong> ou le bouton &laquo; 100% télétravail &raquo; pour les postes remote. Les fourchettes salariales sont affichées quand le recruteur les communique.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/missions"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
              >
                <Briefcase className="h-4 w-4" />
                Voir les missions
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/jobs?workMode=remote"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
              >
                <Globe className="h-4 w-4" />
                Offres 100% télétravail
              </Link>
            </div>
          </section>

          <section className="mt-8 card-exsit p-6" aria-labelledby="missions-heading">
            <h2 id="missions-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <FileText className="h-5 w-5 text-[var(--primary)]" />
              Missions &amp; rémunération
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[var(--muted-foreground)]">
              <li>
                <strong className="text-[var(--foreground)]">Pre-Hire</strong> : mini-missions payées (50–150 €) proposées par les recruteurs. Rémunération versée même si vous n&apos;êtes pas retenu — idéal pour prouver vos compétences.
              </li>
              <li>
                <strong className="text-[var(--foreground)]">Bounties</strong> : récompenses versées aux scouts quand un candidat recommandé est embauché. Vous pouvez être le candidat recommandé ; le scout peut toucher la prime.
              </li>
              <li>
                <strong className="text-[var(--foreground)]">Deals membres</strong> : réductions et avantages (outils, formations, coaching) négociés pour candidats et recruteurs.
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/missions"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
              >
                Missions (public)
              </Link>
              <Link
                href="/dashboard/jobs?employmentType=contract"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
              >
                Voir les offres missions
              </Link>
              <Link
                href="/dashboard/deals"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
              >
                <Zap className="h-4 w-4" />
                Deals
              </Link>
              <Link
                href="/talent-broker"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
              >
                <Target className="h-4 w-4" />
                Talent Broker (scout)
              </Link>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]" aria-labelledby="outils-heading">
            <h2 id="outils-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Euro className="h-5 w-5 text-[var(--primary)]" />
              Outils TJM &amp; portage
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)]">
              Dans <strong className="text-[var(--foreground)]">Tableau de bord → Outils</strong>, vous trouverez le simulateur TJM, le calculateur salaire (brut/net), le temps de travail et des conseils pour préparer entretiens et lettres de motivation. Indiquez votre statut et compétences sur votre profil pour recevoir des offres adaptées (missions et CDI).
            </p>
            <div className="mt-4">
              <Link
                href="/dashboard/tools"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)]/10 px-5 py-2.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/20"
              >
                <Euro className="h-4 w-4" />
                Outils candidat
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <section className="mt-8 card-exsit p-6" aria-labelledby="visa-heading">
            <h2 id="visa-heading" className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
              <Globe className="h-5 w-5 text-[var(--primary)]" />
              Visa &amp; mobilité
            </h2>
            <p className="mt-3 text-[var(--muted-foreground)]">
              La CVthèque ne gère pas les démarches de visa. Si vous travaillez depuis l&apos;étranger ou envisagez un séjour longue durée (digital nomad, travail à distance), consultez les sites officiels et ressources ci-dessous pour les conditions d&apos;entrée, visas travail et statuts nomades.
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href="https://www.service-public.fr/particuliers/vosdroits/F2232"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  Service-public.fr — Travail à l&apos;étranger
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
                <span className="text-[var(--muted-foreground)]"> — Droits et démarches (France).</span>
              </li>
              <li>
                <a
                  href="https://www.diplomatie.gouv.fr/fr/services-aux-francais/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  France Diplomatie — Voyager / s&apos;expatrier
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
                <span className="text-[var(--muted-foreground)]"> — Conseils aux voyageurs et expatriés.</span>
              </li>
              <li>
                <a
                  href="https://nomadlist.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  Nomad List
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
                <span className="text-[var(--muted-foreground)]"> — Comparatif villes et visas digital nomad (ressource tierce).</span>
              </li>
            </ul>
            <p className="mt-3 text-xs text-[var(--muted-foreground)]">
              Les conditions et liens sont susceptibles d&apos;évoluer ; vérifiez toujours auprès des autorités compétentes.
            </p>
          </section>

          <section className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-4">
            <h2 className="text-base font-semibold text-[var(--foreground)]">En résumé</h2>
            <ol className="mt-3 list-inside list-decimal space-y-1 text-sm text-[var(--muted-foreground)]">
              <li>Complétez votre profil avec &laquo; Télétravail &raquo;, &laquo; Ouvert aux missions &raquo; et votre TJM pour apparaître dans l&apos;annuaire <strong className="text-[var(--foreground)]">Freelances</strong>.</li>
              <li>Consultez la page <strong className="text-[var(--foreground)]">Missions</strong> pour les offres CDD/freelance, et le filtre &laquo; 100% télétravail &raquo; sur Offres.</li>
              <li>Consultez les missions Pre-Hire sur les offres (rémunération garantie).</li>
              <li>Explorez les Deals pour équiper votre activité à distance.</li>
              <li>Simulez votre TJM dans Outils pour négocier en connaissance de cause.</li>
            </ol>
          </section>

          <nav className="mt-12 flex flex-wrap gap-4" aria-label="Actions suivantes">
            <Link
              href="/missions"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
            >
              <Briefcase className="h-4 w-4" />
              Voir les missions
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/freelances"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]/50"
            >
              Annuaire freelances
            </Link>
            <Link
              href="/dashboard/jobs?workMode=remote"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-6 py-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]/50"
            >
              <Globe className="h-4 w-4" />
              Offres télétravail
            </Link>
            <Link
              href="/dashboard/tools"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]/50"
            >
              <Euro className="h-4 w-4" />
              Outils TJM
            </Link>
            <Link
              href="/aide"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-6 py-3 text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30"
            >
              Aide &amp; Ressources
            </Link>
          </nav>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
