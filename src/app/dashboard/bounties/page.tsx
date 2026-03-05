"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Briefcase, DollarSign, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { BackLink } from "@/components/dashboard/BackLink";

type Bounty = {
  id: string;
  title: string;
  description: string | null;
  rewardCents: number;
  escrowStatus: string;
  deadline: string | null;
  jobOfferId: string | null;
  jobOffer: { id: string; title: string; status: string } | null;
  _count: { talentReferrals: number };
};

const ESCROW_LABELS: Record<string, string> = {
  draft: "Brouillon",
  locked: "En escrow",
  released: "Versé",
  refunded: "Remboursé",
};

const ESCROW_STYLE: Record<string, string> = {
  draft: "bg-[var(--gray-200)] text-[var(--gray-700)]",
  locked: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  released: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  refunded: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
};

export default function BountiesPage() {
  const [bounties, setBounties] = useState<Bounty[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recruiters/bounties")
      .then((res) => {
        if (!res.ok) throw new Error("Non autorisé");
        return res.json();
      })
      .then(setBounties)
      .catch(() => setBounties([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement des bounties…</span>
        <div className="h-10 w-36 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-8 w-40 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-4 w-96 max-w-full rounded bg-[var(--muted)]/70 animate-pulse" />
            <div className="h-4 w-56 rounded bg-[var(--muted)]/50 animate-pulse" />
          </div>
          <div className="h-10 w-36 rounded-lg bg-[var(--muted)] animate-pulse" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
              <div className="h-5 w-3/4 rounded bg-[var(--muted)] animate-pulse" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-4 flex flex-wrap gap-2">
                <div className="h-5 w-16 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="h-5 w-20 rounded bg-[var(--muted)]/50 animate-pulse" />
                <div className="h-5 w-24 rounded bg-[var(--muted)]/50 animate-pulse" />
              </div>
              <div className="mt-2 h-3 w-28 rounded bg-[var(--muted)]/40 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      <BackLink href="/dashboard/bounties" label="Retour aux bounties" />
      <PageHeader
        title="Bounties"
        description={
          <>
            Offrez une récompense pour un recrutement prioritaire. Les scouts vous envoient des candidats ; vous payez au succès.
            {bounties.length > 0 && (
              <span className="mt-2 block text-sm text-[var(--gray-500)]">
                {bounties.length} bounty{bounties.length !== 1 ? "s" : ""}
                {bounties.filter((b) => b.escrowStatus === "locked").length > 0 && (
                  <> · {bounties.filter((b) => b.escrowStatus === "locked").length} ouverts</>
                )}
                {" · "}
                {bounties.reduce((s, b) => s + b._count.talentReferrals, 0)} candidature{bounties.reduce((s, b) => s + b._count.talentReferrals, 0) !== 1 ? "s" : ""} scout
              </span>
            )}
          </>
        }
        actions={
          <Link href="/dashboard/bounties/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Créer un bounty
            </Button>
          </Link>
        }
      />

      {bounties.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <Briefcase className="h-6 w-6" />
            </div>
            <p className="mt-4 font-medium text-[var(--foreground)]">Aucun bounty</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Créez un bounty pour récompenser un scout quand il vous envoie un candidat embauché.</p>
            <Link href="/dashboard/bounties/new" className="mt-6">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Créer un bounty
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {bounties.map((b) => (
            <Link key={b.id} href={`/dashboard/bounties/${b.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-1 text-lg">{b.title}</CardTitle>
                  {b.jobOffer && (
                    <p className="text-sm text-[var(--gray-500)]">{b.jobOffer.title}</p>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
                      <DollarSign className="h-4 w-4" />
                      {(b.rewardCents / 100).toFixed(0)} €
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ESCROW_STYLE[b.escrowStatus] ?? "bg-[var(--gray-100)] text-[var(--gray-600)]"}`}>
                      {ESCROW_LABELS[b.escrowStatus] ?? b.escrowStatus}
                    </span>
                    {b.deadline && (
                      <span className="inline-flex items-center gap-1 text-[var(--gray-500)]">
                        <Calendar className="h-4 w-4" />
                        {new Date(b.deadline).toLocaleDateString("fr-FR")}
                      </span>
                    )}
                  </div>
                    <p className="mt-2 text-xs text-[var(--gray-500)]">
                      {b._count.talentReferrals} candidature{b._count.talentReferrals !== 1 ? "s" : ""} scout
                      {b.escrowStatus === "draft" && " · Brouillon"}
                    </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
