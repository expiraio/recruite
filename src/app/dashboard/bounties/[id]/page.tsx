"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/dashboard/BackLink";

type BountyDetail = {
  id: string;
  title: string;
  description: string | null;
  rewardCents: number;
  escrowStatus: string;
  deadline: string | null;
  jobOffer: { id: string; title: string; status: string; location: string | null } | null;
  talentReferrals: Array<{
    id: string;
    status: string;
    candidate: { id: string; firstName: string; lastName: string; currentTitle: string | null };
  }>;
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

const STATUS_LABELS: Record<string, string> = {
  pending_consent: "En attente consentement",
  consented: "Consentement reçu",
  submitted: "Soumis",
  interviewed: "Entretien",
  final_interview: "Entretien final",
  offered: "Offre",
  hired: "Embauché",
  paid_partial: "Paiement partiel",
  paid_full: "Payé",
  cancelled: "Annulé",
};

export default function BountyDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [bounty, setBounty] = useState<BountyDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/recruiters/bounties/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then(setBounty)
      .catch(() => setBounty(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement du bounty…</span>
        <div className="h-10 w-36 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-8 w-64 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-4 w-96 max-w-full rounded bg-[var(--muted)]/70 animate-pulse" />
            <div className="flex gap-2">
              <div className="h-5 w-16 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-5 w-24 rounded-full bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-5 w-28 rounded bg-[var(--muted)]/50 animate-pulse" />
            </div>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 overflow-hidden rounded-xl border-[var(--border)]">
            <CardHeader>
              <div className="h-6 w-24 rounded bg-[var(--muted)] animate-pulse" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-4 w-full max-w-xs rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-4 w-full max-w-[200px] rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="h-4 w-40 rounded bg-[var(--muted)]/50 animate-pulse" />
            </CardContent>
          </Card>
          <Card className="overflow-hidden rounded-xl border-[var(--border)]">
            <CardHeader>
              <div className="h-6 w-48 rounded bg-[var(--muted)] animate-pulse" />
            </CardHeader>
            <CardContent className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 rounded-lg border border-[var(--border)]/50 bg-[var(--muted)]/20 animate-pulse" />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <BackLink href="/dashboard/bounties" label="Retour aux bounties" />
        <Card className="mt-6 rounded-xl border-[var(--border)]">
          <CardContent className="py-12 text-center">
            <p className="text-[var(--muted-foreground)]">Bounty introuvable.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
        <BackLink href="/dashboard/bounties" label="Retour aux bounties" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">{bounty.title}</h1>
          {bounty.jobOffer && (
            <p className="text-[var(--gray-600)]">
              {bounty.jobOffer.title}
              {bounty.jobOffer.location ? ` · ${bounty.jobOffer.location}` : ""}
              {" · "}
              <Link href={`/dashboard/offers/${bounty.jobOffer.id}`} className="text-[var(--primary)] hover:underline">
                Voir l&apos;offre
              </Link>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--gray-500)]">
            <span className="font-semibold text-[var(--primary)]">{(bounty.rewardCents / 100).toFixed(0)} €</span>
            <span className={ESCROW_STYLE[bounty.escrowStatus] ? `rounded-full px-2 py-0.5 text-xs font-medium ${ESCROW_STYLE[bounty.escrowStatus]}` : ""}>
              {ESCROW_LABELS[bounty.escrowStatus] ?? bounty.escrowStatus}
            </span>
            {bounty.deadline && (
              <span>Limite : {new Date(bounty.deadline).toLocaleDateString("fr-FR")}</span>
            )}
            <span>{bounty.talentReferrals.length} candidature{bounty.talentReferrals.length !== 1 ? "s" : ""} scout</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Détails</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><span className="font-medium text-[var(--gray-500)]">Récompense :</span> {(bounty.rewardCents / 100).toFixed(0)} €</p>
            <p><span className="font-medium text-[var(--gray-500)]">Statut :</span> {ESCROW_LABELS[bounty.escrowStatus] ?? bounty.escrowStatus}</p>
            {bounty.deadline && <p><span className="font-medium text-[var(--gray-500)]">Date limite :</span> {new Date(bounty.deadline).toLocaleDateString("fr-FR")}</p>}
            {bounty.description && <p className="pt-2 text-[var(--gray-600)]">{bounty.description}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Candidatures scout ({bounty.talentReferrals.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {bounty.talentReferrals.length === 0 ? (
              <p className="text-sm text-[var(--gray-500)]">Aucune candidature scout pour le moment. Partagez ce bounty aux scouts.</p>
            ) : (
              <ul className="space-y-2">
                {bounty.talentReferrals.map((r) => (
                  <li key={r.id} className="flex items-center justify-between rounded-lg border border-[var(--gray-200)] px-3 py-2">
                    <Link href={`/dashboard/candidates/${r.candidate.id}`} className="font-medium text-[var(--primary)] hover:underline">
                      {r.candidate.firstName} {r.candidate.lastName}
                    </Link>
                    <span className="text-xs text-[var(--gray-500)]">{STATUS_LABELS[r.status] ?? r.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
