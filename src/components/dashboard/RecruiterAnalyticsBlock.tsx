"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Eye, Heart, TrendingUp } from "lucide-react";

type RecruiterAnalytics = {
  periodDays: number;
  searchesCount: number;
  profileViewsCount: number;
  favoritesCount: number;
  topSkillsSearched: { skill: string; count: number }[];
  creditsUsage: { used: number; limit: number | null } | null;
};

const DEFAULT_DAYS = 30;

export function RecruiterAnalyticsBlock() {
  const [data, setData] = useState<RecruiterAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(DEFAULT_DAYS);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/recruiters/analytics?days=${days}`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur chargement");
        return r.json();
      })
      .then(setData)
      .catch(() => setError("Impossible de charger les statistiques."))
      .finally(() => setLoading(false));
  }, [days]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--muted)]" />
        <div className="h-32 animate-pulse rounded-2xl bg-[var(--muted)]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
        <CardContent className="py-8 text-center text-[var(--muted-foreground)]">
          {error ?? "Aucune donnée"}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-[var(--foreground)]">Période</label>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm"
        >
          <option value={7}>7 derniers jours</option>
          <option value={30}>30 derniers jours</option>
          <option value={90}>90 derniers jours</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
                <Search className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Recherches</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.searchesCount}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">sur {data.periodDays} jours</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Eye className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Vues de profils</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.profileViewsCount}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">fiches consultées</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
                <Heart className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Favoris</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.favoritesCount}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">candidats sauvegardés</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {data.creditsUsage && (
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Crédits contact</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                    {data.creditsUsage.used}
                    {data.creditsUsage.limit != null ? ` / ${data.creditsUsage.limit}` : ""}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">ce mois</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {data.topSkillsSearched.length > 0 && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="pt-6">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Compétences les plus recherchées</h2>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
              D’après vos critères de recherche sur les {data.periodDays} derniers jours.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.topSkillsSearched.map(({ skill, count }) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--secondary)] px-3 py-1.5 text-sm font-medium text-[var(--secondary-foreground)]"
                >
                  {skill}
                  <span className="text-xs text-[var(--muted-foreground)]">×{count}</span>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
