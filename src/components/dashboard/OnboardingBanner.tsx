"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FileText, Briefcase, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "cvtheque-onboarding-banner-dismissed-v1";

type Props = {
  variant: "candidate" | "recruiter";
  candidateHasCv?: boolean;
  candidateCompleteness?: number;
  recruiterOffersCount?: number;
};

export function OnboardingBanner({
  variant,
  candidateHasCv,
  candidateCompleteness = 0,
  recruiterOffersCount = 0,
}: Props) {
  const [dismissed, setDismissed] = useState(true); // start true to avoid flash; useEffect will set false if not dismissed

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const showCandidate =
    variant === "candidate" && (!candidateHasCv || (candidateCompleteness ?? 0) < 50);
  const showRecruiter = variant === "recruiter" && (recruiterOffersCount ?? 0) === 0;
  const shouldShow = !dismissed && (showCandidate || showRecruiter);

  function handleDismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
      setDismissed(true);
    } catch {}
  }

  if (!shouldShow) return null;

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--primary)]/25 bg-[var(--primary)]/5 p-4 shadow-[var(--shadow-xs)]"
    >
      <div className="flex items-center gap-3">
        {variant === "candidate" ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/15">
            <FileText className="h-5 w-5 text-[var(--primary)]" />
          </div>
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/15">
            <Briefcase className="h-5 w-5 text-[var(--primary)]" />
          </div>
        )}
        <div>
          {variant === "candidate" && (
            <>
              <p className="font-medium text-[var(--foreground)]">
                Complétez votre profil pour être visible
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                {!candidateHasCv
                  ? "Déposez votre CV et renseignez vos expériences pour attirer les recruteurs."
                  : "Enrichissez votre profil (compétences, formations) pour améliorer votre visibilité."}
              </p>
            </>
          )}
          {variant === "recruiter" && (
            <>
              <p className="font-medium text-[var(--foreground)]">
                Publiez votre première offre
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                Créez une offre d&apos;emploi pour commencer à recevoir des candidatures.
              </p>
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {variant === "candidate" && (
          <>
            <Button asChild size="sm" className="rounded-xl font-medium shadow-sm">
              <Link href="/dashboard/profile">Compléter mon profil</Link>
            </Button>
            <Link
              href="/aide"
              className="text-sm font-medium text-[var(--primary)] hover:underline hidden sm:inline"
            >
              En savoir plus
            </Link>
          </>
        )}
        {variant === "recruiter" && (
          <>
            <Button asChild size="sm" className="rounded-full">
              <Link href="/dashboard/offers/new">Créer une offre</Link>
            </Button>
            <Link
              href="/aide"
              className="text-sm font-medium text-[var(--primary)] hover:underline hidden sm:inline"
            >
              En savoir plus
            </Link>
          </>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-xl p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
