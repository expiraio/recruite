"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tag, ExternalLink, Calendar, CalendarX } from "lucide-react";
import { DealDescription } from "@/components/deals/DealDescription";
import { DEAL_CATEGORY_LABELS, DEAL_CATEGORY_ICONS } from "@/lib/deal-constants";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

type Deal = {
  id: string;
  title: string;
  partnerName: string;
  description: string;
  category: string;
  audience: string;
  discountLabel: string | null;
  ctaLabel: string;
  url: string;
  validUntil: string | null;
  displayOrder: number;
};

function formatValidUntil(validUntil: string | null): string | null {
  if (!validUntil) return null;
  const d = new Date(validUntil);
  const now = new Date();
  if (d < now) return "Expiré";
  const days = Math.ceil((d.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 7) return `Plus que ${days} jour${days > 1 ? "s" : ""}`;
  if (days <= 30) return `Valable ${days} jours`;
  return `Valable jusqu'au ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}`;
}

export default function DealsPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string })?.role ?? "candidate";
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "formation" | "outils" | "coaching" | "autre">("all");

  useEffect(() => {
    const audience = role === "recruiter" ? "recruiter" : "candidate";
    fetch(`/api/deals?audience=${audience}`)
      .then((r) => r.json())
      .then((data) => setDeals(data.deals ?? []))
      .catch(() => setDeals([]))
      .finally(() => setLoading(false));
  }, [role]);

  const filtered = filter === "all" ? deals : deals.filter((d) => d.category === filter);
  const categories = Array.from(new Set(deals.map((d) => d.category)));

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        title="Deals exclusifs membres"
        description="Avantages et réductions négociés pour les candidats et recruteurs de la plateforme."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-xl">
              <Link href="/deals" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                Voir la page publique des deals
              </Link>
            </Button>
            <Button variant="default" size="sm" asChild className="gap-1.5 rounded-xl">
              <Link href="/dashboard/deals/propose">Proposer un deal</Link>
            </Button>
          </div>
        }
      />

      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Catégorie</span>
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
            className="rounded-full"
          >
            Tous
          </Button>
          {categories.map((cat) => {
            const Icon = DEAL_CATEGORY_ICONS[cat] ?? Tag;
            return (
              <Button
                key={cat}
                variant={filter === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(cat as typeof filter)}
                className="gap-1.5 rounded-full"
              >
                <Icon className="h-3.5 w-3.5" />
                {DEAL_CATEGORY_LABELS[cat] ?? cat}
              </Button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-live="polite">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-24 rounded bg-[var(--muted)] animate-pulse" />
                <div className="h-6 w-16 rounded-full bg-[var(--muted)]/70 animate-pulse" />
              </div>
              <div className="mt-3 h-5 w-3/4 rounded bg-[var(--muted)] animate-pulse" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-3 h-12 w-full rounded bg-[var(--muted)]/50 animate-pulse" />
              <div className="mt-2 h-3 w-28 rounded bg-[var(--muted)]/40 animate-pulse" />
              <div className="mt-4 h-4 w-24 rounded bg-[var(--muted)]/50 animate-pulse" />
            </div>
          ))}
          <span className="sr-only">Chargement des deals…</span>
        </div>
      ) : filtered.length === 0 ? (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center px-6 py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <Tag className="h-10 w-10" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">
              {deals.length === 0 ? "Aucun deal disponible" : "Aucun deal dans cette catégorie"}
            </h2>
            <p className="mt-2 max-w-md text-center text-sm text-[var(--muted-foreground)]">
              {deals.length === 0 ? "Les offres partenaires apparaîtront ici une fois publiées." : "Modifiez le filtre pour afficher plus de résultats."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const Icon = DEAL_CATEGORY_ICONS[deal.category] ?? Tag;
            const validText = formatValidUntil(deal.validUntil);
            const isExpired = deal.validUntil && new Date(deal.validUntil) < new Date();
            return (
              <Link key={deal.id} href={`/dashboard/deals/${deal.id}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl transition-transform duration-200 hover:-translate-y-0.5">
                <Card className={`card-exsit h-full overflow-hidden transition-all duration-200 hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] ${isExpired ? "opacity-75" : ""}`}>
                  <CardContent className="p-5 flex flex-col flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[var(--primary)]">
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          {DEAL_CATEGORY_LABELS[deal.category] ?? deal.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isExpired && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                            <CalendarX className="h-3 w-3" />
                            Expiré
                          </span>
                        )}
                        {deal.discountLabel && (
                          <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
                            {deal.discountLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[var(--foreground)]">{deal.title}</h2>
                    <p className="mt-1 text-sm text-[var(--gray-500)]">{deal.partnerName}</p>
                    <div className="mt-3 flex-1 line-clamp-3">
                      <DealDescription content={deal.description} compact />
                    </div>
                    {validText && (
                      <p className={`mt-2 flex items-center gap-1.5 text-xs ${isExpired ? "text-[var(--destructive)]" : "text-[var(--gray-500)]"}`}>
                        <Calendar className="h-3.5 w-3.5" />
                        {validText}
                      </p>
                    )}
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--primary)]">
                      {deal.ctaLabel}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <Card className="card-exsit overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <p className="text-sm text-[var(--gray-500)]">
            Ces offres sont indicatives. Les conditions exactes et la disponibilité dépendent des partenaires. De nouveaux deals sont ajoutés régulièrement.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
