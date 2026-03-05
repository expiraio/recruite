"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function check2fa() {
    if (!email.trim()) return;
    try {
      const r = await fetch(`/api/auth/requires-2fa?email=${encodeURIComponent(email)}`);
      const data = await r.json();
      setRequires2fa(!!data.requires2fa);
    } catch {
      setRequires2fa(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        totp: requires2fa ? totp : undefined,
        redirect: false,
        callbackUrl,
      });
      if (res?.error) {
        try {
          const r = await fetch(`/api/auth/check-lockout?email=${encodeURIComponent(email)}`);
          const data = await r.json();
          if (data.locked && data.retryAfterMinutes != null) {
            setError(`Trop de tentatives. Réessayez dans ${data.retryAfterMinutes} minute${data.retryAfterMinutes > 1 ? "s" : ""}.`);
          } else {
            setError(res?.url?.includes("error=CredentialsSignin") && requires2fa
              ? "Email, mot de passe ou code d’authentification incorrect."
              : "Email ou mot de passe incorrect.");
          }
        } catch {
          setError("Email ou mot de passe incorrect.");
        }
        setLoading(false);
        return;
      }
      window.location.href = res?.url ?? callbackUrl;
    } catch {
      setError("Une erreur est survenue.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen-safe min-h-screen items-center justify-center bg-[var(--feed-bg)] px-4 py-12 pb-safe pt-safe bg-gradient-to-b from-[var(--feed-bg)] via-[var(--background)] to-[var(--feed-bg)]">
      <div className="w-full max-w-[420px] space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg py-2 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          aria-label="Retour à l'accueil"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-lg font-bold text-white">CV</span>
          <span className="text-lg font-semibold tracking-tight"><span className="text-[var(--primary)]">CV</span>thèque</span>
        </Link>
      <Card className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow)] w-full">
        <CardHeader className="pb-2 text-center px-6 sm:px-8 pt-8">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)] sm:text-2xl">Connexion</h1>
          <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">Accédez à votre espace CVthèque</p>
        </CardHeader>
        <CardContent className="space-y-5 px-6 pb-8 pt-0 sm:px-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-[var(--destructive)]/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--destructive)]">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="min-h-[44px] text-base"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label htmlFor="password">Mot de passe</Label>
                <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline min-tap-target inline-flex py-2">
                  Mot de passe oublié ?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={check2fa}
                required
                autoComplete="current-password"
                className="min-h-[44px] text-base"
              />
            </div>
            {requires2fa && (
              <div className="space-y-2">
                <Label htmlFor="totp">Code d’authentification (2FA)</Label>
                <Input
                  id="totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={totp}
                  onChange={(e) => setTotp(e.target.value.replace(/\D/g, ""))}
                  className="min-h-[44px] text-base"
                />
              </div>
            )}
            <Button type="submit" disabled={loading} className="btn-primary-li min-h-[44px] w-full py-6 min-tap-target">
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
          </form>
          <div className="relative my-5">
            <span className="bg-card absolute inset-0 flex items-center">
              <span className="w-full border-t border-[var(--border)]" />
            </span>
            <span className="bg-card relative flex justify-center text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
              ou
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-[48px] w-full rounded-xl border-[var(--border)] bg-transparent font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] min-tap-target transition-colors"
              onClick={() => signIn("github", { callbackUrl })}
            >
              Se connecter avec GitHub
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-[48px] w-full rounded-xl border-[var(--border)] bg-transparent font-medium text-[var(--foreground)] hover:bg-[var(--secondary)] min-tap-target transition-colors"
              onClick={() => signIn("linkedin", { callbackUrl })}
            >
              Se connecter avec LinkedIn
            </Button>
          </div>
          <p className="text-center text-sm text-[var(--muted-foreground)]">
            Pas encore de compte ?{" "}
            <Link href="/register" className="font-semibold text-[var(--primary)] underline-offset-2 hover:underline min-tap-target inline-flex py-1">
              S&apos;inscrire
            </Link>
          </p>
          <p className="text-center text-xs text-[var(--muted-foreground)]">
            Compte désactivé ?{" "}
            <Link href="/request-reactivate" className="font-medium text-[var(--primary)] hover:underline min-tap-target inline-flex py-1">
              Réactiver
            </Link>
          </p>
          <p className="text-center text-xs text-[var(--muted-foreground)]">
            <Link href="/aide" className="font-medium text-[var(--primary)] hover:underline min-tap-target inline-flex py-1">
              Besoin d&apos;aide ?
            </Link>
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]">
          <div className="spinner-li" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
