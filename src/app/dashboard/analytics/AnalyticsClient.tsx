"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

const RecruitmentDashboardBlock = dynamic(
  () => import("@/components/dashboard/RecruitmentDashboardBlock").then((m) => ({ default: m.RecruitmentDashboardBlock })),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-6" role="status" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="h-9 w-32 animate-pulse rounded-xl bg-[var(--muted)]" />
        </div>
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        </div>
        <span className="sr-only">Chargement des indicateurs recrutement…</span>
      </div>
    ),
  }
);

const RecruiterAnalyticsBlock = dynamic(
  () => import("@/components/dashboard/RecruiterAnalyticsBlock").then((m) => ({ default: m.RecruiterAnalyticsBlock })),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-2xl bg-[var(--muted)]/50" role="status" aria-live="polite">
        <span className="sr-only">Chargement des statistiques recherche…</span>
      </div>
    ),
  }
);

const CandidateAnalyticsBlock = dynamic(
  () => import("@/components/dashboard/CandidateAnalyticsBlock").then((m) => ({ default: m.CandidateAnalyticsBlock })),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-6" role="status" aria-live="polite">
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        <div className="h-64 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        <span className="sr-only">Chargement des statistiques candidat…</span>
      </div>
    ),
  }
);

export function AnalyticsRecruiterContent() {
  return (
    <div className="min-h-0 flex-1 space-y-10">
      <section aria-labelledby="analytics-recruitment-heading">
        <h2 id="analytics-recruitment-heading" className="mb-4 text-lg font-semibold tracking-tight text-[var(--foreground)]">
          Recrutement
        </h2>
        <RecruitmentDashboardBlock />
      </section>
      <section aria-labelledby="analytics-search-heading">
        <h2 id="analytics-search-heading" className="mb-4 text-lg font-semibold tracking-tight text-[var(--foreground)]">
          Recherche de profils
        </h2>
        <RecruiterAnalyticsBlock />
      </section>
    </div>
  );
}

export function AnalyticsCandidateContent() {
  return (
    <div className="min-h-0 flex-1">
      <CandidateAnalyticsBlock />
    </div>
  );
}

export function AnalyticsPageShell({
  role,
  children,
}: {
  role: "recruiter" | "candidate";
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4 mb-6 shrink-0"
        title="Statistiques"
        description={
          role === "recruiter"
            ? "Recherches, vues de profils, favoris et compétences recherchées sur la période."
            : "Vues de votre profil, évolution et entreprises intéressées."
        }
      />
      {children}
    </div>
  );
}
