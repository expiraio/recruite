"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, FileText, Download, Wallet, Receipt, ExternalLink } from "lucide-react";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { formatDevisCurrency, INVOICE_STATUS_LABELS, INVOICE_STATUS_STYLE } from "@/lib/devis-utils";

type DevisInvoiceItem = {
  id: string;
  number: string;
  totalCents: number;
  currency: string;
  status: string;
  dueAt: string | null;
  createdAt: string;
  devis: { id: string; reference: string; clientName: string } | null;
};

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

type Summary = { totalAmountCents: number; totalCount: number };

const TYPE_LABELS: Record<string, string> = {
  subscription: "Abonnement",
  bounty: "Bounty",
  scout_payout: "Paiement scout",
  candidate_bonus: "Prime candidat",
  credit: "Crédit",
  other: "Autre",
};

const STATUS_LABELS: Record<string, string> = {
  paid: "Payé",
  sent: "Envoyé",
};

function formatCents(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`;
}

function exportToCsv(invoices: InvoiceRow[]) {
  const headers = ["N°", "Type", "Description", "Montant (€)", "Date", "Statut"];
  const rows = invoices.map((inv) => [
    inv.number,
    TYPE_LABELS[inv.type] ?? inv.type,
    (inv.description ?? "").replace(/"/g, '""'),
    (inv.amountCents / 100).toFixed(2),
    (inv.paidAt ? new Date(inv.paidAt) : new Date(inv.createdAt)).toLocaleDateString("fr-FR"),
    STATUS_LABELS[inv.status] ?? inv.status,
  ]);
  const csv = [headers.join(";"), ...rows.map((r) => r.map((c) => `"${c}"`).join(";"))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mes-recus-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2];

export default function MyInvoicesPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string })?.role ?? "candidate";
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [yearFilter, setYearFilter] = useState<string>("");

  const [devisInvoices, setDevisInvoices] = useState<DevisInvoiceItem[]>([]);
  const [devisInvoicesTotal, setDevisInvoicesTotal] = useState(0);
  const [devisInvoicesLoading, setDevisInvoicesLoading] = useState(false);

  useEffect(() => {
    if (role !== "recruiter") return;
    setDevisInvoicesLoading(true);
    fetch("/api/recruiters/devis/invoices?page=1&pageSize=20")
      .then((r) => (r.ok ? r.json() : { items: [], total: 0 }))
      .then((data: { items?: DevisInvoiceItem[]; total?: number }) => {
        setDevisInvoices(data.items ?? []);
        setDevisInvoicesTotal(data.total ?? 0);
      })
      .catch(() => {
        setDevisInvoices([]);
        setDevisInvoicesTotal(0);
      })
      .finally(() => setDevisInvoicesLoading(false));
  }, [role]);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (typeFilter) params.set("type", typeFilter);
    if (yearFilter) params.set("year", yearFilter);
    fetch(`/api/me/invoices?${params}`)
      .then((r) => (r.ok ? r.json() : { invoices: [], summary: { totalAmountCents: 0, totalCount: 0 } }))
      .then((data) => {
        setInvoices(data.invoices ?? []);
        setSummary(data.summary ?? null);
      })
      .catch(() => {
        setInvoices([]);
        setSummary(null);
      })
      .finally(() => setLoading(false));
  }, [typeFilter, yearFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        title="Mes reçus & factures"
        description={
          <>
            Reçus des paiements que vous avez perçus (micro-récompenses Talent Broker, commission J+90, prime candidat, etc.).
            {role === "recruiter" && " Les factures issues de vos devis acceptés sont listées ci-dessous."}
          </>
        }
      />

      {role === "recruiter" && (
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[var(--primary)]" />
                Factures devis
              </h2>
              <Link
                href="/dashboard/devis/invoices"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
              >
                Voir toutes les factures devis
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Factures créées à partir des devis acceptés (module Devis).
            </p>
            {devisInvoicesLoading ? (
              <div className="mt-4 flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
              </div>
            ) : devisInvoices.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
                <p className="text-sm text-[var(--muted-foreground)]">Aucune facture devis pour le moment.</p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Créez une facture depuis un devis accepté (bouton « Créer la facture » sur la fiche devis).
                </p>
                <Link href="/dashboard/devis" className="mt-3 inline-flex text-sm font-medium text-[var(--primary)] hover:underline">
                  Aller aux devis →
                </Link>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">N°</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Client / Devis</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Statut</th>
                      <th className="pb-2 text-right font-medium text-[var(--foreground)]">Montant</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Date</th>
                      <th className="pb-2 text-right font-medium text-[var(--foreground)]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-[var(--muted-foreground)]">
                    {devisInvoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-border/50">
                        <td className="py-2 font-mono text-[var(--foreground)]">{inv.number}</td>
                        <td className="py-2">
                          <span className="text-[var(--foreground)]">{inv.devis?.clientName ?? "—"}</span>
                          {inv.devis && (
                            <span className="block text-xs text-[var(--muted-foreground)]">Devis {inv.devis.reference}</span>
                          )}
                        </td>
                        <td className="py-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${INVOICE_STATUS_STYLE[inv.status] ?? ""}`}>
                            {INVOICE_STATUS_LABELS[inv.status] ?? inv.status}
                          </span>
                        </td>
                        <td className="py-2 text-right font-medium text-[var(--foreground)]">
                          {formatDevisCurrency(inv.totalCents, inv.currency)}
                        </td>
                        <td className="py-2">
                          {new Date(inv.createdAt).toLocaleDateString("fr-FR", { dateStyle: "medium" })}
                        </td>
                        <td className="py-2 text-right">
                          <span className="flex items-center justify-end gap-2">
                            {inv.devis && (
                              <a
                                href={`/api/recruiters/devis/${inv.devis.id}/pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline"
                                title="Télécharger le PDF du devis"
                              >
                                <Download className="h-3.5 w-3.5" />
                                PDF
                              </a>
                            )}
                            <Link
                              href={`/dashboard/devis/invoices/${inv.id}`}
                              className="text-[var(--primary)] hover:underline text-sm font-medium"
                            >
                              Voir
                            </Link>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!devisInvoicesLoading && devisInvoicesTotal > devisInvoices.length && (
              <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                {devisInvoices.length} sur {devisInvoicesTotal} factures affichées.{" "}
                <Link href="/dashboard/devis/invoices" className="text-[var(--primary)] hover:underline">
                  Voir tout
                </Link>
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {!loading && summary && summary.totalCount > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                <Wallet className="h-4 w-4" />
                <span className="text-sm">Total (période affichée)</span>
              </div>
              <p className="mt-1 text-2xl font-semibold text-[var(--foreground)]">
                {formatCents(summary.totalAmountCents)}
              </p>
            </CardContent>
          </Card>
          <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                <FileText className="h-4 w-4" />
                <span className="text-sm">Nombre de reçus</span>
              </div>
              <p className="mt-1 text-2xl font-semibold text-[var(--foreground)]">{summary.totalCount}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardContent className="pt-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
            </div>
          ) : invoices.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center">
              <FileText className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
              <p className="mt-3 text-sm font-medium text-[var(--foreground)]">Aucun reçu pour le moment</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Les reçus apparaissent ici lorsque vous recevez un paiement (micro-récompense Talent Broker, commission J+90, prime candidat).
              </p>
              <Link
                href="/dashboard/talent-broker"
                className="mt-4 inline-flex items-center text-sm font-medium text-[var(--primary)] hover:underline"
              >
                Découvrir le Talent Broker pour recommander des candidats →
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Select value={typeFilter || "all"} onValueChange={(v) => setTypeFilter(v === "all" ? "" : v)}>
                  <SelectTrigger className="w-[180px]" size="sm">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les types</SelectItem>
                    {Object.entries(TYPE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={yearFilter || "all"} onValueChange={(v) => setYearFilter(v === "all" ? "" : v)}>
                  <SelectTrigger className="w-[120px]" size="sm">
                    <SelectValue placeholder="Année" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les années</SelectItem>
                    {YEAR_OPTIONS.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => exportToCsv(invoices)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-[var(--foreground)] shadow-xs hover:bg-muted/50"
                >
                  <Download className="h-4 w-4" />
                  Exporter en CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">N°</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Type</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Description</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Statut</th>
                      <th className="pb-2 text-right font-medium text-[var(--foreground)]">Montant</th>
                      <th className="pb-2 text-left font-medium text-[var(--foreground)]">Date</th>
                    </tr>
                  </thead>
                  <tbody className="text-[var(--muted-foreground)]">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-border/50">
                        <td className="py-2 font-mono text-[var(--foreground)]">{inv.number}</td>
                        <td className="py-2">{TYPE_LABELS[inv.type] ?? inv.type}</td>
                        <td className="max-w-[200px] truncate py-2" title={inv.description ?? ""}>
                          {inv.description ?? "—"}
                        </td>
                        <td className="py-2">
                          <span
                            className={
                              inv.status === "paid"
                                ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-400"
                                : "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                            }
                          >
                            {STATUS_LABELS[inv.status] ?? inv.status}
                          </span>
                        </td>
                        <td className="py-2 text-right font-medium text-[var(--foreground)]">
                          {formatCents(inv.amountCents)}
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
              <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                Le téléchargement PDF des reçus sera disponible prochainement.
              </p>
            </>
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
