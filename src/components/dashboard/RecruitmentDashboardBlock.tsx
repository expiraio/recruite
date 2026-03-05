"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Briefcase,
  FileText,
  Users,
  Clock,
  TrendingUp,
  Globe,
  Banknote,
  Download,
  MessageCircle,
  Palette,
  Target,
  Plus,
  Trash2,
  Check,
  X,
  UserPlus,
  CircleAlert,
  Calendar,
  MessageSquare,
  RefreshCw,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip as UiTooltip } from "@/components/ui/tooltip";
import { toast } from "sonner";

type RecruitmentStats = {
  periodDays: number;
  scope?: "me" | "company";
  hasCompany?: boolean;
  postesOuverts: number;
  postesFermes: number;
  postesBrouillon: number;
  totalCandidatures: number;
  candidaturesPostulees: number;
  funnel: Record<string, number>;
  funnelLabels: Record<string, string>;
  volumeBySource: { source: string; count: number }[];
  conversionBySource?: Array<{ source: string; total: number; hired: number; hiredRatePercent: number | null }>;
  attributionBySource?: Array<{ source: string; count: number; totalCostCents: number; costPerApplicationCents: number | null }>;
  volumeByAgency?: { agencyId: string; agencyName: string; count: number }[];
  referredCount?: number;
  candidatsEnAttente: number;
  staleDays: number;
  npsAverage?: number | null;
  npsResponseCount?: number;
  timeToHireDaysAvg?: number | null;
  timeToHireCount?: number;
  totalCostCents?: number;
  costPerHireCents?: number | null;
  dei?: {
    totalWithConsent: number;
    byGender: Record<string, { total: number; hired: number }>;
    byStage?: Record<string, Record<string, number>>;
    goals?: Array<{ id: string; dimension: string; dimensionValue: string; targetPercentage: number; deadline: string | null }>;
    goalProgress?: Array<{
      goalId: string;
      dimension: string;
      dimensionValue: string;
      targetPercentage: number;
      actualPercentage: number | null;
      totalHiredWithConsent: number;
      met: boolean;
    }>;
  };
  blindFirstEquity?: {
    totalBlind: number;
    interestBeforeReveal: number;
    percentInterestBeforeReveal: number;
  };
  forecast?: {
    bottleneck?: { fromStage: string; toStage: string; fromLabel: string; toLabel: string; conversionRate: number };
    openOffersEstimate?: Array<{ offerId: string; title: string; publishedAt: string; estimatedCloseAt: string }>;
  };
};

const FUNNEL_ORDER = ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"];
const BAR_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--muted-foreground)",
];

function sourceLabel(source: string): string {
  if (!source || source === "direct") return "Direct / Non renseigné";
  return source;
}

const GENDER_LABELS: Record<string, string> = {
  male: "Homme",
  female: "Femme",
  non_binary: "Non binaire",
  prefer_not_to_say: "Ne pas préciser",
  unspecified: "Non renseigné",
};

export function RecruitmentDashboardBlock() {
  const [data, setData] = useState<RecruitmentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [scope, setScope] = useState<"me" | "company">("me");
  const [deiGoalFormOpen, setDeiGoalFormOpen] = useState(false);
  const [deiGoalSubmitting, setDeiGoalSubmitting] = useState(false);
  const [deiGoalForm, setDeiGoalForm] = useState({
    dimensionValue: "female",
    targetPercentage: 40,
    deadline: "",
  });
  const [deiGoalDeletingId, setDeiGoalDeletingId] = useState<string | null>(null);
  const [nlQuery, setNlQuery] = useState("");
  const [nlAnswer, setNlAnswer] = useState<string | null>(null);
  const [nlData, setNlData] = useState<{
    funnel?: Array<{ stage: string; count: number }>;
    total?: number;
    volumeBySource?: Array<{ source: string; count: number }>;
    dei?: { totalWithConsent: number; byGender: Record<string, { total: number; hired: number }> };
    bottleneck?: { fromStage: string; toStage: string; fromLabel: string; toLabel: string; conversionRate: number };
    openOffersEstimate?: Array<{ offerId: string; title: string; publishedAt: string; estimatedCloseAt: string }>;
  } | null>(null);
  const [nlChartType, setNlChartType] = useState<string | null>(null);
  const [nlLoading, setNlLoading] = useState(false);

  const cacheRef = useRef<{ key: string; at: number } | null>(null);
  const CACHE_MS = 60_000;

  const fetchStats = useCallback((force?: boolean) => {
    const key = `${days}-${scope}`;
    if (!force && cacheRef.current?.key === key && Date.now() - cacheRef.current.at < CACHE_MS) return;
    setLoading(true);
    fetch(`/api/recruiters/recruitment-stats?days=${days}&scope=${scope}`)
      .then((r) => {
        if (!r.ok) {
          return r.json().catch(() => ({})).then((data: { error?: string }) => {
            throw new Error(data.error ?? "Impossible de charger les statistiques recrutement.");
          });
        }
        return r.json();
      })
      .then((d) => {
        setData(d);
        cacheRef.current = { key, at: Date.now() };
      })
      .catch((e: Error) => setError(e?.message ?? "Impossible de charger les statistiques recrutement."))
      .finally(() => setLoading(false));
  }, [days, scope]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onPeriodChange = (newDays: number) => {
    setDays(newDays);
    setLoading(true);
  };

  async function addDeiGoal() {
    if (deiGoalSubmitting || !data?.hasCompany) return;
    setDeiGoalSubmitting(true);
    try {
      const res = await fetch("/api/recruiters/company/dei-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dimension: "gender",
          dimensionValue: deiGoalForm.dimensionValue,
          targetPercentage: deiGoalForm.targetPercentage,
          deadline: deiGoalForm.deadline.trim() || undefined,
        }),
      });
      const err = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((err as { error?: string }).error ?? "Erreur lors de l'ajout de l'objectif");
        return;
      }
      toast.success("Objectif DEI ajouté");
      setDeiGoalFormOpen(false);
      setDeiGoalForm({ dimensionValue: "female", targetPercentage: 40, deadline: "" });
      fetchStats(true);
    } finally {
      setDeiGoalSubmitting(false);
    }
  }

  async function deleteDeiGoal(goalId: string) {
    if (deiGoalDeletingId) return;
    setDeiGoalDeletingId(goalId);
    try {
      const res = await fetch(`/api/recruiters/company/dei-goals/${goalId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((data as { error?: string }).error ?? "Erreur lors de la suppression. Réessayez.");
        return;
      }
      toast.success("Objectif supprimé");
      fetchStats(true);
    } finally {
      setDeiGoalDeletingId(null);
    }
  }

  async function submitNlQuery() {
    if (!nlQuery.trim() || nlLoading) return;
    setNlLoading(true);
    setNlAnswer(null);
    setNlData(null);
    setNlChartType(null);
    try {
      const res = await fetch(
        `/api/recruiters/recruitment-stats/nl-query?q=${encodeURIComponent(nlQuery.trim())}&days=${days}&scope=${scope}`
      );
      const json = await res.json().catch(() => ({}));
      setNlAnswer(json.answer ?? "Aucune réponse.");
      setNlData(json.data ?? null);
      setNlChartType(json.chartType ?? null);
    } finally {
      setNlLoading(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="h-9 w-32 animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="h-9 w-40 animate-pulse rounded-xl bg-[var(--muted)]" />
        </div>
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--muted)]/50" />
        </div>
        <p className="text-center text-sm text-[var(--muted-foreground)]">Chargement des indicateurs…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <p className="text-[var(--muted-foreground)]">{error ?? "Aucune donnée"}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 gap-2"
            onClick={() => { setError(null); fetchStats(true); }}
            aria-label="Réessayer de charger les indicateurs"
          >
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  const funnelChartData = FUNNEL_ORDER.map((key) => ({
    key,
    label: data.funnelLabels[key] ?? key,
    count: data.funnel[key] ?? 0,
  })).filter((d) => d.count > 0 || ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"].includes(d.key));

  return (
    <div className="space-y-6">
      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-2 text-sm text-[var(--muted-foreground)]">
          <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
          Mise à jour des indicateurs…
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-[var(--foreground)]">Période</label>
        <select
          value={days}
          onChange={(e) => onPeriodChange(Number(e.target.value))}
          className="rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--foreground)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
        >
          <option value={7}>7 derniers jours</option>
          <option value={30}>30 derniers jours</option>
          <option value={90}>90 derniers jours</option>
        </select>
        {data.hasCompany && (
          <>
            <span className="text-sm text-[var(--muted-foreground)]">·</span>
            <select
              value={scope}
              onChange={(e) => { setScope(e.target.value as "me" | "company"); setLoading(true); }}
              className="rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--foreground)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
            >
              <option value="me">Mes postes</option>
              <option value="company">Toute l&apos;entreprise</option>
            </select>
          </>
        )}
        <span className="text-xs text-[var(--muted-foreground)]">Cache 1 min</span>
        <UiTooltip content="Actualiser les indicateurs" side="bottom">
          <button
            type="button"
            onClick={() => fetchStats(true)}
            disabled={loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-50"
            aria-label="Actualiser les indicateurs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </UiTooltip>
        <a
          href={`/api/recruiters/recruitment-stats/export?days=${days}&scope=${scope}`}
          download
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
        >
          <Download className="h-4 w-4" />
          Exporter COMEX (CSV)
        </a>
      </div>

      <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[var(--muted-foreground)]" />
            <span className="text-sm font-semibold text-[var(--foreground)]">Question en langage naturel</span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Ex. : « Quel est le délai d&apos;embauche ? », « Coûts recrutement », « Candidats en attente »
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), submitNlQuery())}
              placeholder="Posez une question sur vos indicateurs..."
              className="min-w-[200px] flex-1 rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={submitNlQuery}
              disabled={nlLoading || !nlQuery.trim()}
            >
              {nlLoading ? "Recherche…" : "Rechercher"}
            </Button>
          </div>
          {nlAnswer != null && (
            <p className="text-sm text-[var(--foreground)]">
              {nlAnswer.split(/\*\*(.*?)\*\*/g).map((part, i) =>
                i % 2 === 1 ? <strong key={i}>{part}</strong> : part
              )}
            </p>
          )}
          {nlChartType === "funnel" && nlData?.funnel && Array.isArray(nlData.funnel) && nlData.funnel.length > 0 && (
            <div className="mt-3 h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nlData.funnel} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }}
                    formatter={(value: number | undefined) => [value ?? 0, "Candidatures"]}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} name="Candidatures" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {nlChartType === "sources" && nlData?.volumeBySource && Array.isArray(nlData.volumeBySource) && nlData.volumeBySource.length > 0 && (
            <div className="mt-3 h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={nlData.volumeBySource.map((d) => ({ ...d, label: sourceLabel(d.source) }))}
                  margin={{ top: 8, right: 8, left: 0, bottom: 24 }}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis type="category" dataKey="label" width={100} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }}
                    formatter={(value: number | undefined) => [value ?? 0, "Candidatures"]}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="count" fill="var(--chart-2)" radius={[0, 4, 4, 0]} name="Candidatures" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {nlChartType === "dei" && nlData?.dei?.byGender && Object.keys(nlData.dei.byGender).length > 0 && (
            <div className="mt-3 h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.entries(nlData.dei.byGender).map(([key, val]) => ({
                    label: GENDER_LABELS[key] ?? key,
                    candidatures: val?.total ?? 0,
                    embauchés: val?.hired ?? 0,
                  }))}
                  margin={{ top: 8, right: 8, left: 0, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }}
                  />
                  <Bar dataKey="candidatures" fill="var(--chart-1)" radius={[4, 4, 0, 0]} name="Candidatures" />
                  <Bar dataKey="embauchés" fill="var(--chart-3)" radius={[4, 4, 0, 0]} name="Embauchés" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {nlChartType === "forecast" && nlData && (nlData.bottleneck || (nlData.openOffersEstimate && nlData.openOffersEstimate.length > 0)) && (
            <div className="mt-3 space-y-2">
              {nlData.bottleneck && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm">
                  <CircleAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <div>
                    <p className="font-medium text-[var(--foreground)]">Goulot d&apos;étranglement</p>
                    <p className="text-[var(--muted-foreground)]">
                      {nlData.bottleneck.fromLabel} → {nlData.bottleneck.toLabel} (taux de conversion {nlData.bottleneck.conversionRate} %)
                    </p>
                  </div>
                </div>
              )}
              {nlData.openOffersEstimate && nlData.openOffersEstimate.length > 0 && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 px-3 py-2 text-sm">
                  <p className="font-medium text-[var(--foreground)] mb-1.5">Clôture estimée</p>
                  <ul className="space-y-1 text-[var(--muted-foreground)]">
                    {nlData.openOffersEstimate.slice(0, 5).map((o) => (
                      <li key={o.offerId} className="flex justify-between gap-2">
                        <span className="truncate">{o.title}</span>
                        <span className="shrink-0">{o.estimatedCloseAt ? new Date(o.estimatedCloseAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—"}</span>
                      </li>
                    ))}
                    {nlData.openOffersEstimate.length > 5 && (
                      <li className="text-xs">+ {nlData.openOffersEstimate.length - 5} autre(s) offre(s)</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Postes ouverts</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.postesOuverts}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {data.postesFermes} fermés · {data.postesBrouillon} brouillons
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Candidatures</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.totalCandidatures}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  sur la période
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--muted-foreground)]">Embauchés</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                  {data.funnel["hired"] ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Refusés : {data.funnel["rejected"] ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Link href="/dashboard/applications?stale=1" className="block transition-opacity hover:opacity-90" aria-label="Voir les candidatures">
          <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Clock className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">En attente</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                    {data.candidatsEnAttente}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    sans mise à jour depuis {data.staleDays} j+
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        {(data.totalCostCents != null || data.costPerHireCents != null) && (
          <>
            <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400">
                    <Banknote className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--muted-foreground)]">Coût total (période)</p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                      {((data.totalCostCents ?? 0) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} €
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      Saisir les coûts dans chaque fiche offre
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            {data.costPerHireCents != null && data.costPerHireCents > 0 && (
              <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400">
                      <Banknote className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">Coût par recrutement</p>
                      <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                        {(data.costPerHireCents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} €
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Total / {data.funnel["hired"] ?? 0} embauché{(data.funnel["hired"] ?? 0) > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
        {(data.npsResponseCount ?? 0) > 0 && (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <MessageCircle className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">NPS candidats</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                    {data.npsAverage != null ? data.npsAverage.toFixed(1) : "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    {data.npsResponseCount} réponse{(data.npsResponseCount ?? 0) > 1 ? "s" : ""} (après refus ou embauche)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        {(data.dei?.totalWithConsent ?? 0) > 0 && (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400">
                  <Palette className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Diversité (anonymisées)</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                    {data.dei?.totalWithConsent ?? 0}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    candidatures avec consentement sur la période
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
        <CardHeader>
          <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Pipeline candidatures</h3>
          <p className="text-sm text-[var(--muted-foreground)]">
            Répartition par étape (période : {data.periodDays} jours)
          </p>
        </CardHeader>
        <CardContent>
          {funnelChartData.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">
              Aucune candidature sur la période.
            </p>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnelChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 120, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={115}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "var(--radius)",
                      border: "1px solid var(--border)",
                    }}
                    formatter={(value: number | undefined) => [`${value ?? 0}`, "Candidatures"]}
                  />
                  <Bar dataKey="count" name="Candidatures" radius={[0, 4, 4, 0]} maxBarSize={32}>
                    {funnelChartData.map((_, index) => (
                      <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader>
            <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Volume par source</h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Origine des candidatures (UTM / source)
            </p>
          </CardHeader>
          <CardContent>
            {data.volumeBySource.length === 0 && (data.referredCount ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted-foreground)]">
                Aucune donnée de source sur la période.
              </p>
            ) : (
              <ul className="space-y-2">
                {(data.referredCount ?? 0) > 0 && (
                  <li
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                      <UserPlus className="h-4 w-4 text-[var(--muted-foreground)]" />
                      Cooptation
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
                      {data.referredCount}
                    </span>
                  </li>
                )}
                {data.volumeBySource.map(({ source, count }) => (
                  <li
                    key={source}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                      <Globe className="h-4 w-4 text-[var(--muted-foreground)]" />
                      {sourceLabel(source)}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">
                      {count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        {(data.volumeByAgency?.length ?? 0) > 0 && (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
            <CardHeader>
              <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Candidatures par agence</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Candidatures attribuées à une agence (AgencyHub)
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {data.volumeByAgency!.map(({ agencyId, agencyName, count }) => (
                  <li
                    key={agencyId}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2"
                  >
                    <span className="text-sm font-medium text-[var(--foreground)]">{agencyName}</span>
                    <span className="text-sm font-semibold tabular-nums text-[var(--foreground)]">{count}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        {((data.conversionBySource?.length ?? 0) > 0 || (data.attributionBySource?.length ?? 0) > 0) && (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)] lg:col-span-2">
            <CardHeader>
              <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Attribution & ROI par source</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Taux d&apos;embauche et coût par candidature par canal (coûts issus des annonces multiposting)
              </p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      <th className="pb-2 pr-4 text-left font-medium text-[var(--foreground)]">Source</th>
                      <th className="pb-2 pr-4 text-right font-medium text-[var(--foreground)]">Candidatures</th>
                      <th className="pb-2 pr-4 text-right font-medium text-[var(--foreground)]">Embauchés</th>
                      <th className="pb-2 pr-4 text-right font-medium text-[var(--foreground)]">Taux embauche</th>
                      <th className="pb-2 pr-4 text-right font-medium text-[var(--foreground)]">Coût total</th>
                      <th className="pb-2 text-right font-medium text-[var(--foreground)]">Coût / candidature</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.attributionBySource ?? data.conversionBySource ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-[var(--muted-foreground)]">
                          Aucune donnée sur la période.
                        </td>
                      </tr>
                    ) : (
                      (data.attributionBySource ?? []).map((row) => {
                        const conv = data.conversionBySource?.find((c) => c.source === row.source);
                        return (
                          <tr key={row.source} className="border-b border-[var(--border)]/50">
                            <td className="py-2 pr-4 font-medium text-[var(--foreground)]">{sourceLabel(row.source)}</td>
                            <td className="py-2 pr-4 text-right tabular-nums text-[var(--foreground)]">{row.count}</td>
                            <td className="py-2 pr-4 text-right tabular-nums text-[var(--foreground)]">{conv?.hired ?? "—"}</td>
                            <td className="py-2 pr-4 text-right tabular-nums text-[var(--foreground)]">
                              {conv?.hiredRatePercent != null ? `${conv.hiredRatePercent} %` : "—"}
                            </td>
                            <td className="py-2 pr-4 text-right tabular-nums text-[var(--foreground)]">
                              {row.totalCostCents > 0 ? `${(row.totalCostCents / 100).toFixed(2)} €` : "—"}
                            </td>
                            <td className="py-2 text-right tabular-nums text-[var(--foreground)]">
                              {row.costPerApplicationCents != null ? `${(row.costPerApplicationCents / 100).toFixed(2)} €` : "—"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader>
            <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Résumé</h3>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[var(--muted-foreground)]">
            <p>
              <strong className="text-[var(--foreground)]">{data.postesOuverts}</strong> offres publiées,{" "}
              <strong className="text-[var(--foreground)]">{data.totalCandidatures}</strong> candidatures reçues,{" "}
              <strong className="text-[var(--foreground)]">{data.funnel["hired"] ?? 0}</strong> embauchés.
            </p>
            {(data.timeToHireCount ?? 0) > 0 && data.timeToHireDaysAvg != null && (
              <p>
                Délai moyen de recrutement : <strong className="text-[var(--foreground)]">{data.timeToHireDaysAvg} jours</strong>
                {" "}({data.timeToHireCount} embauche{(data.timeToHireCount ?? 0) > 1 ? "s" : ""}).
              </p>
            )}
            {data.candidatsEnAttente > 0 && (
              <p>
                <Users className="mr-1 inline h-4 w-4" />
                {data.candidatsEnAttente} candidature(s) en cours sans mise à jour depuis plus de {data.staleDays} jours —{" "}
                <Link href="/dashboard/applications?stale=1" className="font-medium text-[var(--primary)] underline hover:no-underline">
                  voir les candidatures
                </Link>
                {" "}pour les relancer ou clôturer.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {data.forecast && (data.forecast.bottleneck || (data.forecast.openOffersEstimate?.length ?? 0) > 0) && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader>
            <h3 className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[var(--primary)]" />
              Prévisions
            </h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Goulot d&apos;étranglement du pipeline et clôture estimée des offres ouvertes (à partir du délai moyen de recrutement).
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.forecast.bottleneck && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
                <CircleAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-medium text-[var(--foreground)]">Goulot d&apos;étranglement</p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    La transition <strong>{data.forecast.bottleneck.fromLabel}</strong> → <strong>{data.forecast.bottleneck.toLabel}</strong> a le plus faible taux de conversion sur la période ({data.forecast.bottleneck.conversionRate} %). C&apos;est l&apos;étape qui ralentit le plus le pipeline.
                  </p>
                </div>
              </div>
            )}
            {(data.forecast.openOffersEstimate?.length ?? 0) > 0 && (
              <div>
                <p className="text-sm font-medium text-[var(--foreground)] mb-2">Clôture estimée des offres ouvertes</p>
                <ul className="space-y-2">
                  {data.forecast.openOffersEstimate!.map((o) => (
                    <li
                      key={o.offerId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 px-3 py-2"
                    >
                      <span className="font-medium text-[var(--foreground)] truncate max-w-[200px] sm:max-w-none" title={o.title}>
                        {o.title}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                        <Calendar className="h-4 w-4" />
                        Clôture estimée : {new Date(o.estimatedCloseAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {(data.dei?.totalWithConsent ?? 0) > 0 && data.dei?.byGender && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Diversité — répartition par genre</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Candidatures avec consentement (anonymisées, agrégat uniquement)
              </p>
            </div>
            <a
              href={`/api/recruiters/recruitment-stats/dei-export?days=${days}&scope=${scope}`}
              download
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] hover:border-[var(--primary)]/30 focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 focus:ring-offset-[var(--background)]"
            >
              <Download className="h-4 w-4" />
              Exporter BDES / Index égalité
            </a>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="pb-2 text-left font-medium text-[var(--muted-foreground)]">Genre</th>
                    <th className="pb-2 text-right font-medium text-[var(--muted-foreground)]">Candidatures</th>
                    <th className="pb-2 text-right font-medium text-[var(--muted-foreground)]">Embauchés</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(data.dei?.byGender ?? {})
                    .filter(([, v]) => v.total > 0)
                    .map(([key, v]) => (
                      <tr key={key} className="border-b border-[var(--border)]/50">
                        <td className="py-2 font-medium text-[var(--foreground)]">{GENDER_LABELS[key] ?? key}</td>
                        <td className="py-2 text-right tabular-nums">{v.total}</td>
                        <td className="py-2 text-right tabular-nums">{v.hired}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {Object.values(data.dei?.byGender ?? {}).every((v) => v.total === 0) && (
                <p className="py-4 text-center text-sm text-[var(--muted-foreground)]">
                  Aucune répartition par genre sur la période.
                </p>
              )}
            </div>
            {data.dei?.byStage && Object.keys(data.dei.byStage).length > 0 && (
              <div className="mt-6 pt-6 border-t border-[var(--border)]">
                <p className="text-sm font-medium text-[var(--foreground)] mb-2">Répartition par étape du pipeline</p>
                <p className="text-xs text-[var(--muted-foreground)] mb-3">
                  Permet d&apos;identifier un goulot (étape où la diversité baisse).
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)]">
                        <th className="pb-2 text-left font-medium text-[var(--muted-foreground)]">Étape</th>
                        {["male", "female", "non_binary", "prefer_not_to_say", "unspecified"].map((key) => (
                          <th key={key} className="pb-2 text-right font-medium text-[var(--muted-foreground)]">{GENDER_LABELS[key] ?? key}</th>
                        ))}
                        <th className="pb-2 text-right font-medium text-[var(--muted-foreground)]">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const rows = FUNNEL_ORDER.filter((stage) => data.dei!.byStage![stage]).map((stage) => {
                          const row = data.dei!.byStage![stage]!;
                          const total = Object.values(row).reduce((s, n) => s + n, 0);
                          return total > 0 ? { stage, row, total } : null;
                        }).filter(Boolean) as Array<{ stage: string; row: Record<string, number>; total: number }>;
                        if (rows.length === 0) {
                          return (
                            <tr>
                              <td colSpan={7} className="py-6 text-center text-sm text-[var(--muted-foreground)]">
                                Aucune donnée par étape sur la période.
                              </td>
                            </tr>
                          );
                        }
                        return rows.map(({ stage, row, total }) => (
                          <tr key={stage} className="border-b border-[var(--border)]/50">
                            <td className="py-2 font-medium text-[var(--foreground)]">{data.funnelLabels[stage] ?? stage}</td>
                            {(["male", "female", "non_binary", "prefer_not_to_say", "unspecified"] as const).map((key) => (
                              <td key={key} className="py-2 text-right tabular-nums">{row[key] ?? 0}</td>
                            ))}
                            <td className="py-2 text-right tabular-nums font-medium">{total}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {data.blindFirstEquity && data.blindFirstEquity.totalBlind > 0 && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader>
            <h3 className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
              <EyeOff className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Blind First — score d&apos;équité
            </h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Candidatures en mode anonyme : part pour lesquelles vous avez exprimé un intérêt (présélection / entretien) avant de révéler l&apos;identité.
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-baseline gap-4">
              <div>
                <span className="text-2xl font-bold text-[var(--foreground)] tabular-nums">{data.blindFirstEquity.percentInterestBeforeReveal} %</span>
                <span className="ml-1 text-sm text-[var(--muted-foreground)]">révélations après intérêt</span>
              </div>
              <div className="text-sm text-[var(--muted-foreground)]">
                {data.blindFirstEquity.interestBeforeReveal} / {data.blindFirstEquity.totalBlind} candidatures anonymes
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {data.hasCompany && (data.dei?.goalProgress?.length ?? 0) > 0 && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
                <Target className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                Objectifs DEI
              </h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Cibles de diversité (part des embauches avec consentement sur la période)
              </p>
            </div>
            {scope === "company" && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setDeiGoalFormOpen((o) => !o)}
              >
                {deiGoalFormOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {deiGoalFormOpen ? "Annuler" : "Ajouter un objectif"}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {scope !== "company" && (
              <p className="text-sm text-[var(--muted-foreground)] rounded-lg bg-[var(--muted)]/50 px-3 py-2">
                Passez en vue &quot;Toute l&apos;entreprise&quot; pour gérer les objectifs DEI.
              </p>
            )}
            <ul className="space-y-3">
              {(data.dei?.goalProgress ?? []).map((p) => (
                <li
                  key={p.goalId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 px-4 py-3"
                >
                  <span className="font-medium text-[var(--foreground)]">
                    {GENDER_LABELS[p.dimensionValue] ?? p.dimensionValue} — objectif {p.targetPercentage} %
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm tabular-nums text-[var(--muted-foreground)]">
                      Réel : {p.actualPercentage != null ? `${p.actualPercentage} %` : "—"}
                      {p.totalHiredWithConsent > 0 && (
                        <span className="ml-1 text-xs">({p.totalHiredWithConsent} embauchés)</span>
                      )}
                    </span>
                    {p.met ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="h-3 w-3" /> Atteint
                      </span>
                    ) : (
                      p.actualPercentage != null && (
                        <span className="text-xs text-[var(--muted-foreground)]">En cours</span>
                      )
                    )}
                    {scope === "company" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-[var(--destructive)] hover:bg-[var(--destructive)]/10"
                        onClick={() => deleteDeiGoal(p.goalId)}
                        disabled={deiGoalDeletingId === p.goalId}
                        aria-label="Supprimer l'objectif"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {scope === "company" && deiGoalFormOpen && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
                <p className="text-sm font-medium text-[var(--foreground)]">Nouvel objectif (genre)</p>
                <div className="flex flex-wrap gap-3 items-end">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Genre ciblé</span>
                    <select
                      value={deiGoalForm.dimensionValue}
                      onChange={(e) => setDeiGoalForm((f) => ({ ...f, dimensionValue: e.target.value }))}
                      className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    >
                      <option value="female">Femme</option>
                      <option value="male">Homme</option>
                      <option value="non_binary">Non binaire</option>
                      <option value="prefer_not_to_say">Ne pas préciser</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Objectif %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={deiGoalForm.targetPercentage}
                      onChange={(e) =>
                        setDeiGoalForm((f) => ({ ...f, targetPercentage: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }))
                      }
                      className="w-20 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Date limite (optionnel)</span>
                    <input
                      type="date"
                      value={deiGoalForm.deadline}
                      onChange={(e) => setDeiGoalForm((f) => ({ ...f, deadline: e.target.value }))}
                      className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </label>
                  <Button
                    size="sm"
                    onClick={addDeiGoal}
                    disabled={deiGoalSubmitting}
                    className="gap-1.5"
                  >
                    {deiGoalSubmitting ? "Ajout…" : "Enregistrer"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {data.hasCompany && scope === "company" && (data.dei?.goals?.length ?? 0) === 0 && (data.dei?.totalWithConsent ?? 0) > 0 && (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
          <CardContent className="py-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[var(--foreground)] flex items-center gap-2">
                  <Target className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  Objectifs DEI
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  Définissez des objectifs de diversité (ex. 40 % de femmes parmi les embauches) et suivez la progression.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setDeiGoalFormOpen((o) => !o)}
              >
                {deiGoalFormOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {deiGoalFormOpen ? "Annuler" : "Ajouter un objectif"}
              </Button>
            </div>
            {deiGoalFormOpen && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4 space-y-3">
                <p className="text-sm font-medium text-[var(--foreground)]">Nouvel objectif (genre)</p>
                <div className="flex flex-wrap gap-3 items-end">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Genre ciblé</span>
                    <select
                      value={deiGoalForm.dimensionValue}
                      onChange={(e) => setDeiGoalForm((f) => ({ ...f, dimensionValue: e.target.value }))}
                      className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    >
                      <option value="female">Femme</option>
                      <option value="male">Homme</option>
                      <option value="non_binary">Non binaire</option>
                      <option value="prefer_not_to_say">Ne pas préciser</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Objectif %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={deiGoalForm.targetPercentage}
                      onChange={(e) =>
                        setDeiGoalForm((f) => ({ ...f, targetPercentage: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }))
                      }
                      className="w-20 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">Date limite (optionnel)</span>
                    <input
                      type="date"
                      value={deiGoalForm.deadline}
                      onChange={(e) => setDeiGoalForm((f) => ({ ...f, deadline: e.target.value }))}
                      className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </label>
                  <Button size="sm" onClick={addDeiGoal} disabled={deiGoalSubmitting} className="gap-1.5">
                    {deiGoalSubmitting ? "Ajout…" : "Enregistrer"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
