"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, Clock, CheckCircle2 } from "lucide-react";

type OfferData = {
  bodyHtml: string;
  jobTitle: string;
  companyName: string | null;
  candidateName: string;
  expiresAt: string | null;
  status: string;
  signedAt: string | null;
};

export default function OfferLetterPage() {
  const params = useParams();
  const token = typeof params?.token === "string" ? params.token : "";
  const [data, setData] = useState<OfferData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"not_found" | "expired" | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("not_found");
      setLoading(false);
      return;
    }
    fetch(`/api/public/offer-letter/${token}`)
      .then((res) => {
        if (res.status === 404) {
          setError("not_found");
          return null;
        }
        if (res.status === 410) {
          setError("expired");
          return null;
        }
        if (!res.ok) throw new Error("Failed");
        return res.json();
      })
      .then((json) => {
        if (json) setData(json);
      })
      .catch(() => setError("not_found"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleAccept() {
    if (!token || accepting || !data || data.status !== "sent") return;
    setAccepting(true);
    try {
      const res = await fetch(`/api/public/offer-letter/${token}`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok && json.signedAt) {
        setData((prev) => (prev ? { ...prev, status: "signed", signedAt: json.signedAt } : null));
      } else if (res.status === 410) {
        setError("expired");
      } else if (res.status === 400 && json.error === "invalid_state") {
        setData((prev) => (prev ? { ...prev, status: "signed" } : null));
      }
    } finally {
      setAccepting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="status" aria-label="Chargement de la lettre d'offre">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" aria-hidden />
          </div>
          <p className="mt-4 text-[var(--muted-foreground)]">Chargement de la lettre d&apos;offre…</p>
        </div>
      </div>
    );
  }

  if (error === "not_found") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="alert">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-error-bg)] text-[var(--destructive)]">
            <AlertCircle className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Lettre introuvable</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien est invalide ou a été révoqué.</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (error === "expired") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
          Aller au contenu principal
        </a>
        <div id="main-content" className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow)] text-center" role="alert">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-amber-bg)] text-[var(--status-amber)]">
            <Clock className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Offre expirée</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Cette lettre d&apos;offre a expiré.</p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:min-h-[44px] focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
          <Link
            href="/"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]"
            aria-label="CVthèque"
          >
            CV
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-[var(--foreground)]">Lettre d&apos;offre</h1>
            <p className="truncate text-sm text-[var(--muted-foreground)]">
              {data.jobTitle}
              {data.companyName ? ` — ${data.companyName}` : ""}
            </p>
          </div>
        </div>
      </header>

      <div id="main-content" className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[var(--shadow-sm)]">
          <p className="text-xs text-[var(--muted-foreground)]">Destinataire : {data.candidateName}</p>
        </div>
        <article
          className="prose prose-sm max-w-none dark:prose-invert [&_a]:text-[var(--primary)] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]"
          dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
        />
        {data.status === "signed" ? (
          <div className="mt-8 flex items-start gap-4 rounded-2xl border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-success)]/20 text-[var(--status-success)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-[var(--foreground)]">Vous avez accepté cette offre.</p>
              {data.signedAt && (
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Acceptée le {new Date(data.signedAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}.
                </p>
              )}
            </div>
          </div>
        ) : data.status === "sent" ? (
          <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-sm)]">
            <p className="text-sm text-[var(--muted-foreground)]">
              En cliquant ci-dessous, vous acceptez les termes de cette offre.
            </p>
            <button
              type="button"
              onClick={handleAccept}
              disabled={accepting}
              aria-busy={accepting}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-[var(--primary-foreground)] shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
            >
              {accepting ? "Enregistrement…" : "J'accepte l'offre"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
