"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Code2, Euro, CheckCircle, Clock } from "lucide-react";

type Item = {
  id: string;
  status: string;
  paidAt: string | null;
  createdAt: string;
  recruiterFeedback: string | null;
  mission: { id: string; title: string; rewardCents: number; deadline: string; jobOfferId: string };
  jobOffer: { id: string; title: string };
};

const STATUS_LABELS: Record<string, string> = {
  submitted: "Soumis",
  reviewed: "En cours d'examen",
  paid: "Payé",
};

export function PreHireSubmissionsBlock({ className = "" }: { className?: string }) {
  const [list, setList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/candidates/pre-hire-submissions")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card className={`rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] overflow-hidden ${className}`} role="status" aria-live="polite">
        <CardContent className="pt-6">
          <span className="sr-only">Chargement des mini-missions Pre-Hire…</span>
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-5 w-40 rounded bg-[var(--muted)] animate-pulse" />
          </div>
          <div className="mt-2 h-4 w-64 rounded bg-[var(--muted)]/70 animate-pulse" />
          <ul className="mt-4 space-y-3" aria-hidden>
            {[1, 2, 3].map((i) => (
              <li key={i} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-3 py-2">
                <div className="h-4 w-3/4 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="mt-1 h-3 w-1/2 rounded bg-[var(--muted)]/50 animate-pulse" />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    );
  }

  if (list.length === 0) {
    return (
      <Card className={`rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] overflow-hidden ${className}`}>
        <CardContent className="pt-6">
          <h2 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
            <Code2 className="h-5 w-5 text-[var(--primary)]" />
            Mes mini-missions Pre-Hire
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Rémunérations des mini-missions réalisées pour candidater.
          </p>
          <p className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-3 py-4 text-sm text-[var(--muted-foreground)]">
            Aucune mini-mission pour le moment. Consultez les offres qui proposent des missions Pre-Hire pour en réaliser.
          </p>
          <Link
            href="/offres"
            className="mt-3 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
          >
            Voir les offres avec mini-missions →
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] overflow-hidden ${className}`}>
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
          <Code2 className="h-5 w-5 text-[var(--primary)]" />
          Mes mini-missions Pre-Hire
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Rémunérations des mini-missions réalisées pour candidater.
        </p>
        <ul className="mt-4 space-y-3">
          {list.map((item) => (
            <li key={item.id} className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    href={`/offres/${item.jobOffer.id}`}
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    {item.jobOffer.title}
                  </Link>
                  <span className="mx-2 text-[var(--muted-foreground)]">·</span>
                  <span className="text-sm text-[var(--foreground)]">{item.mission.title}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="flex items-center gap-1 text-[var(--primary)]">
                    <Euro className="h-3.5 w-3.5" />
                    {(item.mission.rewardCents / 100).toFixed(0)} €
                  </span>
                  {item.status === "paid" && item.paidAt ? (
                    <span className="flex items-center gap-1 text-[var(--status-success)]">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Versé le {new Date(item.paidAt).toLocaleDateString("fr-FR")}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
                      <Clock className="h-3.5 w-3.5" />
                      {STATUS_LABELS[item.status] ?? item.status}
                    </span>
                  )}
                </div>
              </div>
              {item.recruiterFeedback && (
                <p className="mt-1.5 text-xs text-[var(--muted-foreground)] line-clamp-2">
                  {item.recruiterFeedback}
                </p>
              )}
            </li>
          ))}
        </ul>
        <Link
          href="/offres"
          className="mt-3 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
        >
          Voir les offres avec mini-missions →
        </Link>
      </CardContent>
    </Card>
  );
}
