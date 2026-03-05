"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { RegisterCandidateForm } from "@/components/register/RegisterCandidateForm";
import { RegisterRecruiterForm } from "@/components/register/RegisterRecruiterForm";

function RegisterContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role");
  const affiliateCode = searchParams.get("affiliate") ?? undefined;
  const affiliateQuery = affiliateCode ? `&affiliate=${encodeURIComponent(affiliateCode)}` : "";

  return (
    <div className="min-h-screen-safe min-h-screen bg-[var(--feed-bg)] bg-gradient-to-b from-[var(--feed-bg)] via-[var(--background)] to-[var(--feed-bg)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] pt-safe">
        <div className="layout-container flex h-14 min-h-[56px] max-w-6xl items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg py-2 text-[var(--foreground)] min-tap-target transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
            aria-label="Retour à l'accueil"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-lg font-bold text-white">CV</span>
            <span className="text-lg font-semibold tracking-tight"><span className="text-[var(--primary)]">CV</span>thèque</span>
          </Link>
        </div>
      </header>

      <main className="layout-container max-w-md py-10 pb-safe sm:py-12">
        <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">Créer un compte</h1>
        <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
          Choisissez votre profil pour accéder à l&apos;espace candidat ou recruteur.
        </p>
        {affiliateCode && (
          <div className="mt-4 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 px-4 py-3">
            <p className="text-sm font-medium text-[var(--primary)]">
              Lien partenaire actif — votre inscription sera attribuée au partenaire.
            </p>
          </div>
        )}
        <div className="mt-6 mb-6 flex gap-1 rounded-2xl bg-[var(--muted)] p-1.5" role="tablist" aria-label="Type de compte">
          <Link
            href={`/register?role=candidate${affiliateQuery}`}
            role="tab"
            aria-selected={!role || role === "candidate"}
            className={`flex flex-1 flex-col items-center rounded-xl py-3.5 px-3 text-center text-sm font-medium transition-all min-h-[48px] min-tap-target justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
              !role || role === "candidate"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-sm)] ring-1 ring-[var(--border)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--card)]/50"
            }`}
          >
            <span className="font-semibold">Candidat</span>
            <span className="mt-0.5 text-xs font-normal opacity-80">CV, offres, candidatures</span>
          </Link>
          <Link
            href={`/register?role=recruiter${affiliateQuery}`}
            role="tab"
            aria-selected={role === "recruiter"}
            className={`flex flex-1 flex-col items-center rounded-xl py-3.5 px-3 text-center text-sm font-medium transition-all min-h-[48px] min-tap-target justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
              role === "recruiter"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-sm)] ring-1 ring-[var(--border)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--card)]/50"
            }`}
          >
            <span className="font-semibold">Recruteur</span>
            <span className="mt-0.5 text-xs font-normal opacity-80">Recherche, offres, réseau</span>
          </Link>
        </div>

        {(!role || role === "candidate") && <RegisterCandidateForm affiliateCode={affiliateCode} />}
        {role === "recruiter" && <RegisterRecruiterForm affiliateCode={affiliateCode} />}

        <p className="mt-8 text-center text-sm text-[var(--muted-foreground)]">
          Déjà un compte ?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--primary)] underline-offset-2 hover:underline min-tap-target inline-flex py-2"
          >
            Se connecter
          </Link>
        </p>
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]" role="status" aria-label="Chargement…">
          <div className="spinner-li" aria-hidden />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
