"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Loader2, Check, X } from "lucide-react";

type ConsentInfo = {
  jobTitle: string;
  companyName: string | null;
  rewardCents: number | null;
  expiresAt: string | null;
};

export function TalentBrokerConsentContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [info, setInfo] = useState<ConsentInfo | null>(null);
  const [loading, setLoading] = useState(!!token);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"accepted" | "declined" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchInfo = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/scout/consent/${encodeURIComponent(token)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Lien invalide ou expiré");
        return;
      }
      const data = await res.json();
      setInfo(data);
    } catch {
      setError("Impossible de charger les informations");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  const handleConsent = async (accept: boolean) => {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/scout/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, accept }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue");
        return;
      }
      setResult(accept ? "accepted" : "declined");
    } catch {
      setError("Une erreur est survenue");
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--feed-bg)]">
        <PublicHeader />
        <main id="main-content" className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow-sm)]">
            <p className="text-[var(--muted-foreground)]">Lien de consentement manquant.</p>
            <Link href="/" className="mt-4 inline-block min-h-[44px] items-center justify-center font-medium text-[var(--primary)] hover:underline rounded focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2">Retour à l&apos;accueil</Link>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--feed-bg)]">
        <PublicHeader />
        <main id="main-content" className="flex-1 flex items-center justify-center p-6" role="status" aria-label="Chargement">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" aria-hidden />
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--feed-bg)]">
        <PublicHeader />
        <main id="main-content" className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-sm rounded-2xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] p-8" role="alert">
            <X className="mx-auto h-12 w-12 text-[var(--destructive)]" aria-hidden />
            <h1 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Lien invalide ou expiré</h1>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">{error}</p>
            <Link href="/" className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-6 py-3 font-semibold text-white hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2">
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--feed-bg)]">
        <PublicHeader />
        <main id="main-content" className="flex-1 flex items-center justify-center p-6" role="status" aria-live="polite">
          <div className="text-center max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-10 shadow-[var(--shadow)]">
            {result === "accepted" ? (
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary)]/10" aria-hidden>
                <Check className="h-10 w-10 text-[var(--primary)]" />
              </div>
            ) : (
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]" aria-hidden>
                <X className="h-10 w-10 text-[var(--muted-foreground)]" />
              </div>
            )}
            <h1 className="mt-6 text-xl font-semibold text-[var(--foreground)]">
              {result === "accepted" ? "C&apos;est enregistré" : "Demande refusée"}
            </h1>
            <p className="mt-2 text-[var(--gray-600)]">
              {result === "accepted"
                ? "Vous avez accepté d'être recommandé(e). Le scout pourra soumettre votre profil."
                : "Vous avez décliné cette recommandation."}
            </p>
            <Link href="/" className="mt-8 inline-block rounded-xl bg-[var(--primary)] px-6 py-3 font-semibold text-white hover:bg-[var(--primary-hover)]">
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--gray-50)]">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[var(--gray-200)] bg-white p-8 shadow-lg">
          <h1 className="text-xl font-bold text-[var(--foreground)]">Recommandation Talent Broker</h1>
          <p className="mt-2 text-[var(--gray-600)]">
            Quelqu&apos;un souhaite vous recommander pour le poste suivant :
          </p>
          <div className="mt-4 rounded-xl bg-[var(--gray-50)] p-4">
            <p className="font-medium text-[var(--foreground)]">{info?.jobTitle ?? "—"}</p>
            {info?.companyName && <p className="text-sm text-[var(--gray-500)]">{info.companyName}</p>}
            {info?.rewardCents != null && (
              <p className="mt-2 text-sm font-semibold text-[var(--primary)]">Récompense : {(info.rewardCents / 100).toFixed(0)} €</p>
            )}
          </div>
          {info?.expiresAt && (
            <p className="mt-3 text-xs text-[var(--gray-500)]">
              Lien valide 48 h. Expire le {new Date(info.expiresAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}.
            </p>
          )}
          <p className="mt-4 text-sm text-[var(--gray-500)]">
            En acceptant, vous autorisez le scout à soumettre votre profil pour ce poste. Vous pourrez toujours refuser plus tard.
          </p>
          {error && <p className="mt-2 text-sm text-[var(--destructive)]" role="alert">{error}</p>}
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => handleConsent(true)}
              disabled={submitting}
              aria-busy={submitting}
              className="flex-1 min-h-[44px] rounded-xl bg-[var(--primary)] py-3 font-semibold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2"
            >
              {submitting ? <Loader2 className="mx-auto h-5 w-5 animate-spin" aria-hidden /> : "Accepter"}
            </button>
            <button
              type="button"
              onClick={() => handleConsent(false)}
              disabled={submitting}
              className="flex-1 min-h-[44px] rounded-xl border-2 border-[var(--border)] py-3 font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
            >
              Refuser
            </button>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
