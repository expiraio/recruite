"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tag, ExternalLink, Calendar, CalendarX, Search as SearchIcon, Users } from "lucide-react";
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
  const [error, setError] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "formation" | "outils" | "coaching" | "autre">("all");
  const [audienceFilter, setAudienceFilter] = useState<"all" | "candidate" | "recruiter" | "both">("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/deals")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setDeals(data.deals ?? []))
      .catch(() => { setDeals([]); setError(true); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let result = deals;
    if (categoryFilter !== "all") result = result.filter((d) => d.category === categoryFilter);
    if (audienceFilter !== "all") result = result.filter((d) => d.audience === audienceFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.partnerName.toLowerCase().includes(q) ||
          (d.description && d.description.toLowerCase().includes(q))
      );
    }
    return result;
  }, [deals, categoryFilter, audienceFilter, searchQuery]);

  const categories = useMemo(() => Array.from(new Set(deals.map((d) => d.category))), [deals]);
  const hasFilters = categoryFilter !== "all" || audienceFilter !== "all" || searchQuery.trim() !== "";

  return (
    <div className="space-y-6">
      {(categories.length > 0 || hasFilters) && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden />
              <input
                type="search"
                placeholder="Rechercher un deal…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Rechercher dans les deals"
              />
            </div>
            <span className="text-sm text-[var(--muted-foreground)]">
              {filtered.length} offre{filtered.length !== 1 ? "s" : ""}
              {hasFilters && deals.length !== filtered.length && ` sur ${deals.length}`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">Catégorie</span>
            <Button
              variant={categoryFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter("all")}
              className="rounded-full"
            >
              Tous
            </Button>
            {categories.map((cat) => {
              const Icon = DEAL_CATEGORY_ICONS[cat] ?? Tag;
              return (
                <Button
                  key={cat}
                  variant={categoryFilter === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategoryFilter(cat as typeof categoryFilter)}
                  className="gap-1.5 rounded-full"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {DEAL_CATEGORY_LABELS[cat] ?? cat}
                </Button>
              );
            })}
            <span className="ml-2 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] sm:ml-4">Public</span>
            <Button
              variant={audienceFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setAudienceFilter("all")}
              className="rounded-full gap-1"
            >
              <Users className="h-3.5 w-3.5" />
              Tous
            </Button>
            <Button
              variant={audienceFilter === "candidate" ? "default" : "outline"}
              size="sm"
              onClick={() => setAudienceFilter("candidate")}
              className="rounded-full"
            >
              Candidats
            </Button>
            <Button
              variant={audienceFilter === "recruiter" ? "default" : "outline"}
              size="sm"
              onClick={() => setAudienceFilter("recruiter")}
              className="rounded-full"
            >
              Recruteurs
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-live="polite">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="card-exsit overflow-hidden animate-pulse">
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
          <span className="sr-only">Chargement des deals…</span>
        </div>
      ) : error ? (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="font-medium text-[var(--foreground)]">Impossible de charger les deals.</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Réessayez plus tard.</p>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center p-8 sm:py-12">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]">
              <Tag className="h-7 w-7" aria-hidden />
            </div>
            <p className="mt-4 font-medium text-[var(--foreground)]">
              {deals.length === 0 ? "Aucun deal disponible pour le moment." : "Aucun deal ne correspond à vos critères."}
            </p>
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4 rounded-full"
                onClick={() => { setCategoryFilter("all"); setAudienceFilter("all"); setSearchQuery(""); }}
              >
                Réinitialiser les filtres
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const Icon = DEAL_CATEGORY_ICONS[deal.category] ?? Tag;
            const validText = formatValidUntil(deal.validUntil);
            const isExpired = deal.validUntil && new Date(deal.validUntil) < new Date();
            return (
              <Link
                key={deal.id}
                href={`/deals/${deal.id}`}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-2xl transition-transform duration-200 hover:-translate-y-0.5"
              >
                <Card
                  className={`card-exsit flex h-full flex-col overflow-hidden transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] ${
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
                          isExpired ? "text-[var(--destructive)]" : "text-[var(--muted-foreground)]"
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

      <Card className="card-exsit overflow-hidden border-[var(--primary)]/20">
        <CardContent className="p-6">
          <p className="text-sm text-[var(--muted-foreground)]">
            Ces offres sont indicatives. Les conditions exactes et la disponibilité dépendent des partenaires. Pour proposer un deal,{" "}
            <Link href="/login?callbackUrl=/dashboard/deals/propose" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              connectez-vous
            </Link>{" "}
            et accédez à l’espace membres.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
