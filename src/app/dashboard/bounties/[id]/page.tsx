"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="p-6">
        <p className="text-red-600">Bounty introuvable.</p>
        <Link href="/dashboard/bounties" className="mt-4 inline-block text-[var(--primary)] underline">Retour aux bounties</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/bounties" className="rounded-lg p-2 text-[var(--gray-600)] hover:bg-[var(--gray-100)]">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">{bounty.title}</h1>
          {bounty.jobOffer && (
            <p className="text-[var(--gray-600)]">{bounty.jobOffer.title} {bounty.jobOffer.location ? `· ${bounty.jobOffer.location}` : ""}</p>
          )}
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
              <p className="text-sm text-[var(--gray-500)]">Aucune candidature pour le moment.</p>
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
