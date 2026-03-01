"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tag, ExternalLink, Calendar, CalendarX } from "lucide-react";
import { DealDescription } from "@/components/deals/DealDescription";
import { DEAL_CATEGORY_LABELS, DEAL_CATEGORY_ICONS, DEAL_AUDIENCE_LABELS } from "@/lib/deal-constants";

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

const AUDIENCE_LABELS = DEAL_AUDIENCE_LABELS;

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

export function PublicDealsList() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "formation" | "outils" | "coaching" | "autre">("all");

  useEffect(() => {
    fetch("/api/deals")
      .then((r) => r.json())
      .then((data) => setDeals(data.deals ?? []))
      .catch(() => setDeals([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "all" ? deals : deals.filter((d) => d.category === filter);
  const categories = Array.from(new Set(deals.map((d) => d.category)));

  return (
    <div className="space-y-6">
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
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
                className="gap-1.5"
              >
                <Icon className="h-3.5 w-3.5" />
                {DEAL_CATEGORY_LABELS[cat] ?? cat}
              </Button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden rounded-2xl border-[var(--card-border)] animate-pulse">
              <CardContent className="flex flex-1 flex-col p-6">
                <div className="h-5 w-24 rounded bg-[var(--muted)]" />
                <div className="mt-2 h-4 w-16 rounded bg-[var(--muted)]/70" />
                <div className="mt-3 h-6 w-3/4 rounded bg-[var(--muted)]" />
                <div className="mt-1 h-4 w-1/2 rounded bg-[var(--muted)]/70" />
                <div className="mt-3 space-y-2">
                  <div className="h-3 w-full rounded bg-[var(--muted)]/70" />
                  <div className="h-3 w-full rounded bg-[var(--muted)]/70" />
                  <div className="h-3 w-2/3 rounded bg-[var(--muted)]/70" />
                </div>
                <div className="mt-4 h-4 w-28 rounded bg-[var(--muted)]/70" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)]">
          <CardContent className="p-8">
            <p className="text-[var(--muted-foreground)]">
              {deals.length === 0 ? "Aucun deal disponible pour le moment." : "Aucun deal dans cette catégorie."}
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
              <Link key={deal.id} href={`/deals/${deal.id}`}>
                <Card
                  className={`flex h-full flex-col overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm transition-shadow hover:shadow-md ${
                    isExpired ? "opacity-75" : ""
                  }`}
                >
                  <CardContent className="flex flex-1 flex-col p-6">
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
                    <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {AUDIENCE_LABELS[deal.audience] ?? deal.audience}
                    </span>
                    <h2 className="mt-2 text-lg font-semibold text-[var(--foreground)]">{deal.title}</h2>
                    <p className="mt-1 text-sm text-[var(--gray-600)]">{deal.partnerName}</p>
                    <div className="mt-3 flex-1 line-clamp-3">
                      <DealDescription content={deal.description} compact />
                    </div>
                    {validText && (
                      <p
                        className={`mt-2 flex items-center gap-1.5 text-xs ${
                          isExpired ? "text-red-600" : "text-[var(--muted-foreground)]"
                        }`}
                      >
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

      <Card className="overflow-hidden rounded-2xl border-[var(--primary)]/20 border-2">
        <CardContent className="p-6">
          <p className="text-sm text-[var(--gray-600)]">
            Ces offres sont indicatives. Les conditions exactes et la disponibilité dépendent des partenaires. Pour proposer un deal,{" "}
            <Link href="/login?callbackUrl=/dashboard/deals/propose" className="font-medium text-[var(--primary)] hover:underline">
              connectez-vous
            </Link>{" "}
            et accédez à l’espace membres.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
