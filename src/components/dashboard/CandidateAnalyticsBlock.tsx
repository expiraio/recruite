"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Analytics = {
  profileViewsCount: number;
  profileScore: number | null;
  profileCompleteness?: number;
  periodStart: string;
  periodEnd: string;
  viewsOverTime: { date: string; count: number }[];
  comparisonViewsOverTime?: { date: string; count: number }[] | null;
  companiesInterested: {
    companyId: string;
    companyName: string;
    viewCount: number;
    lastViewedAt: string;
  }[];
  improvementSuggestions?: string[];
  benchmark?: {
    platformAvgViews: number;
    platformAvgScore: number | null;
    platformCandidatesCount: number;
  } | null;
  goalProgress?: {
    metric: string;
    target: number;
    current: number;
  } | null;
};

function formatDate(label: string) {
  const d = new Date(label);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function CandidateAnalyticsBlock() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  const load = useCallback((fromParam?: string, toParam?: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (fromParam) params.set("from", fromParam);
    if (toParam) params.set("to", toParam);
    fetch(`/api/candidates/analytics?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur chargement");
        return r.json();
      })
      .then((json) => {
        setData(json);
        if (!fromParam && json.periodStart) setFrom(json.periodStart);
        if (!toParam && json.periodEnd) setTo(json.periodEnd);
      })
      .catch(() => setError("Impossible de charger les statistiques."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const handleApplyRange = () => {
    if (from && to) load(from, to);
  };

  const handleExportCsv = () => {
    const params = new URLSearchParams({ format: "csv" });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    window.open(`/api/candidates/analytics/export?${params.toString()}`, "_blank");
  };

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
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-center">
        <p className="text-sm text-[var(--destructive)]">
          {error ?? "Aucune donnée"}
        </p>
      </div>
    );
  }

  const chartData = data.viewsOverTime.map(({ date, count }) => ({
    date: formatDate(date),
    fullDate: date,
    vues: count,
  }));

  const periodLabel =
    data.periodStart && data.periodEnd
      ? `${formatDate(data.periodStart)} – ${formatDate(data.periodEnd)}`
      : "30 derniers jours";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-[var(--muted-foreground)]">Du</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
          />
          <label className="text-sm text-[var(--muted-foreground)]">Au</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
          />
          <Button type="button" variant="secondary" size="sm" onClick={handleApplyRange}>
            Appliquer
          </Button>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleExportCsv}>
          Export CSV
        </Button>
      </div>

      {(data.benchmark || data.goalProgress) && (
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardHeader>
            <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Comparaison & objectifs</h3>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.benchmark && (
              <p className="text-sm text-[var(--muted-foreground)]">
                Moyenne plateforme : <span className="font-medium text-[var(--foreground)]">{data.benchmark.platformAvgViews}</span> vues par profil
                {data.benchmark.platformAvgScore != null && (
                  <> · Score moyen : <span className="font-medium text-[var(--foreground)]">{data.benchmark.platformAvgScore}/100</span></>
                )}
                {" "}({data.benchmark.platformCandidatesCount} candidats actifs).
              </p>
            )}
            {data.goalProgress && (
              <p className="text-sm text-[var(--muted-foreground)]">
                Objectif : <span className="font-medium text-[var(--foreground)]">{data.goalProgress.current}</span> / {data.goalProgress.target} vues sur la période
                {data.goalProgress.current >= data.goalProgress.target && (
                  <span className="ml-2 text-emerald-600">✓ Atteint</span>
                )}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {data.improvementSuggestions && data.improvementSuggestions.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <h3 className="text-base font-semibold">Suggestions d’amélioration</h3>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc space-y-1 text-sm text-[var(--muted-foreground)]">
              {data.improvementSuggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardHeader className="pb-2">
            <h3 className="text-sm font-medium text-[var(--muted-foreground)]">
              Vues du profil
            </h3>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-[var(--foreground)]">
              {data.profileViewsCount}
            </p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              Total des consultations
            </p>
          </CardContent>
        </Card>
        {data.profileScore != null && (
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardHeader className="pb-2">
              <h3 className="text-sm font-medium text-[var(--muted-foreground)]">
                Score de profil
              </h3>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tabular-nums text-[var(--foreground)]">
                {data.profileScore}/100
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Évaluation automatique
              </p>
            </CardContent>
          </Card>
        )}
        {typeof data.profileCompleteness === "number" && (
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardHeader className="pb-2">
              <h3 className="text-sm font-medium text-[var(--muted-foreground)]">
                Complétude
              </h3>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tabular-nums text-[var(--foreground)]">
                {data.profileCompleteness} %
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Profil rempli
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
        <CardHeader>
          <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Vues sur la période</h3>
          <p className="text-sm text-[var(--muted-foreground)]">
            {periodLabel}
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fillVues" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={24}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border)",
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullDate
                      ? formatDate(payload[0].payload.fullDate)
                      : ""
                  }
                  formatter={(value: number | undefined) => [
                    `${value ?? 0} vue(s)`,
                    "Vues",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="vues"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fill="url(#fillVues)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
        <CardHeader>
          <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Entreprises intéressées</h3>
          <p className="text-sm text-[var(--muted-foreground)]">
            Sociétés ayant consulté votre profil (recruteurs identifiés)
          </p>
        </CardHeader>
        <CardContent>
          {data.companiesInterested.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">
              Aucune entreprise identifiée pour l’instant. Les vues depuis un compte recruteur apparaîtront ici.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {data.companiesInterested.map((c) => (
                <li
                  key={c.companyId}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                >
                  <span className="font-medium text-[var(--foreground)]">
                    {c.companyName}
                  </span>
                  <span className="text-sm text-[var(--muted-foreground)]">
                    {c.viewCount} vue{c.viewCount > 1 ? "s" : ""} ·{" "}
                    {new Date(c.lastViewedAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
