"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/ui/password-strength-meter";
import { AlertCircle, CheckCircle } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { meetsMinimum } = getPasswordStrength(newPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (!meetsMinimum) {
      setError("Le mot de passe doit contenir au moins 8 caractères, avec majuscule, chiffre ou caractère spécial.");
      return;
    }
    if (!token) {
      setError("Lien invalide. Demandez un nouveau lien.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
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
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12 px-4">
        <div className="layout-container flex w-full max-w-[400px] justify-center">
          <Card className="w-full rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5 text-center shadow-[var(--shadow)]" role="status" aria-live="polite">
            <CardContent className="pt-8 pb-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/10" aria-hidden>
                <CheckCircle className="h-6 w-6 text-[var(--primary)]" />
              </div>
              <h1 className="mt-4 text-xl font-bold text-[var(--foreground)]">Mot de passe mis à jour</h1>
              <p className="mt-2 text-sm text-[var(--gray-500)]">Vous pouvez vous connecter avec votre nouveau mot de passe.</p>
              <Button asChild className="mt-6 min-h-[44px]">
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
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12 px-4">
        <div className="layout-container flex w-full max-w-[400px] justify-center">
          <Card className="w-full rounded-2xl border-[var(--border)] text-center shadow-[var(--shadow)]">
            <CardContent className="pt-8 pb-8">
              <h1 className="text-xl font-bold text-[var(--foreground)]">Lien invalide</h1>
              <p className="mt-2 text-sm text-[var(--gray-500)]">Ce lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau.</p>
              <Button asChild className="mt-6 min-h-[44px]">
                <Link href="/forgot-password">Nouveau lien</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12 px-4">
      <div className="layout-container flex w-full max-w-[400px] justify-center">
        <Card className="w-full rounded-2xl border-[var(--border)] shadow-[var(--shadow)]">
        <CardContent className="pt-8">
        <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)]">Nouveau mot de passe</h1>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Choisissez un mot de passe d’au moins 8 caractères, avec majuscule, chiffre ou caractère spécial.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--destructive)]">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                  <span>{error}</span>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="reset-newPassword">Nouveau mot de passe</Label>
                <Input id="reset-newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="min-h-[44px]" />
                <PasswordStrengthMeter password={newPassword} className="mt-1" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirmPassword">Confirmer le mot de passe</Label>
                <Input id="reset-confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="min-h-[44px]" />
              </div>
              <Button type="submit" disabled={loading || !meetsMinimum} className="w-full min-h-[44px] py-6" aria-busy={loading}>
                {loading ? "Enregistrement…" : "Réinitialiser le mot de passe"}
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]"><div className="spinner-li" /></div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
