"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Briefcase, DollarSign, Loader2, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Bounties</h1>
          <p className="mt-1 text-[var(--gray-600)]">Publiez des récompenses pour des recrutements urgents. Les scouts soumettent des candidats.</p>
        </div>
        <Link href="/dashboard/bounties/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Créer un bounty
          </Button>
        </Link>
      </div>

      {bounties.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Briefcase className="h-12 w-12 text-[var(--gray-400)]" />
            <p className="mt-4 font-medium text-[var(--foreground)]">Aucun bounty</p>
            <p className="mt-1 text-sm text-[var(--gray-500)]">Créez un bounty pour attirer des scouts sur un poste prioritaire.</p>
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
                  <p className="mt-2 text-xs text-[var(--gray-500)]">{b._count.talentReferrals} candidature(s) scout</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
