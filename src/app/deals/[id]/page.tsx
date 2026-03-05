import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MemberDealStatus } from "@prisma/client";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DealDescription } from "@/components/deals/DealDescription";
import { prisma } from "@/lib/prisma";
import { DEAL_CATEGORY_LABELS, DEAL_CATEGORY_ICONS } from "@/lib/deal-constants";
import { ExternalLink, ArrowLeft, Tag, Calendar } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

type Props = { params: Promise<{ id: string }> };

const getCachedDeal = cache(async (id: string) => {
  return prisma.memberDeal.findFirst({
    where: {
      id,
      active: true,
      status: MemberDealStatus.approved,
    },
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const deal = await getCachedDeal(id);
  if (!deal) return { title: "Deal introuvable | CVthèque" };
  const description = deal.description?.replace(/\s+/g, " ").trim().slice(0, 155) ?? "";
  const metaDesc = description.length >= 155 ? description + "…" : description || "Offre partenaire CVthèque.";
  return {
    title: `${deal.title} | Deals | CVthèque`,
    description: metaDesc,
    openGraph: {
      title: `${deal.title} | Deals partenaires`,
      description: metaDesc,
      url: `${SITE_URL}/deals/${id}`,
      type: "website",
      siteName: "CVthèque",
    },
    twitter: { card: "summary_large_image", title: `${deal.title} | CVthèque` },
    alternates: { canonical: `${SITE_URL}/deals/${id}` },
    robots: { index: true, follow: true },
    other: { "geo.region": "FR" },
  };
}

export default async function PublicDealDetailPage({ params }: Props) {
  const { id } = await params;
  const deal = await getCachedDeal(id);
  if (!deal) notFound();

  const Icon = DEAL_CATEGORY_ICONS[deal.category] ?? Tag;
  const validUntil = deal.validUntil ? new Date(deal.validUntil) : null;
  const isExpired = validUntil && validUntil < new Date();

  return (
    <>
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
              <li>
                <Link href="/deals" className="hover:text-[var(--primary)] hover:underline">
                  Deals
                </Link>
              </li>
              <li aria-hidden className="text-[var(--gray-400)]">/</li>
              <li className="max-w-[12rem] truncate font-medium text-[var(--foreground)] sm:max-w-xs" title={deal.title}>
                {deal.title}
              </li>
            </ol>
          </nav>
          <Link
            href="/deals"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--gray-600)] hover:text-[var(--primary)] hover:underline"
            aria-label="Retour à la liste des deals"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux deals
          </Link>

          <article className="space-y-6">
            <Card className="card-exsit overflow-hidden">
              <CardContent className="p-6 lg:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                      <Icon className="h-7 w-7" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                        {DEAL_CATEGORY_LABELS[deal.category] ?? deal.category}
                      </span>
                      <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[var(--foreground)]">
                        {deal.title}
                      </h1>
                      <p className="font-medium text-[var(--gray-600)]">{deal.partnerName}</p>
                    </div>
                  </div>
                  {deal.discountLabel && (
                    <span className="rounded-full bg-[var(--primary)]/15 px-4 py-2 text-sm font-semibold text-[var(--primary)]">
                      {deal.discountLabel}
                    </span>
                  )}
                </div>

                {deal.description && (
                  <div className="mt-6 border-t border-[var(--border)] pt-6">
                    <h2 className="mb-2 text-sm font-semibold text-[var(--foreground)]">Description</h2>
                    <DealDescription content={deal.description} className="whitespace-pre-wrap" />
                  </div>
                )}

                {validUntil && (
                  <p
                    className={`mt-4 flex items-center gap-2 text-sm ${
                      isExpired ? "text-red-600" : "text-[var(--gray-600)]"
                    }`}
                  >
                    <Calendar className="h-4 w-4 shrink-0" />
                    {isExpired
                      ? "Offre expirée"
                      : `Valable jusqu'au ${validUntil.toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}`}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap gap-4 border-t border-[var(--border)] pt-6">
                  <Button asChild size="lg" className="gap-2 rounded-full" disabled={!!isExpired}>
                    <a href={deal.url} target="_blank" rel="noopener noreferrer">
                      {deal.ctaLabel}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button variant="outline" size="lg" asChild className="gap-2 rounded-full">
                    <Link href="/deals">
                      <ArrowLeft className="h-4 w-4" />
                      Autres deals
                    </Link>
                  </Button>
                </div>

                <p className="mt-6 text-xs text-[var(--muted-foreground)]">
                  Lien direct partenaire :{" "}
                  <a
                    href={deal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all font-medium text-[var(--primary)] hover:underline"
                  >
                    {deal.url}
                  </a>
                </p>
              </CardContent>
            </Card>

            <Card className="card-exsit overflow-hidden bg-[var(--secondary)]/30">
              <CardContent className="p-6">
                <p className="text-sm text-[var(--muted-foreground)]">
                  Pour proposer un deal partenaire ou accéder à votre espace membres,{" "}
                  <Link href="/login" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                    connectez-vous
                  </Link>{" "}
                  ou{" "}
                  <Link href="/register" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                    créez un compte gratuit
                  </Link>
                  .
                </p>
              </CardContent>
            </Card>
          </article>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
