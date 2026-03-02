import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { CopyOfferLink } from "@/components/public/CopyOfferLink";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { EMPLOYMENT_LABELS, SENIORITY_LABELS, WORK_MODE_LABELS } from "@/lib/offer-labels";
import {
  Building2,
  MapPin,
  Briefcase,
  LogIn,
  ArrowLeft,
  Users,
  DollarSign,
  FileText,
  Binoculars,
  Code2,
} from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ [key: string]: string | string[] | undefined }> };

const getCachedPublishedOffer = cache(async (id: string) => {
  return prisma.jobOffer.findFirst({
    where: { id, status: "published" },
    include: {
      company: { select: { id: true, companyName: true, companyWebsite: true, description: true, logoUrl: true } },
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: offer.title,
    description: offer.description ?? undefined,
    datePosted: offer.publishedAt ?? undefined,
    employmentType: offer.employmentType ?? undefined,
    hiringOrganization: offer.company
      ? {
          "@type": "Organization",
          name: offer.company.companyName,
          sameAs: offer.company.companyWebsite ?? undefined,
        }
      : undefined,
    jobLocation: (offer.city || offer.location)
      ? { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: offer.city || offer.location || undefined } }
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
          <nav aria-label="Fil d'Ariane" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--gray-600)]">
              <li><Link href="/offres" className="hover:text-[var(--primary)] hover:underline">Offres</Link></li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="font-medium text-[var(--foreground)] truncate max-w-[12rem] sm:max-w-xs" title={offer.title}>{offer.title}</li>
            </ol>
          </nav>
          <Link
            href="/offres"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline"
            aria-label="Retour à la liste des offres"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux offres
          </Link>

          <article className="space-y-6" aria-labelledby="offer-title">
            <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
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
                    {offer.publishedAt && (
                      <p className="mt-1 text-sm text-[var(--gray-500)]">
                        Publiée le {new Date(offer.publishedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </p>
                    )}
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
                    {(offer.salaryMin != null || offer.salaryMax != null) && (
                      <p className="mt-3 flex items-center gap-1.5 text-base font-semibold text-[var(--foreground)]">
                        <DollarSign className="h-4 w-4 text-[var(--primary)]" />
                        {offer.salaryMin != null && offer.salaryMax != null
                          ? `${offer.salaryMin}–${offer.salaryMax} K€ brut/an`
                          : offer.salaryMin != null
                            ? `À partir de ${offer.salaryMin} K€`
                            : `Jusqu'à ${offer.salaryMax} K€`}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {offer.description && (
              <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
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
              <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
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

            {offer.teamMembers && offer.teamMembers.length > 0 && (
              <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
                <CardContent className="p-6 sm:p-8">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                    <Users className="h-5 w-5 text-[var(--primary)]" />
                    Équipe
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {offer.teamMembers.map((m: { id: string; name: string | null; role: string; bio: string | null; photoUrl: string | null; isManager: boolean }) => (
                      <li key={m.id} className="flex gap-3">
                        {m.photoUrl ? (
                          <Image
                            src={m.photoUrl}
                            alt=""
                            width={40}
                            height={40}
                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-sm font-medium text-[var(--muted-foreground)]">
                            {(m.name || "?").charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-[var(--foreground)]">
                            {m.name}
                            {m.isManager && (
                              <span className="ml-1.5 text-xs font-normal text-[var(--gray-500)]">(Manager)</span>
                            )}
                          </p>
                          <p className="text-sm text-[var(--gray-600)]">{m.role}</p>
                          {m.bio && <p className="mt-0.5 text-sm text-[var(--gray-500)]">{m.bio}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {offer.preHireMissions && offer.preHireMissions.length > 0 && (
              <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
                <CardContent className="p-6 sm:p-8">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
                    <Code2 className="h-5 w-5 text-[var(--primary)]" />
                    Mini-missions Pre-Hire
                  </h2>
                  <p className="mt-1 text-sm text-[var(--gray-600)]">
                    Réalisez une mini-mission rémunérée pour candidater à ce poste.
                  </p>
                  <ul className="mt-4 space-y-3">
                    {offer.preHireMissions.map((mission: { id: string; title: string; description: string; estimatedHours: number; rewardCents: number; deadline: Date }) => (
                      <li key={mission.id} className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/10 p-4">
                        <p className="font-medium text-[var(--foreground)]">{mission.title}</p>
                        <p className="mt-1 text-sm text-[var(--gray-600)] line-clamp-2">{mission.description}</p>
                        <p className="mt-2 text-xs text-[var(--gray-500)]">
                          Durée : {mission.estimatedHours} h · Rémunération : {(mission.rewardCents / 100).toFixed(0)} € · Date limite : {new Date(mission.deadline).toLocaleDateString("fr-FR")}
                        </p>
                        <p className="mt-2 text-xs text-[var(--primary)]">
                          <Link href={`/login?callbackUrl=${encodeURIComponent(`/offres/${offer.id}`)}`} className="hover:underline">
                            Connectez-vous ou créez un compte
                          </Link>
                          {" "}pour participer aux missions.
                        </p>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <Card id="postuler" className="overflow-hidden rounded-2xl border-2 border-[var(--primary)]/30 bg-[var(--secondary)]/30 p-6 shadow-[var(--shadow-sm)] sm:p-8">
              <h2 className="text-lg font-semibold text-[var(--foreground)]">Postuler à cette offre</h2>
              <p className="mt-2 text-[var(--muted-foreground)]">
                Pour déposer votre candidature, enregistrer l&apos;offre en favori ou accéder à votre espace candidat, connectez-vous ou créez un compte gratuit.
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
