"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function RequestReactivatePage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-reactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue.");
        setLoading(false);
        return;
      }
      setSent(true);
    } catch {
      setError("Une erreur est survenue.");
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="flex min-h-screen-safe min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4 pb-safe pt-safe">
        <Card className="w-full max-w-[400px] rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5 text-center shadow-[var(--shadow)]" role="status" aria-live="polite">
          <CardContent className="pt-8 pb-8">
            <h1 className="text-xl font-bold text-[var(--foreground)] sm:text-2xl">Demande envoyée</h1>
            <p className="mt-2 text-sm text-[var(--gray-500)]">
              Si ce compte est désactivé, vous recevrez un lien pour le réactiver par email.
            </p>
            <Button asChild className="mt-6 min-h-[44px] w-full">
              <Link href="/login">Retour à la connexion</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen-safe min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4 pb-safe pt-safe">
      <Card className="w-full max-w-[400px] rounded-2xl border-[var(--border)] shadow-[var(--shadow)]">
        <CardContent className="pt-8">
          <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">Réactiver mon compte</h1>
          <p className="mt-1 text-sm text-[var(--gray-500)]">Entrez votre email pour recevoir un lien de réactivation.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--destructive)]">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="reactivate-email">Email</Label>
              <Input id="reactivate-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="min-h-[44px]" placeholder="vous@exemple.fr" />
            </div>
            <Button type="submit" disabled={loading} className="w-full min-h-[44px] py-6" aria-busy={loading}>
              {loading ? "Envoi…" : "Envoyer le lien"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-[var(--gray-500)]">
            <Link href="/login" className="inline-flex min-h-[44px] items-center justify-center font-semibold text-[var(--primary)] hover:underline py-2 -my-2 rounded focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2">
              Retour à la connexion
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
