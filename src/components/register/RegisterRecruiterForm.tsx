"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/ui/password-strength-meter";
import { AlertCircle, CheckCircle } from "lucide-react";

export function RegisterRecruiterForm({ affiliateCode }: { affiliateCode?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const { meetsMinimum } = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!meetsMinimum) {
      setError("Le mot de passe doit contenir au moins 8 caractères, avec majuscule, chiffre ou caractère spécial.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register/recruiter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          firstName,
          lastName,
          companyName,
          companyWebsite: companyWebsite.trim() || undefined,
          ...(affiliateCode && { affiliateCode }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Inscription impossible.");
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
      <Card className="rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5" role="status" aria-live="polite">
        <CardContent className="pt-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/10" aria-hidden>
            <CheckCircle className="h-6 w-6 text-[var(--primary)]" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[var(--primary)]">Compte créé</h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Votre essai 14 jours est activé. Connectez-vous pour accéder à la CVthèque.</p>
          <Button asChild className="mt-6 min-h-[44px]">
            <Link href="/login">Se connecter</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow)]">
      <CardContent className="pt-8">
        {affiliateCode && (
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 px-3 py-1.5 text-xs font-medium text-[var(--primary)]">
            Inscription via partenaire
          </p>
        )}
        <h2 className="text-xl font-bold tracking-tight">Inscription recruteur</h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Accédez à la base de profils tech. Essai 14 jours gratuit.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="regr-firstName">Prénom</Label>
              <Input id="regr-firstName" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="regr-lastName">Nom</Label>
              <Input id="regr-lastName" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="regr-email">Email</Label>
            <Input id="regr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="regr-password">Mot de passe (min. 8 caractères)</Label>
            <Input id="regr-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="regr-companyName">Nom de l&apos;entreprise</Label>
            <Input id="regr-companyName" type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="regr-companyWebsite">Site web (optionnel)</Label>
            <Input id="regr-companyWebsite" type="url" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="https://..." />
          </div>
          <Button type="submit" disabled={loading || !meetsMinimum} className="w-full py-6">
            {loading ? "Inscription…" : "Créer mon compte"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
