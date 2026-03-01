"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
        <Card className="card-linkedin w-full max-w-[400px] border-[var(--gray-200)] text-center shadow-[var(--shadow)]">
          <CardContent className="pt-8 pb-8">
            <h1 className="text-xl font-bold">Compte réactivé</h1>
            <p className="mt-2 text-sm text-muted-foreground">Vous pouvez vous connecter.</p>
            <Button asChild className="btn-primary-li mt-6">
              <Link href="/login">Se connecter</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4">
        <Card className="card-linkedin w-full max-w-[400px] border-[var(--gray-200)] text-center shadow-[var(--shadow)]">
          <CardContent className="pt-8 pb-8">
            <h1 className="text-xl font-bold">Lien invalide</h1>
            <p className="mt-2 text-sm text-muted-foreground">Ce lien de réactivation est invalide ou expiré.</p>
            <Button asChild className="btn-primary-li mt-6">
              <Link href="/request-reactivate">Demander un nouveau lien</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4">
      <Card className="w-full max-w-[400px]">
        <CardContent className="pt-8">
          <h1 className="text-xl font-bold tracking-tight">Réactiver mon compte</h1>
          <p className="mt-1 text-sm text-muted-foreground">Cliquez pour réactiver votre compte.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <Button type="submit" disabled={loading} className="w-full py-6">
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
  );
}

export default function ReactivateAccountPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]"><div className="spinner-li" /></div>}>
      <ReactivateForm />
    </Suspense>
  );
}
