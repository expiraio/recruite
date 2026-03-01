"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, FileText, ChevronLeft } from "lucide-react";

type InvoiceRow = {
  id: string;
  number: string;
  amountCents: number;
  currency: string;
  status: string;
  type: string;
  description: string | null;
  paidAt: string | null;
  createdAt: string;
};

const TYPE_LABELS: Record<string, string> = {
  subscription: "Abonnement",
  bounty: "Bounty",
  scout_payout: "Paiement scout",
  candidate_bonus: "Prime candidat",
  credit: "Crédit",
  other: "Autre",
};

export default function MyInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/me/invoices")
      .then((r) => (r.ok ? r.json() : { invoices: [] }))
      .then((data) => setInvoices(data.invoices ?? []))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          Mes reçus & factures
        </h1>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Reçus des paiements que vous avez perçus (micro-récompenses Talent Broker, commission J+90, prime candidat, etc.).
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
            </div>
          ) : invoices.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              Aucun reçu pour le moment. Les reçus apparaissent ici lorsque vous recevez un paiement (ex. micro-récompense ou commission Talent Broker).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 text-left font-medium text-foreground">N°</th>
                    <th className="pb-2 text-left font-medium text-foreground">Type</th>
                    <th className="pb-2 text-left font-medium text-foreground">Description</th>
                    <th className="pb-2 text-right font-medium text-foreground">Montant</th>
                    <th className="pb-2 text-left font-medium text-foreground">Date</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border/50">
                      <td className="py-2 font-mono text-foreground">{inv.number}</td>
                      <td className="py-2">{TYPE_LABELS[inv.type] ?? inv.type}</td>
                      <td className="py-2 max-w-[200px] truncate" title={inv.description ?? ""}>
                        {inv.description ?? "—"}
                      </td>
                      <td className="py-2 text-right font-medium text-foreground">
                        {(inv.amountCents / 100).toFixed(2)} €
                      </td>
                      <td className="py-2">
                        {(inv.paidAt ? new Date(inv.paidAt) : new Date(inv.createdAt)).toLocaleDateString("fr-FR", {
                          dateStyle: "medium",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-[var(--muted-foreground)]">
        Les factures d&apos;abonnement (recruteurs) sont disponibles sur la page{" "}
        <Link href="/dashboard/plans" className="text-[var(--primary)] hover:underline">
          Plans
        </Link>
        .
      </p>
    </div>
  );
}
