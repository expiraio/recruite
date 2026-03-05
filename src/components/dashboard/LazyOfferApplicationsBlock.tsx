"use client";

import dynamic from "next/dynamic";

const OfferApplicationsBlock = dynamic(
  () => import("@/components/dashboard/OfferApplicationsBlock").then((m) => ({ default: m.OfferApplicationsBlock })),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-2" aria-busy="true" role="status" aria-live="polite">
        <div className="h-6 w-48 animate-pulse rounded bg-[var(--muted)]" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-[var(--muted)]" />
        ))}
        <span className="sr-only">Chargement des candidatures…</span>
      </div>
    ),
  }
);

type Props = {
  jobOfferId: string;
  offerTitle?: string;
  screeningQuestions?: Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> | null;
  pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null;
  anonymousUntilStage?: string | null;
  schedulingLinkUrl?: string | null;
  className?: string;
};

export function LazyOfferApplicationsBlock(props: Props) {
  return <OfferApplicationsBlock {...props} />;
}
