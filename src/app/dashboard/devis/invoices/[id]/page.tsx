"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, FileText, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/dashboard/BackLink";
import { formatDevisCurrency, INVOICE_STATUS_LABELS, INVOICE_STATUS_STYLE } from "@/lib/devis-utils";

type LineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  unit?: string;
  discountPercent?: number;
  taxRatePercent?: number;
};

const DEFAULT_UNIT = "u";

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
  lineItems: unknown;
  devis: {
    id: string;
    reference: string;
    clientName: string;
    clientCompany: string | null;
    clientEmail: string | null;
    subject: string | null;
    paymentTerms: string | null;
    clientReference: string | null;
  } | null;
};

export default function DevisInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    params.then((p) => {
      if (cancelled) return;
      setId(p.id);
    });
    return () => { cancelled = true; };
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/recruiters/devis/invoices/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then(setInvoice)
      .catch(() => setInvoice(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading || !id) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6" role="status" aria-live="polite">
        <span className="sr-only">Chargement de la facture…</span>
        <div className="h-5 w-48 rounded bg-[var(--muted)] animate-pulse" />
        <div className="h-10 w-32 rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 animate-pulse" />
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <div className="h-3 w-24 rounded bg-[var(--muted)] animate-pulse" />
                <div className="h-6 w-48 rounded bg-[var(--muted)] animate-pulse" />
                <div className="h-4 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="mt-3 h-6 w-20 rounded-full bg-[var(--muted)] animate-pulse" />
              </div>
            </div>
            <div className="mt-6 border-t border-[var(--border)] pt-6">
              <div className="h-4 w-full rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-2 h-4 w-3/4 rounded bg-[var(--muted)]/50 animate-pulse" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[var(--muted)]/50 animate-pulse" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <BackLink href="/dashboard/devis/invoices" label="Retour aux factures" />
        <Card className="mt-6 rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Facture introuvable</h2>
            <p className="mt-2 text-sm text-[var(--gray-600)]">Cette facture n’existe pas ou vous n’y avez pas accès.</p>
            <BackLink href="/dashboard/devis/invoices" label="Retour aux factures" className="mt-6 inline-block" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const lines = Array.isArray(invoice.lineItems) ? (invoice.lineItems as LineItem[]) : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard/devis/invoices" label="Retour aux factures" />

      <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--gray-500)]">
                {invoice.number}
              </p>
              <h1 className="mt-1 text-xl font-bold text-[var(--foreground)] sm:text-2xl">
                {invoice.devis?.clientName ?? "—"}
              </h1>
              {invoice.devis?.clientCompany && (
                <p className="mt-0.5 text-[var(--gray-600)]">{invoice.devis.clientCompany}</p>
              )}
              <div className="mt-3">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${INVOICE_STATUS_STYLE[invoice.status] ?? ""}`}>
                  {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-[var(--foreground)]">
                {formatDevisCurrency(invoice.totalCents, invoice.currency)}
              </p>
              <p className="text-sm text-[var(--gray-500)]">TTC</p>
              {invoice.dueAt && (
                <p className="mt-2 text-sm text-[var(--gray-600)]">
                  Échéance : {new Date(invoice.dueAt).toLocaleDateString("fr-FR")}
                </p>
              )}
              {invoice.devis && (
                <Link
                  href={`/dashboard/devis/${invoice.devis.id}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Devis {invoice.devis.reference}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-[var(--gray-500)]" />
            Détails
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <p><span className="font-medium text-[var(--gray-500)]">Créée le :</span> {new Date(invoice.createdAt).toLocaleString("fr-FR")}</p>
          {invoice.devis?.clientEmail && <p><span className="font-medium text-[var(--gray-500)]">Email :</span> {invoice.devis.clientEmail}</p>}
          {invoice.devis?.subject && <p><span className="font-medium text-[var(--gray-500)]">Objet :</span> {invoice.devis.subject}</p>}
          {invoice.devis?.paymentTerms && <p><span className="font-medium text-[var(--gray-500)]">Conditions :</span> {invoice.devis.paymentTerms}</p>}
          {invoice.devis?.clientReference && <p><span className="font-medium text-[var(--gray-500)]">Réf. client :</span> {invoice.devis.clientReference}</p>}
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Lignes</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 sm:p-6">
          <table className="w-full min-w-[400px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--gray-50)]/80 text-left text-[var(--gray-600)] dark:bg-[var(--gray-900)]/50">
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Unité</th>
                <th className="px-4 py-3 text-right font-medium">Qté</th>
                <th className="px-4 py-3 text-right font-medium">Prix unit.</th>
                <th className="px-4 py-3 text-right font-medium">TVA %</th>
                <th className="px-4 py-3 text-right font-medium">Total TTC</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((li, i) => {
                const htLine = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
                const tvaLine = htLine * ((li.taxRatePercent ?? 20) / 100);
                const ttcLine = Math.round(htLine + tvaLine);
                return (
                  <tr key={i} className={`border-b border-[var(--gray-100)] ${i % 2 === 1 ? "bg-[var(--gray-50)]/30" : ""}`}>
                    <td className="px-4 py-3">{li.description}</td>
                    <td className="px-4 py-3">{li.unit ?? DEFAULT_UNIT}</td>
                    <td className="px-4 py-3 text-right">{Number(li.quantity)}</td>
                    <td className="px-4 py-3 text-right">{formatDevisCurrency(li.unitPriceCents, invoice.currency)}</td>
                    <td className="px-4 py-3 text-right">{li.taxRatePercent ?? 20} %</td>
                    <td className="px-4 py-3 text-right">{formatDevisCurrency(ttcLine, invoice.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="border-t border-[var(--gray-200)] bg-[var(--primary)]/5 px-4 py-4 sm:px-6">
            <div className="text-right text-sm space-y-0.5">
              <p className="text-[var(--gray-600)]">Total HT : {formatDevisCurrency(invoice.totalHtCents, invoice.currency)}</p>
              <p className="text-[var(--gray-600)]">TVA : {formatDevisCurrency(invoice.totalTvaCents, invoice.currency)}</p>
              <p className="text-base font-semibold text-[var(--foreground)]">Total TTC : {formatDevisCurrency(invoice.totalCents, invoice.currency)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
