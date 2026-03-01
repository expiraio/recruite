"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/ui/password-strength-meter";

export function RegisterCandidateForm() {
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
      <Card className="rounded-2xl border-primary/20 bg-primary/5">
        <CardContent className="pt-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <svg className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold text-primary">Compte créé</h2>
          <p className="mt-2 text-sm text-muted-foreground">Vous pouvez maintenant vous connecter.</p>
          <Button asChild className="mt-6">
            <Link href="/login">Se connecter</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardContent className="pt-8">
        <h2 className="text-xl font-bold tracking-tight">Inscription candidat</h2>
        <p className="mt-1 text-sm text-muted-foreground">Déposez votre CV et soyez visible auprès des recruteurs tech.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="reg-firstName">Prénom</Label>
              <Input id="reg-firstName" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-lastName">Nom</Label>
              <Input id="reg-lastName" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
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
            <p className="text-xs text-[var(--muted-foreground)]">
              Recommandé : majuscule, chiffre ou caractère spécial pour plus de sécurité.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <Checkbox id="gdpr" checked={gdprConsent} onCheckedChange={(c) => setGdprConsent(c === true)} className="mt-1" />
            <Label htmlFor="gdpr" className="text-sm font-normal text-muted-foreground">
              J&apos;accepte la{" "}
              <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:no-underline">
                politique de confidentialité
              </Link>
              {" "}et le traitement de mes données (RGPD).
            </Label>
          </div>
          <Button type="submit" disabled={loading || !meetsMinimum} className="w-full py-6">
            {loading ? "Inscription…" : "Créer mon compte"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
