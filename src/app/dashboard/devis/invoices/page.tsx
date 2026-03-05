"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Receipt, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { formatDevisCurrency, INVOICE_STATUS_LABELS, INVOICE_STATUS_STYLE } from "@/lib/devis-utils";

type Invoice = {
  id: string;
  number: string;
  totalCents: number;
  totalHtCents: number;
  totalTvaCents: number;
  currency: string;
  status: string;
  dueAt: string | null;
  createdAt: string;
  devis: { id: string; reference: string; clientName: string } | null;
};

const PAGE_SIZE = 20;

export default function DevisInvoicesListPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    fetch(`/api/recruiters/devis/invoices?${params}`)
      .then((r) => (r.ok ? r.json() : { items: [], total: 0 }))
      .then((data: { items?: Invoice[]; total?: number } | Invoice[]) => {
        if (Array.isArray(data)) {
          setInvoices(data);
          setTotalItems(data.length);
        } else {
          setInvoices(data.items ?? []);
          setTotalItems(data.total ?? 0);
        }
      })
      .catch(() => {
        setInvoices([]);
        setTotalItems(0);
      })
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis" label="Retour aux devis" />
      <PageHeader
        title="Factures"
        description="Factures issues des devis acceptés."
      />

      {loading ? (
        <div className="space-y-4" role="status" aria-live="polite">
          <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <ul className="divide-y divide-[var(--gray-100)] dark:divide-[var(--gray-800)]">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
                  <div className="min-w-0 space-y-1">
                    <div className="h-4 w-28 rounded bg-[var(--muted)] animate-pulse" />
                    <div className="h-3 w-40 rounded bg-[var(--muted)]/70 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-20 rounded bg-[var(--muted)]/70 animate-pulse" />
                    <div className="h-5 w-16 rounded bg-[var(--muted)]/50 animate-pulse" />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <div className="flex justify-between items-center">
            <div className="h-4 w-32 rounded bg-[var(--muted)]/50 animate-pulse" />
            <div className="flex gap-2">
              <div className="h-9 w-9 rounded-lg bg-[var(--muted)]/50 animate-pulse" />
              <div className="h-9 w-9 rounded-lg bg-[var(--muted)]/50 animate-pulse" />
            </div>
          </div>
          <span className="sr-only">Chargement des factures…</span>
        </div>
      ) : totalItems === 0 ? (
        <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="flex flex-col items-center justify-center px-6 py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <Receipt className="h-10 w-10" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">Aucune facture</h2>
            <p className="mt-2 max-w-sm text-center text-sm text-[var(--muted-foreground)]">
              Les factures sont créées à partir des devis acceptés (bouton « Créer la facture » sur un devis).
            </p>
            <Link href="/dashboard/devis" className="mt-8 inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl">
              <Button variant="outline" size="lg" className="gap-2 rounded-xl">
                Voir les devis
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <ul className="divide-y divide-[var(--gray-100)] dark:divide-[var(--gray-800)]">
          {invoices.map((inv) => (
            <li key={inv.id}>
              <Link
                href={`/dashboard/devis/invoices/${inv.id}`}
                className="flex flex-col gap-2 px-4 py-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-inset hover:bg-[var(--gray-50)] dark:hover:bg-[var(--gray-800)]/50 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-medium text-[var(--primary)]">{inv.number}</p>
                  <p className="mt-0.5 font-medium text-[var(--foreground)]">
                    {inv.devis?.clientName ?? "—"}
                  </p>
                  {inv.devis && (
                    <p className="text-xs text-[var(--gray-500)]">Devis {inv.devis.reference}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${INVOICE_STATUS_STYLE[inv.status] ?? ""}`}>
                    {INVOICE_STATUS_LABELS[inv.status] ?? inv.status}
                  </span>
                  <span className="font-semibold text-[var(--foreground)]">
                    {formatDevisCurrency(inv.totalCents, inv.currency)}
                  </span>
                  <FileText className="h-4 w-4 text-[var(--gray-400)]" />
                </div>
                {(inv.dueAt || inv.createdAt) && (
                  <p className="text-xs text-[var(--gray-500)] sm:col-span-full">
                    {inv.dueAt ? `Échéance : ${new Date(inv.dueAt).toLocaleDateString("fr-FR")}` : ""}
                    {inv.dueAt && inv.createdAt ? " · " : ""}
                    Créée le {new Date(inv.createdAt).toLocaleDateString("fr-FR")}
                  </p>
                )}
              </Link>
            </li>
          ))}
          </ul>
          {totalItems > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gray-100)] px-4 py-3 dark:border-[var(--gray-800)] sm:px-6">
              <p className="text-sm text-[var(--gray-500)]">
                {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalItems)} sur {totalItems}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="gap-1 rounded-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * PAGE_SIZE >= totalItems}
                  className="gap-1 rounded-lg"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
        </>
      )}
    </div>
  );
}
