"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tag, ExternalLink, Loader2, Calendar, CalendarX, ChevronLeft } from "lucide-react";
import { DealDescription } from "@/components/deals/DealDescription";
import { DEAL_CATEGORY_LABELS, DEAL_CATEGORY_ICONS } from "@/lib/deal-constants";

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
    <div className="animate-fade-in">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">Tableau de bord</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">Deals membres</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
        <Tag className="h-7 w-7 text-[var(--primary)]" />
        Deals exclusifs membres
      </h1>
      <p className="mt-1 text-muted-foreground">
        Avantages et réductions négociés pour les candidats et recruteurs de la plateforme.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" asChild className="gap-1.5">
        <Link href="/deals" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5">
          <ExternalLink className="h-3.5 w-3.5" />
          Voir la page publique des deals
        </Link>
      </Button>
      <Button variant="outline" size="sm" asChild className="gap-1.5">
        <Link href="/dashboard/deals/propose">
          Proposer un deal
        </Link>
      </Button>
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
      </div>

      {loading ? (
        <div className="mt-8 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="card-linkedin mt-6">
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              {deals.length === 0 ? "Aucun deal disponible pour le moment." : "Aucun deal dans cette catégorie."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const Icon = DEAL_CATEGORY_ICONS[deal.category] ?? Tag;
            const validText = formatValidUntil(deal.validUntil);
            const isExpired = deal.validUntil && new Date(deal.validUntil) < new Date();
            return (
              <Link key={deal.id} href={`/dashboard/deals/${deal.id}`}>
              <Card className={`card-linkedin flex flex-col h-full transition-shadow hover:shadow-md ${isExpired ? "opacity-75" : ""}`}>
                <CardContent className="pt-6 flex flex-col flex-1">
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
                  <h2 className="mt-2 text-lg font-semibold text-foreground">{deal.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{deal.partnerName}</p>
                  <div className="mt-3 flex-1 line-clamp-3">
                    <DealDescription content={deal.description} compact />
                  </div>
                  {validText && (
                    <p className={`mt-2 flex items-center gap-1.5 text-xs ${isExpired ? "text-destructive" : "text-muted-foreground"}`}>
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

      <Card className="card-linkedin mt-6 border-[var(--primary)]/20">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            Ces offres sont indicatives. Les conditions exactes et la disponibilité dépendent des partenaires. De nouveaux deals sont ajoutés régulièrement.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
