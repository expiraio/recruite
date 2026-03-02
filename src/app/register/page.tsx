"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { RegisterCandidateForm } from "@/components/register/RegisterCandidateForm";
import { RegisterRecruiterForm } from "@/components/register/RegisterRecruiterForm";

function RegisterContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role");

  return (
    <div className="min-h-screen-safe min-h-screen bg-[var(--feed-bg)] bg-gradient-to-b from-[var(--feed-bg)] via-[var(--background)] to-[var(--feed-bg)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-sm)] pt-safe">
        <div className="layout-container flex h-14 min-h-[56px] max-w-6xl items-center">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-[var(--foreground)] min-tap-target inline-flex items-center py-2 rounded-lg hover:opacity-90 transition-opacity"
          >
            CVthèque
          </Link>
        </div>
      </header>

      <main className="layout-container max-w-md py-10 pb-safe sm:py-12">
        <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">Créer un compte</h1>
        <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
          Choisissez votre profil pour accéder à l&apos;espace candidat ou recruteur.
        </p>
        <div className="mt-6 mb-6 flex gap-0.5 rounded-2xl bg-[var(--muted)] p-1.5">
          <Link
            href="/register?role=candidate"
            className={`flex flex-1 flex-col items-center rounded-xl py-3.5 px-3 text-center text-sm font-medium transition-all min-h-[48px] min-tap-target justify-center ${
              !role || role === "candidate"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-sm)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
            aria-current={!role || role === "candidate" ? "true" : undefined}
          >
            <span>Candidat</span>
            <span className="mt-0.5 text-xs font-normal opacity-80">CV, offres, candidatures</span>
          </Link>
          <Link
            href="/register?role=recruiter"
            className={`flex flex-1 flex-col items-center rounded-xl py-3.5 px-3 text-center text-sm font-medium transition-all min-h-[48px] min-tap-target justify-center ${
              role === "recruiter"
                ? "bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-sm)]"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
            aria-current={role === "recruiter" ? "true" : undefined}
          >
            <span>Recruteur</span>
            <span className="mt-0.5 text-xs font-normal opacity-80">Recherche, offres, réseau</span>
          </Link>
        </div>

        {(!role || role === "candidate") && <RegisterCandidateForm />}
        {role === "recruiter" && <RegisterRecruiterForm />}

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
        <div className="flex min-h-screen items-center justify-center bg-[var(--feed-bg)]">
          <div className="spinner-li" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
