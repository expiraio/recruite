"use client";

import dynamic from "next/dynamic";
import { Card, CardContent } from "@/components/ui/card";

const CareerGpsBlock = dynamic(
  () => import("./CareerGpsBlock").then((m) => ({ default: m.CareerGpsBlock })),
  {
    ssr: true,
    loading: () => (
      <Card className="rounded-2xl overflow-hidden border border-[var(--accent-violet)]/20 bg-[var(--accent-violet-bg)]/20 shadow-[var(--shadow-sm)] mt-6">
        <CardContent className="pt-6">
          <div className="h-5 w-48 rounded bg-[var(--muted)] animate-pulse" />
          <div className="mt-2 h-4 max-w-md rounded bg-[var(--muted)]/70 animate-pulse" />
          <div className="mt-4 h-24 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 animate-pulse" />
        </CardContent>
      </Card>
    ),
  }
);

const PreHireSubmissionsBlock = dynamic(
  () => import("./PreHireSubmissionsBlock").then((m) => ({ default: m.PreHireSubmissionsBlock })),
  {
    ssr: true,
    loading: () => (
      <Card className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6">
        <CardContent className="pt-6">
          <div className="h-5 w-40 rounded bg-[var(--muted)] animate-pulse" />
          <div className="mt-2 h-4 w-64 rounded bg-[var(--muted)]/70 animate-pulse" />
          <ul className="mt-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <li key={i} className="h-12 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20" />
            ))}
          </ul>
        </CardContent>
      </Card>
    ),
  }
);

const SkillsBarometerBlock = dynamic(
  () => import("./SkillsBarometerBlock").then((m) => ({ default: m.SkillsBarometerBlock })),
  {
    ssr: true,
    loading: () => (
      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6">
        <CardContent className="pt-6">
          <div className="h-6 w-48 animate-pulse rounded bg-[var(--muted)]" />
          <div className="mt-4 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-[var(--muted)]" />
            ))}
          </div>
        </CardContent>
      </Card>
    ),
  }
);

const FreelancersNomadsBlock = dynamic(
  () => import("./FreelancersNomadsBlock").then((m) => ({ default: m.FreelancersNomadsBlock })),
  {
    ssr: true,
    loading: () => (
      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-6 overflow-hidden border-[var(--primary)]/20 bg-[var(--primary)]/5">
        <CardContent className="pt-6">
          <div className="h-6 w-56 animate-pulse rounded bg-[var(--muted)]" />
          <div className="mt-2 h-4 max-w-md animate-pulse rounded bg-[var(--muted)]/70" />
          <div className="mt-4 flex gap-2">
            <div className="h-9 w-32 animate-pulse rounded-xl bg-[var(--muted)]/50" />
            <div className="h-9 w-28 animate-pulse rounded-xl bg-[var(--muted)]/50" />
          </div>
        </CardContent>
      </Card>
    ),
  }
);

/**
 * Lazy-loaded candidate dashboard blocks (Career GPS, Pre-Hire, Skills Barometer).
 * Reduces initial JS bundle for the dashboard home.
 */
export function LazyCandidateBlocks() {
  return (
    <>
      <CareerGpsBlock className="mt-6" />
      <FreelancersNomadsBlock className="mt-6" />
      <PreHireSubmissionsBlock className="mt-6" />
      <SkillsBarometerBlock className="mt-6" />
    </>
  );
}
