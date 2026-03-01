"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/ui/password-strength-meter";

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
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12">
        <div className="layout-container flex justify-center">
        <Card className="card-linkedin w-full max-w-[400px] border-[var(--gray-200)] text-center shadow-[var(--shadow)]">
          <CardContent className="pt-8 pb-8">
            <h1 className="text-xl font-bold text-[var(--foreground)]">Mot de passe mis à jour</h1>
            <p className="mt-2 text-sm text-[var(--gray-500)]">Vous pouvez vous connecter avec votre nouveau mot de passe.</p>
            <Button asChild className="btn-primary-li mt-6">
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
      <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12">
        <div className="layout-container flex justify-center">
        <Card className="card-linkedin w-full max-w-[400px] border-[var(--gray-200)] text-center shadow-[var(--shadow)]">
          <CardContent className="pt-8 pb-8">
            <h1 className="text-xl font-bold text-[var(--foreground)]">Lien invalide</h1>
            <p className="mt-2 text-sm text-[var(--gray-500)]">Ce lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau.</p>
            <Button asChild className="btn-primary-li mt-6">
              <Link href="/forgot-password">Nouveau lien</Link>
            </Button>
          </CardContent>
        </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12">
        <div className="layout-container flex justify-center">
      <Card className="card-linkedin w-full max-w-[400px] border-[var(--gray-200)] shadow-[var(--shadow)]">
        <CardContent className="pt-8">
        <h1 className="text-xl font-bold tracking-tight">Nouveau mot de passe</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choisissez un mot de passe d’au moins 8 caractères, avec majuscule, chiffre ou caractère spécial.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nouveau mot de passe</Label>
              <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
              <PasswordStrengthMeter password={newPassword} className="mt-1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
            </div>
            <Button type="submit" disabled={loading || !meetsMinimum} className="btn-primary-li w-full py-6">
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
