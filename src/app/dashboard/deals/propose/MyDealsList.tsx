"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Clock, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

type MyDeal = {
  id: string;
  title: string;
  partnerName: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

export function MyDealsList() {
  const [deals, setDeals] = useState<MyDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/deals?mine=1")
      .then((r) => r.json())
      .then((data) => setDeals(data.deals ?? []))
      .catch(() => setDeals([]))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer cette proposition ?")) return;
    setDeletingId(id);
    fetch(`/api/deals/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          toast.error(data.error);
          return;
        }
        toast.success("Proposition supprimée.");
        setDeals((prev) => prev.filter((d) => d.id !== id));
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."))
      .finally(() => setDeletingId(null));
  };

  if (loading) {
    return (
      <Card className="mt-8">
        <CardContent className="pt-6">
          <div className="mb-4 h-6 w-44 rounded bg-[var(--muted)] animate-pulse" />
          <ul className="space-y-3" role="list" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="h-4 w-48 rounded bg-[var(--muted)] animate-pulse" />
                  <div className="h-3 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-20 rounded-full bg-[var(--muted)]/70 animate-pulse" />
                  <div className="h-8 w-8 rounded bg-[var(--muted)]/50 animate-pulse" />
                  <div className="h-8 w-8 rounded bg-[var(--muted)]/50 animate-pulse" />
                </div>
              </li>
            ))}
          </ul>
          <span className="sr-only" role="status" aria-live="polite">Chargement de vos propositions…</span>
        </CardContent>
      </Card>
    );
  }

  if (deals.length === 0) return null;

  return (
    <Card className="mt-8">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Vos propositions</h2>
        <ul className="space-y-3">
          {deals.map((deal) => {
            const statusLabel =
              deal.status === "pending"
                ? "En attente"
                : deal.status === "approved"
                  ? "Approuvé"
                  : "Refusé";
            const StatusIcon =
              deal.status === "pending"
                ? Clock
                : deal.status === "approved"
                  ? CheckCircle
                  : XCircle;
            return (
              <li
                key={deal.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[var(--foreground)] truncate">{deal.title}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">{deal.partnerName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      deal.status === "pending"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : deal.status === "approved"
                          ? "bg-green-500/15 text-green-700 dark:text-green-400"
                          : "bg-red-500/15 text-red-700 dark:text-red-400"
                    }`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {statusLabel}
                  </span>
                  <Button variant="outline" size="sm" asChild className="gap-1.5">
                    <Link href={`/dashboard/deals/${deal.id}/edit`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Link>
                  </Button>
                  {deal.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDelete(deal.id)}
                      disabled={deletingId === deal.id}
                    >
                      {deletingId === deal.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Supprimer
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
