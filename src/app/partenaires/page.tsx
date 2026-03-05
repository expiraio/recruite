import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Users, Link2, BarChart3, Mail, ChevronRight } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Partenaires | CVthèque — Programme d'affiliation",
  description:
    "Devenez partenaire CVthèque : diffusez des liens d'inscription dédiés (candidats et recruteurs), suivez vos inscriptions et développez votre audience.",
  openGraph: {
    title: "Partenaires | CVthèque — Programme d'affiliation",
    description: "Liens d'inscription dédiés, suivi des inscriptions. Écoles, bootcamps, cabinets : devenez partenaire.",
    url: `${SITE_URL}/partenaires`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/partenaires` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

export default function PartenairesPage() {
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
              { "@type": "ListItem", position: 2, name: "Partenaires", item: `${SITE_URL}/partenaires` },
            ],
          }),
        }}
      />
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-3xl">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)]">Partenaires</li>
            </ol>
          </nav>
          <p className="section-label-exsit">Partenariat</p>
          <h1 className="section-title-exsit mt-2">
            Devenez partenaire
          </h1>
          <p className="section-subtitle-exsit mt-3">
            Écoles, bootcamps, cabinets ou médias : diffusez la CVthèque auprès de vos audiences avec des liens d&apos;inscription dédiés et suivez les inscriptions attribuées à votre structure.
          </p>

          <section className="mt-12 space-y-8" aria-labelledby="avantages-heading">
            <h2 id="avantages-heading" className="sr-only">
              Avantages du programme partenaire
            </h2>
            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Link2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">Liens dédiés candidat et recruteur</h2>
                <p className="mt-2 text-[var(--muted-foreground)]">
                  Chaque partenaire reçoit un code unique et deux types de liens : un pour l&apos;inscription <strong>candidat</strong>, un pour l&apos;inscription <strong>recruteur</strong>. Les personnes qui s&apos;inscrivent via ces liens sont automatiquement rattachées à votre compte partenaire.
                </p>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                <BarChart3 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">Suivi des inscriptions</h2>
                <p className="mt-2 text-[var(--muted-foreground)]">
                  Accès à un tableau de bord partenaire (sur demande) pour consulter le nombre d&apos;inscriptions générées par vos liens, par période. Idéal pour mesurer l&apos;impact de vos campagnes ou de vos recommandations.
                </p>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--foreground)]">Pour qui ?</h2>
                <p className="mt-2 text-[var(--gray-500)]">
                  <strong>Écoles et bootcamps</strong> : proposez la CVthèque à vos élèves pour qu&apos;ils déposent leur CV et accèdent aux offres. <strong>Cabinet ou réseau</strong> : orientez vos candidats ou recruteurs vers la plateforme. <strong>Médias et communautés</strong> : partagez des liens dans vos articles ou newsletters.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-12 card-exsit rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5 p-6">
            <h2 className="flex items-center gap-2 font-semibold tracking-tight text-[var(--foreground)]">
              <Mail className="h-5 w-5 text-[var(--primary)]" />
              Obtenir un code partenaire
            </h2>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Le programme partenaire est géré sur demande. Décrivez votre structure et votre usage prévu ; nous vous enverrons un code partenaire et les liens d&apos;inscription dédiés.
            </p>
            <Link
              href="/contact?subject=partenaire"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            >
              Nous contacter
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <nav className="mt-8 flex flex-wrap items-center gap-4" aria-label="Navigation secondaire">
            <Link href="/" className="text-sm font-medium text-[var(--primary)] hover:underline">
              ← Retour à l&apos;accueil
            </Link>
            <span className="text-[var(--border)]">·</span>
            <Link href="/fonctionnalites" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
              Fonctionnalités
            </Link>
            <span className="text-[var(--border)]" aria-hidden>·</span>
            <Link href="/aide" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:underline">
              Aide
            </Link>
          </nav>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
