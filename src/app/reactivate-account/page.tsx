"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, CheckCircle } from "lucide-react";

function ReactivateForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("Lien invalide.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reactivate-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue.");
        setLoading(false);
        return;
      }
      setSuccess(true);
    } catch {
      setError("Une erreur est survenue.");
    }
    setLoading(false);
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4">
        <div className="w-full max-w-[400px]">
          <Card className="rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5 text-center shadow-[var(--shadow)]" role="status" aria-live="polite">
            <CardContent className="pt-8 pb-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/10" aria-hidden>
                <CheckCircle className="h-6 w-6 text-[var(--primary)]" />
              </div>
              <h1 className="mt-4 text-xl font-bold text-[var(--foreground)]">Compte réactivé</h1>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">Vous pouvez vous connecter.</p>
              <Button asChild className="mt-6 min-h-[44px] w-full">
                <Link href="/login">Se connecter</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4">
        <div className="w-full max-w-[400px]">
          <Card className="rounded-2xl border-[var(--border)] text-center shadow-[var(--shadow)]">
            <CardContent className="pt-8 pb-8">
              <h1 className="text-xl font-bold text-[var(--foreground)]">Lien invalide</h1>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">Ce lien de réactivation est invalide ou expiré.</p>
              <Button asChild className="mt-6 min-h-[44px] w-full">
                <Link href="/request-reactivate">Demander un nouveau lien</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4">
      <div className="w-full max-w-[400px]">
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow)]">
          <CardContent className="pt-8">
            <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)]">Réactiver mon compte</h1>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Cliquez pour réactiver votre compte.</p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--destructive)]">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" disabled={loading} className="w-full min-h-[44px] py-6" aria-busy={loading}>
                {loading ? "Réactivation…" : "Réactiver mon compte"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-[var(--gray-500)]">
              <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
                Retour à la connexion
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ReactivateAccountPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]"><div className="spinner-li" /></div>}>
      <ReactivateForm />
    </Suspense>
  );
}
