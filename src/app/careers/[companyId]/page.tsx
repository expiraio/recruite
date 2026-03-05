import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MapPin, ArrowRight, Star } from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ companyId: string }>;
}): Promise<Metadata> {
  const { companyId } = await params;
  const company = await prisma.recruiterCompany.findFirst({
    where: { id: companyId },
    select: { companyName: true, description: true },
  });
  if (!company) return { title: "Entreprise introuvable" };
  const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";
  const desc =
    company.description?.slice(0, 160) ??
    `Offres d'emploi chez ${company.companyName}. Consultez les postes ouverts et postulez.`;
  return {
    title: `Carrières | ${company.companyName}`,
    description: desc,
    openGraph: {
      title: `Carrières | ${company.companyName}`,
      description: desc,
      url: `${SITE_URL}/careers/${companyId}`,
      type: "website",
      siteName: "CVthèque",
    },
    alternates: { canonical: `${SITE_URL}/careers/${companyId}` },
    robots: { index: true, follow: true },
    other: { "geo.region": "FR" },
  };
}

export default async function CareerSitePage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;

  const company = await prisma.recruiterCompany.findFirst({
    where: { id: companyId },
    select: {
      id: true,
      companyName: true,
      companyWebsite: true,
      glassdoorUrl: true,
      reviewsWidgetUrl: true,
      industry: true,
      companySize: true,
      headquarters: true,
      description: true,
      logoUrl: true,
      coverImageUrl: true,
    },
  });
  if (!company) notFound();

  const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Offres", item: `${SITE_URL}/offres` },
      { "@type": "ListItem", position: 3, name: company.companyName, item: `${SITE_URL}/careers/${companyId}` },
    ],
  };

  const offers = await prisma.jobOffer.findMany({
    where: { companyId, status: "published" },
    orderBy: { publishedAt: "desc" },
    select: {
      id: true,
      title: true,
      location: true,
      employmentType: true,
      seniority: true,
      publishedAt: true,
    },
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <main id="main-content" className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
          <nav aria-label="Fil d'Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
              <li><Link href="/" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Accueil</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li><Link href="/offres" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Offres</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)] truncate max-w-[12rem] sm:max-w-xs" title={company.companyName}>{company.companyName}</li>
            </ol>
          </nav>
          {company.coverImageUrl && (
            <div className="relative mb-8 h-44 w-full overflow-hidden rounded-2xl bg-[var(--muted)] shadow-[var(--shadow-sm)] sm:h-52">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={company.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Carrières chez {company.companyName}
            </h1>
            {(company.industry || company.headquarters || company.companySize) && (
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--muted-foreground)]">
                {company.industry && <span>{company.industry}</span>}
                {company.headquarters && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {company.headquarters}
                  </span>
                )}
                {company.companySize && (
                  <span>{company.companySize} salariés</span>
                )}
              </div>
            )}
            {company.description && (
              <div className="mt-5 text-[var(--muted-foreground)]">
                <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
                  {company.description}
                </p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {company.glassdoorUrl && (
                <a
                  href={company.glassdoorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)] hover:border-[var(--primary)]/20 focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
                >
                  <Star className="h-4 w-4 text-amber-500" />
                  Voir les avis employeur
                </a>
              )}
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
              >
                Se connecter pour postuler
              </Link>
            </div>
            {((company as { reviewsWidgetUrl?: string | null }).reviewsWidgetUrl) && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold text-[var(--foreground)]">Avis employeur</h2>
                <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)]">
                  <iframe
                    title="Avis employeur"
                    src={(company as unknown as { reviewsWidgetUrl: string }).reviewsWidgetUrl}
                    className="h-[400px] w-full border-0"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </div>
              </div>
            )}
          </div>

          <section>
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              Nos offres ({offers.length})
            </h2>
            {offers.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center shadow-[var(--shadow-sm)]">
                <p className="text-[var(--muted-foreground)]">
                  Aucune offre ouverte pour le moment. Revenez plus tard.
                </p>
                <Link
                  href="/offres"
                  className="mt-4 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Voir toutes les offres CVthèque
                </Link>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {offers.map((offer) => (
                  <li key={offer.id}>
                    <Link
                      href={`/offres/${offer.id}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-sm)] transition-all hover:border-[var(--primary)]/20 hover:shadow-[var(--shadow)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--foreground)]">
                          {offer.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[var(--muted-foreground)]">
                          {offer.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {offer.location}
                            </span>
                          )}
                          {offer.employmentType && (
                            <span>
                              {EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType}
                            </span>
                          )}
                          {offer.seniority && (
                            <span>
                              {SENIORITY_LABELS[offer.seniority] ?? offer.seniority}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-[var(--primary)]">
                        Voir l&apos;offre
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="mt-12 text-center text-sm text-[var(--muted-foreground)]">
            Propulsé par{" "}
            <Link href="/" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 rounded">
              CVthèque
            </Link>
          </p>
        </main>
      </div>
      <PublicFooter />
    </>
  );
}
