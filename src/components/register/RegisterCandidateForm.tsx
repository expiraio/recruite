"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/ui/password-strength-meter";
import { AlertCircle, CheckCircle } from "lucide-react";

export function RegisterCandidateForm({ affiliateCode }: { affiliateCode?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gdprConsent, setGdprConsent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const { meetsMinimum } = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!meetsMinimum) {
      setError("Le mot de passe doit contenir au moins 8 caractères, avec majuscule, chiffre ou caractère spécial.");
      return;
    }
    if (!gdprConsent) {
      setError("Vous devez accepter la politique de confidentialité.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register/candidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          firstName,
          lastName,
          gdprConsent: true,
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
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Vous pouvez maintenant vous connecter.</p>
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
        <h2 className="text-xl font-bold tracking-tight">Inscription candidat</h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Déposez votre CV et soyez visible auprès des recruteurs tech.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--destructive)]">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
              <span>{error}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="reg-firstName">Prénom</Label>
              <Input id="reg-firstName" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required autoComplete="given-name" className="min-h-[44px]" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-lastName">Nom</Label>
              <Input id="reg-lastName" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required autoComplete="family-name" className="min-h-[44px]" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              type="email"
              placeholder="vous@exemple.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="min-h-[44px]"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg-password">Mot de passe</Label>
            <Input
              id="reg-password"
              type="password"
              placeholder="Min. 8 caractères"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="min-h-[44px]"
            />
            <PasswordStrengthMeter password={password} className="mt-1" />
          </div>
          <div className="flex items-start gap-3">
            <Checkbox id="gdpr" checked={gdprConsent} onCheckedChange={(c) => setGdprConsent(c === true)} className="mt-1" aria-describedby="gdpr-desc" />
            <Label htmlFor="gdpr" className="text-sm font-normal text-[var(--muted-foreground)]">
              J&apos;accepte la{" "}
              <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:no-underline">
                politique de confidentialité
              </Link>
              {" "}et le traitement de mes données (RGPD).
            </Label>
          </div>
          <Button type="submit" disabled={loading || !meetsMinimum} className="w-full min-h-[44px] py-6" aria-busy={loading}>
            {loading ? "Inscription…" : "Créer mon compte"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
