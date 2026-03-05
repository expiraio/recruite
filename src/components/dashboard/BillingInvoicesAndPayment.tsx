"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type InvoiceItem = {
  id: string;
  source?: "stripe" | "platform";
  number: string | null;
  amountPaid: number;
  amountCents?: number;
  created: number;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
  status: string;
  paidAt?: string | null;
  description?: string | null;
};

type PaymentMethod = { brand: string; last4: string } | null;

export function BillingInvoicesAndPayment({
  onOpenPortal,
  isPortalLoading,
}: {
  onOpenPortal?: () => void;
  isPortalLoading?: boolean;
}) {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);

  const openPortal = useCallback(() => {
    if (onOpenPortal) {
      onOpenPortal();
      return;
    }
    setPortalLoading(true);
    fetch("/api/billing/customer-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnUrl: window.location.href }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.url) window.location.href = data.url;
        else {
          toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
          setPortalLoading(false);
        }
      })
      .catch(() => {
        toast.error("Une erreur s'est produite. Réessayez.");
        setPortalLoading(false);
      });
  }, [onOpenPortal]);

  const loadingPortal = isPortalLoading ?? portalLoading;

  useEffect(() => {
    Promise.all([
      fetch("/api/billing/invoices").then(async (r) => {
        if (!r.ok) {
          const data = await r.json().catch(() => ({}));
          toast.error(data.error ?? "Erreur lors du chargement des factures.");
          return { invoices: [] };
        }
        return r.json();
      }),
      fetch("/api/billing/payment-method").then((r) => (r.ok ? r.json() : { paymentMethod: null })),
    ])
      .then(([invRes, pmRes]) => {
        setInvoices(invRes.invoices ?? []);
        setPaymentMethod(pmRes.paymentMethod ?? null);
      })
      .catch(() => {
        toast.error("Une erreur s'est produite. Réessayez.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading && invoices.length === 0 && !paymentMethod) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
        </CardContent>
      </Card>
    );
  }

  const hasAny = invoices.length > 0 || paymentMethod;

  if (!hasAny) return null;

  const brandLabel: Record<string, string> = {
    visa: "Visa",
    mastercard: "Mastercard",
    amex: "American Express",
    card: "Carte",
  };

  return (
    <div className="space-y-4">
      {paymentMethod && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Moyen de paiement</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {brandLabel[paymentMethod.brand] ?? paymentMethod.brand} ········ {paymentMethod.last4}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={openPortal}
              disabled={loadingPortal}
            >
              {loadingPortal ? "Ouverture…" : "Mettre à jour / Gérer"}
            </Button>
          </CardContent>
        </Card>
      )}

      {invoices.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Historique des paiements & factures</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Factures Stripe (PDF) et factures plateforme. Gérez tout via le portail client.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 text-left font-medium text-[var(--foreground)]">Facture</th>
                    <th className="pb-2 text-left font-medium text-[var(--foreground)]">Date</th>
                    <th className="pb-2 text-right font-medium text-[var(--foreground)]">Montant</th>
                    <th className="pb-2 text-right font-medium text-[var(--foreground)]">Source / PDF</th>
                  </tr>
                </thead>
                <tbody className="text-[var(--muted-foreground)]">
                  {invoices.slice(0, 12).map((inv) => {
                    const amountCents = inv.amountPaid || inv.amountCents || 0;
                    const isPlatform = inv.source === "platform";
                    return (
                      <tr key={inv.id} className="border-b border-border/50">
                        <td className="py-2 text-[var(--foreground)]">
                          {inv.number ?? inv.id.slice(0, 12)}
                          {inv.description && (
                            <span className="block text-xs text-[var(--muted-foreground)] truncate max-w-[180px]" title={inv.description}>
                              {inv.description}
                            </span>
                          )}
                        </td>
                        <td className="py-2">
                          {new Date((inv.created || 0) * 1000).toLocaleDateString("fr-FR", { dateStyle: "medium" })}
                        </td>
                        <td className="py-2 text-right">{(amountCents / 100).toFixed(2)} €</td>
                        <td className="py-2 text-right">
                          {isPlatform ? (
                            <span className="text-[var(--muted-foreground)] capitalize">{inv.status}</span>
                          ) : inv.invoicePdf ? (
                            <a
                              href={inv.invoicePdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              Télécharger
                            </a>
                          ) : inv.hostedInvoiceUrl ? (
                            <a
                              href={inv.hostedInvoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              Voir
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={openPortal}
              disabled={loadingPortal}
            >
              {loadingPortal ? "Ouverture…" : "Voir toutes les factures dans le portail"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
