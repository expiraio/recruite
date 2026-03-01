"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, AlertTriangle, Check } from "lucide-react";

type MatchReelData = {
  overall: number;
  skillsScore: number;
  workContextScore: number;
  trajectoryScore: number;
  trajectorySummary?: { averageTenureMonths: number; totalJobs: number };
  alerts: string[];
  strengths: string[];
  concerns: string[];
};

type OfferOption = { id: string; title: string };

export function MatchReelBlock({ candidateId }: { candidateId: string }) {
  const searchParams = useSearchParams();
  const offerIdFromUrl = searchParams.get("offerId");
  const [offerId, setOfferId] = useState<string | null>(offerIdFromUrl);
  const [offers, setOffers] = useState<OfferOption[]>([]);
  const [matchReel, setMatchReel] = useState<MatchReelData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingOffers, setLoadingOffers] = useState(true);

  useEffect(() => {
    setOfferId(offerIdFromUrl);
  }, [offerIdFromUrl]);

  useEffect(() => {
    fetch("/api/recruiters/job-offers")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { id: string; title: string }[]) => {
        setOffers(Array.isArray(list) ? list : []);
      })
      .catch(() => setOffers([]))
      .finally(() => setLoadingOffers(false));
  }, []);

  useEffect(() => {
    if (!offerId) {
      setMatchReel(null);
      return;
    }
    setLoading(true);
    fetch(`/api/recruiters/candidates/${candidateId}/match?offerId=${encodeURIComponent(offerId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.matchReel) setMatchReel(data.matchReel);
        else setMatchReel(null);
      })
      .catch(() => setMatchReel(null))
      .finally(() => setLoading(false));
  }, [candidateId, offerId]);

  return (
    <Card className="mt-8 overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)]">
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
          <Sparkles className="h-5 w-5 text-[var(--accent-violet)]" />
          Score de réussite prévisionnelle (Match Réel)
        </h2>
        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
          Score global et détail par dimension (compétences, contexte de travail, trajectoire) par rapport à une offre.
        </p>

        <div className="mt-4">
          <label className="block text-sm font-medium text-[var(--foreground)]">Offre de référence</label>
          <select
            value={offerId ?? ""}
            onChange={(e) => {
              const v = e.target.value || null;
              setOfferId(v);
              if (typeof window !== "undefined" && v) {
                const url = new URL(window.location.href);
                url.searchParams.set("offerId", v);
                window.history.replaceState({}, "", url.toString());
              }
            }}
            disabled={loadingOffers}
            className="mt-1 w-full max-w-md rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)]"
          >
            <option value="">— Choisir une offre —</option>
            {offers.map((o) => (
              <option key={o.id} value={o.id}>{o.title}</option>
            ))}
          </select>
        </div>

        {loading && (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Chargement du score…</p>
        )}

        {!loading && matchReel && (
          <div className="mt-4 space-y-4">
            <p className="text-2xl font-bold text-[var(--foreground)]">
              Score global : <span className="text-[var(--accent-violet)]">{matchReel.overall} %</span>
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">Compétences</p>
                <p className="text-lg font-semibold text-[var(--foreground)]">{matchReel.skillsScore} %</p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">Contexte de travail</p>
                <p className="text-lg font-semibold text-[var(--foreground)]">{matchReel.workContextScore} %</p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">Trajectoire</p>
                <p className="text-lg font-semibold text-[var(--foreground)]">{matchReel.trajectoryScore} %</p>
                {matchReel.trajectorySummary && matchReel.trajectorySummary.totalJobs > 0 && (
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    ~{matchReel.trajectorySummary.averageTenureMonths} mois / poste
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
              {matchReel.strengths.length > 0 && (
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Points forts</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-[var(--foreground)]">
                    {matchReel.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="h-4 w-4 shrink-0 text-[var(--status-success)]" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {matchReel.concerns.length > 0 && (
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Points d&apos;attention</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-[var(--foreground)]">
                    {matchReel.concerns.map((c, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {matchReel.alerts.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                {matchReel.alerts.map((a, i) => (
                  <p key={i}>{a}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {!loading && !matchReel && offerId && (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">Aucun détail de score disponible pour cette offre.</p>
        )}
      </CardContent>
    </Card>
  );
}
