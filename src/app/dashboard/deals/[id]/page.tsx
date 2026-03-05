import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DealDescription } from "@/components/deals/DealDescription";
import { BackLink } from "@/components/dashboard/BackLink";
import { ExternalLink, GraduationCap, Wrench, Heart, Tag, Calendar, Pencil } from "lucide-react";

const CATEGORY_LABELS: Record<string, string> = {
  formation: "Formation",
  outils: "Outils",
  coaching: "Coaching",
  autre: "Autre",
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  formation: GraduationCap,
  outils: Wrench,
  coaching: Heart,
  autre: Tag,
};

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (!role || (role !== "candidate" && role !== "recruiter")) notFound();

  const { id } = await params;
  const deal = await prisma.memberDeal.findFirst({
    where: {
      id,
      active: true,
      status: "approved",
      OR:
        role === "recruiter"
          ? [{ audience: "recruiter" }, { audience: "both" }]
          : [{ audience: "candidate" }, { audience: "both" }],
    } as object,
  });

  if (!deal) notFound();

  const userId = (session?.user as { id?: string })?.id;
  const canEdit = !!userId && (deal as { submittedByUserId?: string }).submittedByUserId === userId;
  const Icon = CATEGORY_ICONS[deal.category] ?? Tag;
  const validUntil = deal.validUntil ? new Date(deal.validUntil) : null;
  const isExpired = validUntil && validUntil < new Date();

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <nav className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
        <Link href="/dashboard" className="transition-colors hover:text-[var(--foreground)]">Dashboard</Link>
        <ChevronDown className="h-4 w-4 -rotate-90 shrink-0" aria-hidden />
        <Link href="/dashboard/deals" className="transition-colors hover:text-[var(--foreground)]">Deals membres</Link>
        <ChevronDown className="h-4 w-4 -rotate-90 shrink-0" aria-hidden />
        <span className="font-medium text-[var(--foreground)] truncate max-w-[200px]">{deal.title}</span>
      </nav>

      <BackLink href="/dashboard/deals" label="Retour aux deals" />

      <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardContent className="p-6 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Icon className="h-7 w-7" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                  {CATEGORY_LABELS[deal.category] ?? deal.category}
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] mt-0.5">
                  {deal.title}
                </h1>
                <p className="text-[var(--gray-600)] font-medium">{deal.partnerName}</p>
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
              <h2 className="text-sm font-semibold text-[var(--foreground)] mb-2">Description</h2>
              <DealDescription content={deal.description} className="whitespace-pre-wrap" />
            </div>
          )}

          {validUntil && (
            <p className={`mt-4 flex items-center gap-2 text-sm ${isExpired ? "text-[var(--destructive)]" : "text-[var(--gray-500)]"}`}>
              <Calendar className="h-4 w-4 shrink-0" />
              {isExpired
                ? "Offre expirée"
                : `Valable jusqu'au ${validUntil.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-4 border-t border-[var(--border)] pt-6">
            <Button asChild size="lg" className="gap-2 rounded-full" disabled={!!isExpired}>
              <a href={deal.url} target="_blank" rel="noopener noreferrer">
                {deal.ctaLabel}
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
            {canEdit && (
              <Button variant="outline" size="lg" asChild className="gap-2 rounded-full">
                <Link href={`/dashboard/deals/${deal.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  Modifier
                </Link>
              </Button>
            )}
            <Button variant="outline" size="lg" asChild className="gap-2 rounded-full">
              <Link href="/dashboard/deals">
                Autres deals
              </Link>
            </Button>
          </div>

          <p className="mt-6 text-xs text-[var(--muted-foreground)]">
            Lien direct vers l&apos;offre partenaire :{" "}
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
    </div>
  );
}
