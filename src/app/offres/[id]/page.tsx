import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { CopyOfferLink } from "@/components/public/CopyOfferLink";
import { PrintOfferButton } from "@/components/public/PrintOfferButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { EMPLOYMENT_LABELS, SENIORITY_LABELS, WORK_MODE_LABELS } from "@/lib/offer-labels";
import { getSalaryBenchmark, getSalaryVsMarketPct } from "@/lib/salaries-benchmark";
import { ManagerReviewBlock } from "@/components/public/ManagerReviewBlock";
import { PreHireMissionsBlock } from "@/components/public/PreHireMissionsBlock";
import {
  Building2,
  MapPin,
  Briefcase,
  LogIn,
  ArrowLeft,
  DollarSign,
  FileText,
  Binoculars,
  ExternalLink,
  Star,
  ChevronRight,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ [key: string]: string | string[] | undefined }> };

const getCachedPublishedOffer = cache(async (id: string) => {
  return prisma.jobOffer.findFirst({
    where: { id, status: "published" },
    include: {
      company: { select: { id: true, companyName: true, companyWebsite: true, description: true, logoUrl: true, glassdoorUrl: true, reviewsWidgetUrl: true } },
      recruiter: { select: { firstName: true, lastName: true } },
      teamMembers: { orderBy: { displayOrder: "asc" } },
      preHireMissions: { where: { status: "open" }, orderBy: { deadline: "asc" } },
    },
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = await getCachedPublishedOffer(id);
  if (!offer) return { title: "Offre introuvable | CVthèque" };
  const companyName = offer.company?.companyName ?? "Entreprise";
  const description =
    (offer.description?.replace(/\s+/g, " ").trim().slice(0, 155) ?? "");
  const metaDesc = description.length >= 155 ? description + "…" : description || "Offre d'emploi sur CVthèque.";
  const locationParts = [offer.city, offer.location].filter(Boolean);
  const locationStr = locationParts.join(locationParts.length === 2 ? " — " : "");
  return {
    title: `${offer.title} | ${companyName} | CVthèque`,
    description: metaDesc,
    keywords: ["offre d'emploi", offer.title, companyName, locationStr, offer.employmentType ?? ""].filter(Boolean),
    openGraph: {
      title: `${offer.title} | ${companyName}`,
      description: metaDesc,
      url: `${SITE_URL}/offres/${id}`,
      type: "website",
    },
    alternates: { canonical: `${SITE_URL}/offres/${id}` },
    robots: { index: true, follow: true },
  };
}

export default async function OffreDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const ref = typeof resolvedSearchParams?.ref === "string" ? resolvedSearchParams.ref : undefined;
  const offer = await getCachedPublishedOffer(id);
  if (!offer) notFound();

  const teamMemberIds = offer.teamMembers?.map((m) => m.id) ?? [];
  const managerReviewStats =
    teamMemberIds.length > 0
      ? await prisma.managerReview.groupBy({
          by: ["teamMemberId"],
          where: { teamMemberId: { in: teamMemberIds } },
          _avg: { rating: true },
          _count: { id: true },
        })
      : [];
  const reviewStatsByMemberId = Object.fromEntries(
    managerReviewStats.map((s) => [
      s.teamMemberId,
      { avgRating: s._avg.rating ?? 0, count: s._count.id },
    ])
  );

  const salaryBenchmark =
    offer.salaryMin != null && offer.salaryMax != null
      ? await getSalaryBenchmark(offer.title, offer.city ?? offer.location ?? null, offer.seniority)
      : null;
  const salaryVsMarketPct =
    salaryBenchmark && offer.salaryMin != null && offer.salaryMax != null
      ? getSalaryVsMarketPct(
          offer.salaryMin,
          offer.salaryMax,
          salaryBenchmark.avgMin,
          salaryBenchmark.avgMax
        )
      : null;

  const otherOffersFromCompany =
    offer.companyId != null
      ? await prisma.jobOffer.findMany({
          where: { status: "published", companyId: offer.companyId, id: { not: offer.id } },
          orderBy: { publishedAt: "desc" },
          take: 4,
          select: { id: true, title: true, city: true, location: true, employmentType: true },
        })
      : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: offer.title,
    description: (offer.description ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim() || undefined,
    datePosted: offer.publishedAt != null ? (typeof offer.publishedAt === "string" ? offer.publishedAt : offer.publishedAt.toISOString()) : undefined,
    employmentType: offer.employmentType ?? undefined,
    jobLocationType: offer.workMode === "remote" ? "TELECOMMUTE" : undefined,
    hiringOrganization: offer.company
      ? {
          "@type": "Organization",
          name: offer.company.companyName,
          sameAs: offer.company.companyWebsite ?? undefined,
        }
      : undefined,
    jobLocation: (offer.city || offer.location)
      ? {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: offer.city || offer.location || undefined,
            addressCountry: "FR",
          },
        }
      : undefined,
    baseSalary:
      offer.salaryMin != null || offer.salaryMax != null
        ? {
            "@type": "MonetaryAmount",
            currency: "EUR",
            value: {
              "@type": "QuantitativeValue",
              minValue: offer.salaryMin ?? undefined,
              maxValue: offer.salaryMax ?? undefined,
              unitText: "YEAR",
            },
          }
        : undefined,
    inLanguage: "fr",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Offres", item: `${SITE_URL}/offres` },
              { "@type": "ListItem", position: 2, name: offer.title },
            ],
          }),
        }}
      />
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="min-h-screen bg-[var(--feed-bg)]">
        <div className="layout-container max-w-3xl py-8 sm:py-12">
          <nav aria-label="Fil d'Ariane" className="mb-4 no-print">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/offres" className="hover:text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">Offres</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)] truncate max-w-[12rem] sm:max-w-xs" title={offer.title}>{offer.title}</li>
            </ol>
          </nav>
          <Link
            href="/offres"
            className="no-print mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline"
            aria-label="Retour à la liste des offres"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux offres
          </Link>
          <div className="no-print mb-4 flex flex-wrap items-center gap-2">
            <PrintOfferButton />
          </div>

          <article className="space-y-6" aria-labelledby="offer-title">
            <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {offer.company?.logoUrl ? (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                      {offer.company.logoUrl.startsWith("/") ? (
                        <Image
                          src={offer.company.logoUrl}
                          alt=""
                          width={56}
                          height={56}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Image
                          src={offer.company.logoUrl}
                          alt=""
                          width={56}
                          height={56}
                          className="h-full w-full object-contain"
                          unoptimized
                        />
                      )}
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                      <Building2 className="h-7 w-7 text-[var(--muted-foreground)]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h1 id="offer-title" className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
                      {offer.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {offer.employmentType === "contract" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)]/15 px-3 py-1 text-sm font-semibold text-[var(--primary)]" title="Offre type mission / freelance">
                          <Briefcase className="h-4 w-4" />
                          Mission
                        </span>
                      )}
                      {offer.publishedAt && (
                        <p className="text-sm text-[var(--gray-500)]">
                          Publiée le {new Date(offer.publishedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      )}
                    </div>
                    {offer.scout && (
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-bg)] px-3 py-1 text-sm font-medium text-[var(--accent-teal)]" title="Offre repérée par notre équipe — profil particulièrement recherché.">
                        <Binoculars className="h-4 w-4" />
                        Scout
                      </span>
                    )}
                    {offer.company && (
                      <p className="mt-1 flex items-center gap-1.5 text-lg text-[var(--gray-600)]">
                        <Building2 className="h-4 w-4 shrink-0" />
                        {offer.company.companyWebsite ? (
                          <a
                            href={offer.company.companyWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[var(--primary)] hover:underline"
                            aria-label={`Site de ${offer.company.companyName} (ouvre dans un nouvel onglet)`}
                          >
                            {offer.company.companyName}
                          </a>
                        ) : (
                          offer.company.companyName
                        )}
                        {offer.company.id && (
                          <>
                            <span className="text-[var(--gray-400)]">·</span>
                            <Link
                              href={`/careers/${offer.company.id}`}
                              className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                            >
                              Voir la vitrine entreprise
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </>
                        )}
                        {(offer.company.glassdoorUrl || offer.company.reviewsWidgetUrl) && (
                          <>
                            <span className="text-[var(--gray-400)]">·</span>
                            <a
                              href={offer.company.glassdoorUrl ?? offer.company.reviewsWidgetUrl ?? "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                              aria-label="Voir les avis sur l'entreprise"
                            >
                              <Star className="h-3.5 w-3.5" />
                              Avis entreprise
                            </a>
                          </>
                        )}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(offer.city || offer.location) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                          <MapPin className="h-3.5 w-3.5" />
                          {offer.city && offer.location && offer.city !== offer.location
                            ? `${offer.city} · ${offer.location}`
                            : offer.city || offer.location}
                        </span>
                      )}
                      {offer.employmentType && (
                        <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                          {EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType}
                        </span>
                      )}
                      {offer.seniority && (
                        <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                          {SENIORITY_LABELS[offer.seniority] ?? offer.seniority}
                        </span>
                      )}
                      {offer.workMode && (
                        <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-sm font-medium text-[var(--secondary-foreground)]">
                          {WORK_MODE_LABELS[offer.workMode] ?? offer.workMode}
                        </span>
                      )}
                    </div>
                    {(offer.salaryMin != null || offer.salaryMax != null) ? (
                      <p className="mt-3 flex items-center gap-1.5 text-base font-semibold text-[var(--foreground)]">
                        <DollarSign className="h-4 w-4 text-[var(--primary)]" />
                        {offer.salaryMin != null && offer.salaryMax != null
                          ? `${offer.salaryMin}–${offer.salaryMax} K€ brut/an`
                          : offer.salaryMin != null
                            ? `À partir de ${offer.salaryMin} K€`
                            : `Jusqu'à ${offer.salaryMax} K€`}
                      </p>
                    ) : (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200" role="status">
                        <DollarSign className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                        Salaire non communiqué
                      </p>
                    )}
                    {salaryVsMarketPct != null && (
                      <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                        {salaryVsMarketPct < -5 ? (
                          <span className="font-medium text-amber-700 dark:text-amber-400">
                            Environ {Math.abs(salaryVsMarketPct)} % sous le marché
                          </span>
                        ) : salaryVsMarketPct > 5 ? (
                          <span className="font-medium text-emerald-700 dark:text-emerald-400">
                            Environ {salaryVsMarketPct} % au-dessus du marché
                          </span>
                        ) : (
                          <span className="text-[var(--muted-foreground)]">
                            Dans la fourchette du marché
                          </span>
                        )}
                        {" "}
                        <Link href="/salaires" className="underline hover:no-underline">
                          (Salary Truth)
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {offer.description && (
              <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
                <CardContent className="p-6 sm:p-8">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                    <FileText className="h-5 w-5 text-[var(--primary)]" />
                    Description du poste
                  </h2>
                  <div
                    className="mt-4 prose prose-[var(--foreground)] max-w-none text-[var(--gray-700)] prose-p:my-2 prose-ul:my-2 prose-li:my-0 whitespace-pre-line"
                    dangerouslySetInnerHTML={{
                      __html: offer.description
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")
                        .replace(/\n/g, "<br/>"),
                    }}
                  />
                </CardContent>
              </Card>
            )}

            {(offer.skillsKeywords?.trim() || offer.benefits?.trim()) && (
              <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
                <CardContent className="p-6 sm:p-8">
                  {offer.skillsKeywords?.trim() && (
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                        <Briefcase className="h-5 w-5 text-[var(--primary)]" />
                        Compétences / mots-clés
                      </h2>
                      <p className="mt-2 text-[var(--gray-700)]">{offer.skillsKeywords.trim()}</p>
                    </div>
                  )}
                  {offer.benefits?.trim() && (
                    <div className={offer.skillsKeywords?.trim() ? "mt-6" : ""}>
                      <h2 className="text-lg font-semibold text-[var(--foreground)]">Avantages</h2>
                      <p className="mt-2 text-[var(--gray-700)]">{offer.benefits.trim()}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <ManagerReviewBlock
              teamMembers={offer.teamMembers ?? []}
              teamTenureSummary={offer.teamTenureSummary ?? null}
              teamLastDeparture={offer.teamLastDeparture ?? null}
              reviewStatsByMemberId={reviewStatsByMemberId}
            />

            <PreHireMissionsBlock
              offerId={offer.id}
              missions={offer.preHireMissions ?? []}
            />

            {otherOffersFromCompany.length > 0 && (
              <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-sm">
                <CardContent className="p-6 sm:p-8">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                    <Building2 className="h-5 w-5 text-[var(--primary)]" />
                    Autres offres de cette entreprise
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {offer.company?.companyName} recrute aussi sur ces postes.
                  </p>
                  <ul className="mt-4 space-y-2" role="list">
                    {otherOffersFromCompany.map((other) => (
                      <li key={other.id}>
                        <Link
                          href={`/offres/${other.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--secondary)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                        >
                          <span className="font-medium text-[var(--foreground)]">{other.title}</span>
                          <span className="flex items-center gap-1 text-sm text-[var(--gray-500)]">
                            {(other.city || other.location) && (
                              <span>{other.city ?? other.location}</span>
                            )}
                            {other.employmentType && (
                              <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]">
                                {EMPLOYMENT_LABELS[other.employmentType] ?? other.employmentType}
                              </span>
                            )}
                            <ChevronRight className="h-4 w-4 text-[var(--primary)]" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {offer.company?.id && (
                    <p className="mt-4">
                      <Link
                        href={`/careers/${offer.company.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded"
                      >
                        Voir toute la vitrine {offer.company.companyName}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            <Card id="postuler" className="card-exsit no-print overflow-hidden border-[var(--primary)]/30 bg-[var(--secondary)]/30 p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-[var(--foreground)]">Postuler à cette offre</h2>
              <p className="mt-2 text-[var(--muted-foreground)]">
                Pour déposer votre candidature, enregistrer l&apos;offre en favori ou accéder à votre espace candidat, connectez-vous ou créez un compte gratuit.
              </p>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Délai de réponse indicatif : le recruteur vous recontactera sous 7 à 10 jours en cas de suite favorable.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild className="gap-2 rounded-full bg-[var(--primary)] shadow-sm hover:bg-[var(--primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2">
                  <Link href={`/login?callbackUrl=${encodeURIComponent(`/dashboard/jobs?offerId=${offer.id}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`)}`}>
                    <LogIn className="h-4 w-4" />
                    Se connecter pour postuler
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full border-[var(--border)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2">
                  <Link href={`/register?role=candidate&callbackUrl=${encodeURIComponent(`/dashboard/jobs?offerId=${offer.id}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`)}`}>
                    Créer un compte candidat
                  </Link>
                </Button>
              </div>
              <p className="mt-4 text-sm text-[var(--muted-foreground)]">
                <CopyOfferLink url={`${SITE_URL}/offres/${offer.id}`} className="text-[var(--primary)]" />
                {" · "}
                <Link href="/offres" className="text-[var(--primary)] hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 rounded">
                  Voir toutes les offres
                </Link>
                {" · "}
                <Link href="/fonctionnalites" className="text-[var(--primary)] hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 rounded">
                  Fonctionnalités
                </Link>
              </p>
            </Card>
          </article>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
