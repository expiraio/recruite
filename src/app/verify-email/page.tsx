"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Lien de vérification invalide.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (data.message) {
          setStatus("success");
          setMessage(data.message);
        } else {
          setStatus("error");
          setMessage(data.error ?? "Lien invalide ou expiré.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Erreur lors de la vérification.");
      });
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)] py-12 px-4">
      <div className="layout-container flex w-full max-w-[400px] justify-center">
        <Card className="w-full rounded-2xl border-[var(--border)] shadow-[var(--shadow)]">
          <CardHeader className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">Vérification de l&apos;email</h1>
          </CardHeader>
          <CardContent className="space-y-4 px-8 pb-8 pt-0">
            {status === "loading" && (
              <div className="flex flex-col items-center gap-3" role="status" aria-label="Vérification en cours">
                <div className="spinner-li" aria-hidden />
                <p className="text-center text-sm text-[var(--gray-500)]">Vérification en cours…</p>
              </div>
            )}
            {status === "success" && (
              <>
                <p className="text-center text-sm text-[var(--foreground)]" role="status" aria-live="polite">{message}</p>
                <Button asChild className="w-full min-h-[44px]">
                  <Link href="/login">Se connecter</Link>
                </Button>
              </>
            )}
            {status === "error" && (
              <>
                <p className="text-center text-sm text-[var(--destructive)]" role="alert" aria-live="polite">{message}</p>
                <Button asChild className="w-full min-h-[44px]">
                  <Link href="/login">Retour à la connexion</Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]">
          <div className="spinner-li" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
