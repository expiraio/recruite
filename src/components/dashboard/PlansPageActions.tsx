"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CreditCard, ExternalLink, FileText, RefreshCw, Sparkles } from "lucide-react";

type Props = {
  planId: string;
  currentPlan: string | null;
  hasStripeSubscription: boolean;
  cancelAtPeriodEnd: boolean;
  isBillingEnabled: boolean;
  ctaLabel: string;
  isCurrentPlan: boolean;
};

export function PlansPageActions({
  planId,
  currentPlan,
  hasStripeSubscription,
  cancelAtPeriodEnd,
  isBillingEnabled,
  ctaLabel,
  isCurrentPlan,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSubscribe() {
    if (planId !== "pro" || !isBillingEnabled) return;
    setLoading("checkout");
    try {
      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: "pro" }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      toast.error(data.error ?? "Impossible de créer la session de paiement");
    } finally {
      setLoading(null);
    }
  }

  async function handlePortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/customer-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      toast.error(data.error ?? "Impossible d’ouvrir le portail");
    } finally {
      setLoading(null);
    }
  }

  async function handleCancelAtPeriodEnd() {
    setLoading("cancel");
    try {
      const res = await fetch("/api/billing/cancel-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelAtPeriodEnd: true }),
      });
      if (res.ok) {
        toast.success("L’abonnement sera résilié en fin de période.");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setLoading(null);
    }
  }

  async function handleReactivate() {
    setLoading("reactivate");
    try {
      const res = await fetch("/api/billing/reactivate-subscription", { method: "POST" });
      if (res.ok) {
        toast.success("Abonnement réactivé.");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setLoading(null);
    }
  }

  if (planId === "enterprise") {
    return (
      <Button variant="outline" className="w-full gap-2" asChild>
        <a href="/contact?subject=enterprise">
          <ExternalLink className="h-4 w-4" />
          {ctaLabel}
        </a>
      </Button>
    );
  }

  if (planId === "starter") {
    return (
      <Button variant="secondary" className="w-full" disabled>
        {isCurrentPlan ? "Votre plan actuel" : ctaLabel}
      </Button>
    );
  }

  // Pro plan
  if (isCurrentPlan && !hasStripeSubscription) {
    return (
      <Button variant="secondary" className="w-full" disabled>
        Votre plan actuel
      </Button>
    );
  }

  if (isCurrentPlan && hasStripeSubscription) {
    return (
      <Button
        variant="outline"
        className="w-full"
        onClick={handlePortal}
        disabled={loading !== null}
      >
        {loading === "portal" ? "Ouverture…" : "Gérer l’abonnement"}
      </Button>
    );
  }

  if (!isBillingEnabled) {
    return (
      <Button variant="outline" className="w-full" disabled title="Stripe non configuré">
        {ctaLabel}
      </Button>
    );
  }

  return (
    <Button
      className="w-full gap-2"
      onClick={handleSubscribe}
      disabled={loading !== null}
    >
      <Sparkles className="h-4 w-4" />
      {loading === "checkout" ? "Redirection…" : ctaLabel}
    </Button>
  );
}

/** For the subscription management card: portal, downgrade (cancel at period end / immediate), reactivate. */
export function SubscriptionManagementActions({
  hasStripeSubscription,
  cancelAtPeriodEnd,
  isBillingEnabled,
  currentPlan,
}: {
  hasStripeSubscription: boolean;
  cancelAtPeriodEnd: boolean;
  isBillingEnabled: boolean;
  currentPlan?: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const isPro = currentPlan === "pro";

  async function handlePortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/customer-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) window.location.href = data.url;
      else toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
    } finally {
      setLoading(null);
    }
  }

  async function handleCancelAtPeriodEnd() {
    setLoading("cancel");
    try {
      const res = await fetch("/api/billing/cancel-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelAtPeriodEnd: true }),
      });
      if (res.ok) {
        toast.success(isPro ? "Vous passerez au plan Starter à la fin de la période." : "L’abonnement sera résilié en fin de période.");
        router.refresh();
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setLoading(null);
    }
  }

  async function handleDowngradeNow() {
    if (!confirm("Passer immédiatement au plan Starter ? Votre accès Pro sera révoqué tout de suite.")) return;
    setLoading("downgrade");
    try {
      const res = await fetch("/api/billing/cancel-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelNow: true }),
      });
      if (res.ok) {
        toast.success("Vous êtes maintenant sur le plan Starter.");
        router.refresh();
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setLoading(null);
    }
  }

  async function handleReactivate() {
    setLoading("reactivate");
    try {
      const res = await fetch("/api/billing/reactivate-subscription", { method: "POST" });
      if (res.ok) {
        toast.success("Abonnement réactivé.");
        router.refresh();
      } else toast.error("Une erreur s'est produite. Réessayez.");
    } finally {
      setLoading(null);
    }
  }

  if (!isBillingEnabled || !hasStripeSubscription) return null;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={handlePortal}
          disabled={loading !== null}
        >
          <CreditCard className="h-3.5 w-3.5" />
          {loading === "portal" ? "…" : "Gérer le paiement et les factures"}
        </Button>
        {cancelAtPeriodEnd ? (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleReactivate}
            disabled={loading !== null}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {loading === "reactivate" ? "…" : "Réactiver l'abonnement"}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleCancelAtPeriodEnd}
            disabled={loading !== null}
          >
            {loading === "cancel" ? "…" : isPro ? "Passer au Starter (fin de période)" : "Résilier en fin de période"}
          </Button>
        )}
      </div>
      {isPro && !cancelAtPeriodEnd && (
        <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          <p className="font-medium text-[var(--foreground)]">Passer au plan Starter</p>
          <p className="mt-0.5 text-[var(--muted-foreground)]">
            Vous pouvez aussi passer au Starter immédiatement (accès Pro révoqué tout de suite).
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={handleDowngradeNow}
            disabled={loading !== null}
          >
            {loading === "downgrade" ? "…" : "Passer au Starter immédiatement"}
          </Button>
        </div>
      )}
    </div>
  );
}
