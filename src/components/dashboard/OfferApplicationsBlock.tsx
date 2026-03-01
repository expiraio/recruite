"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, MapPin, Briefcase, ChevronRight, Download, EyeOff, Eye, List, LayoutGrid, Star, Sparkles, Check, AlertTriangle, Columns3, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";

type ApplicationItem = {
  id: string;
  status: string;
  message: string | null;
  pipelineStage: string | null;
  blindMode: boolean;
  identityRevealedAt: string | null;
  createdAt: string;
  applicationSource: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  screeningAnswers?: Record<string, string> | null;
  screeningKnockout?: boolean;
  candidate: {
    id: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    expectedSalaryMin?: number | null;
    expectedSalaryMax?: number | null;
  };
};

const PIPELINE_STAGE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "— Étape —" },
  { value: "viewed", label: "En cours d'examen" },
  { value: "shortlisted", label: "Présélectionné" },
  { value: "interview", label: "Entretien" },
  { value: "offer", label: "Offre" },
  { value: "hired", label: "Embauché" },
  { value: "rejected", label: "Refusé" },
];

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

type SortOption = "date" | "name" | "scoreDesc" | "scoreAsc";
type ScoreFilterValue = "" | "80" | "70" | "50" | "any";

function getAppMatchScore(
  app: ApplicationItem,
  matchByCandidateId: Record<string, { overallScore?: number; matchReel?: { overall: number } } | "loading">
): number | null {
  if (app.blindMode || !app.candidate?.id) return null;
  const m = matchByCandidateId[app.candidate.id];
  if (m === "loading" || !m) return null;
  const overall = m.matchReel?.overall ?? m.overallScore;
  if (overall == null) return null;
  return overall <= 1 ? overall * 100 : overall;
}

const SCORE_FILTER_OPTIONS: { value: ScoreFilterValue; label: string }[] = [
  { value: "", label: "Tous les scores" },
  { value: "80", label: "≥ 80 %" },
  { value: "70", label: "≥ 70 %" },
  { value: "50", label: "≥ 50 %" },
  { value: "any", label: "Avec score uniquement" },
];

export function OfferApplicationsBlock({
  jobOfferId,
  offerTitle,
  screeningQuestions: offerScreeningQuestions = null,
  className = "",
}: {
  jobOfferId: string;
  offerTitle?: string;
  screeningQuestions?: Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> | null;
  className?: string;
}) {
  const [list, setList] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [pipelineFilter, setPipelineFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("date");
  const [scoreMinFilter, setScoreMinFilter] = useState<ScoreFilterValue>("");
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null);
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [previewApp, setPreviewApp] = useState<ApplicationItem | null>(null);
  const [matchScore, setMatchScore] = useState<{
    overallScore?: number;
    explanation?: string;
    recommendations?: string[];
    matchReel?: {
      overall: number;
      skillsScore: number;
      workContextScore: number;
      trajectoryScore: number;
      strengths: string[];
      concerns: string[];
      alerts: string[];
      trajectorySummary?: { averageTenureMonths: number; totalJobs: number };
    };
  } | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "list" | "kanban">("cards");
  const [applicationNotes, setApplicationNotes] = useState<Array<{ id: string; content: string; createdAt: string }>>([]);
  const [noteInput, setNoteInput] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  /** Match scores for list: candidateId -> result or "loading" */
  const [matchByCandidateId, setMatchByCandidateId] = useState<Record<string, {
    overallScore?: number;
    matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number };
  } | "loading">>({});

  async function revealIdentity(applicationId: string) {
    setRevealingId(applicationId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revealIdentity: true }),
      });
      if (res.ok) {
        setPreviewApp(null);
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        const listRes = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications?${params}`);
        const data = await listRes.json().catch(() => ({}));
        setList(data.applications ?? []);
        toast.success("Identité révélée");
      }
    } finally {
      setRevealingId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications?${params}`)
      .then((r) => (r.ok ? r.json() : { applications: [] }))
      .then((data) => {
        if (!cancelled) setList(data.applications ?? []);
      })
      .catch(() => {
        if (!cancelled) setList([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [jobOfferId, statusFilter]);

  const sortedList = useMemo(() => {
    const arr = [...list];
    if (sortBy === "name") {
      arr.sort((a, b) => {
        const na = `${a.candidate.lastName} ${a.candidate.firstName}`.toLowerCase();
        const nb = `${b.candidate.lastName} ${b.candidate.firstName}`.toLowerCase();
        return na.localeCompare(nb);
      });
    } else if (sortBy === "scoreDesc" || sortBy === "scoreAsc") {
      arr.sort((a, b) => {
        const sa = getAppMatchScore(a, matchByCandidateId);
        const sb = getAppMatchScore(b, matchByCandidateId);
        const na = sa ?? -1;
        const nb = sb ?? -1;
        const scoreCmp = sortBy === "scoreDesc" ? nb - na : na - nb;
        if (scoreCmp !== 0) return scoreCmp;
        // Secondary sort by date (most recent first)
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return arr;
  }, [list, sortBy, matchByCandidateId]);

  const pipelineFilteredList = useMemo(() => {
    if (!pipelineFilter) return sortedList;
    return sortedList.filter((app) => (app.pipelineStage ?? "") === pipelineFilter);
  }, [sortedList, pipelineFilter]);

  const filteredList = useMemo(() => {
    if (!scoreMinFilter) return pipelineFilteredList;
    if (scoreMinFilter === "any") {
      return pipelineFilteredList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null);
    }
    const min = parseInt(scoreMinFilter, 10);
    return pipelineFilteredList.filter((app) => {
      const s = getAppMatchScore(app, matchByCandidateId);
      return s != null && s >= min;
    });
  }, [pipelineFilteredList, scoreMinFilter, matchByCandidateId]);

  const listForKanban = useMemo(() => {
    if (!scoreMinFilter) return sortedList;
    if (scoreMinFilter === "any") {
      return sortedList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null);
    }
    const min = parseInt(scoreMinFilter, 10);
    return sortedList.filter((app) => {
      const s = getAppMatchScore(app, matchByCandidateId);
      return s != null && s >= min;
    });
  }, [sortedList, scoreMinFilter, matchByCandidateId]);

  const kanbanData = useMemo(() => {
    const order = ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
    const byStage: Record<string, ApplicationItem[]> = {};
    order.forEach((s) => (byStage[s] = []));
    listForKanban.forEach((app) => {
      const s = (app.pipelineStage && (order as readonly string[]).includes(app.pipelineStage)) ? app.pipelineStage : "viewed";
      byStage[s].push(app);
    });
    return { order, byStage };
  }, [listForKanban]);

  const listCandidateIdsKey = useMemo(
    () => [...new Set(pipelineFilteredList.map((a: ApplicationItem) => a.candidate?.id).filter(Boolean))].sort().join(","),
    [pipelineFilteredList]
  );

  useEffect(() => {
    if (!previewApp?.candidate?.id || !jobOfferId || previewApp.blindMode) {
      setMatchScore(null);
      return;
    }
    setMatchLoading(true);
    setMatchScore(null);
    fetch(`/api/recruiters/candidates/${previewApp.candidate.id}/match?offerId=${jobOfferId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setMatchScore(data))
      .catch(() => setMatchScore(null))
      .finally(() => setMatchLoading(false));
  }, [previewApp?.candidate?.id, jobOfferId, previewApp?.blindMode]);

  useEffect(() => {
    if (!previewApp?.id || !jobOfferId) {
      setApplicationNotes([]);
      return;
    }
    fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/notes`)
      .then((r) => (r.ok ? r.json() : { notes: [] }))
      .then((data) => setApplicationNotes(data.notes ?? []))
      .catch(() => setApplicationNotes([]));
  }, [previewApp?.id, jobOfferId]);

  // Load match scores for list candidates (non-blind) with limited concurrency
  useEffect(() => {
    if (!jobOfferId || pipelineFilteredList.length === 0) return;
    const candidateIds = pipelineFilteredList
      .filter((app) => !app.blindMode && app.candidate?.id)
      .map((app) => app.candidate!.id);
    const idsToFetch = [...new Set(candidateIds)].filter((id) => matchByCandidateId[id] === undefined);
    if (idsToFetch.length === 0) return;

    const CONCURRENCY = 5;
    setMatchByCandidateId((prev) => {
      const next = { ...prev };
      idsToFetch.forEach((id) => { next[id] = "loading"; });
      return next;
    });

    const fetchOne = async (candidateId: string) => {
      try {
        const r = await fetch(`/api/recruiters/candidates/${candidateId}/match?offerId=${jobOfferId}`);
        const data = r.ok ? await r.json() : null;
        return { candidateId, data };
      } catch {
        return { candidateId, data: null };
      }
    };

    (async () => {
      const results: { candidateId: string; data: { overallScore?: number; matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number } } | null }[] = [];
      for (let i = 0; i < idsToFetch.length; i += CONCURRENCY) {
        const chunk = idsToFetch.slice(i, i + CONCURRENCY);
        const chunkResults = await Promise.all(chunk.map(fetchOne));
        results.push(...chunkResults);
      }
      setMatchByCandidateId((prev) => {
        const next = { ...prev };
        results.forEach(({ candidateId, data }) => {
          if (!data) {
            delete next[candidateId];
            return;
          }
          next[candidateId] = {
            overallScore: data.overallScore,
            matchReel: data.matchReel
              ? {
                  overall: data.matchReel.overall,
                  skillsScore: data.matchReel.skillsScore,
                  workContextScore: data.matchReel.workContextScore,
                  trajectoryScore: data.matchReel.trajectoryScore,
                }
              : undefined,
          };
        });
        return next;
      });
    })();
    // Only re-fetch when the set of candidate IDs in the list changes, not when matchByCandidateId updates
  }, [jobOfferId, listCandidateIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function updatePipelineStage(applicationId: string, pipelineStage: string | null) {
    setUpdatingStageId(applicationId);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage: pipelineStage || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        setList((prev) => prev.map((a) => (a.id === applicationId ? { ...a, pipelineStage: updated.pipelineStage } : a)));
        if (previewApp?.id === applicationId) setPreviewApp((p) => (p ? { ...p, pipelineStage: updated.pipelineStage } : null));
        toast.success(pipelineStage === "shortlisted" ? "Candidat présélectionné" : "Étape mise à jour");
      }
    } finally {
      setUpdatingStageId(null);
    }
  }

  function quickShortlist(app: ApplicationItem) {
    if (app.status !== "applied") return;
    updatePipelineStage(app.id, "shortlisted");
  }

  function exportCsv() {
    const toExport = filteredList;
    const hasScores = toExport.some((app) => getAppMatchScore(app, matchByCandidateId) != null);
    const headers = ["Nom", "Prénom", "Poste actuel", "Lieu", "Expérience (ans)", "Statut", "Étape", hasScores ? "Score match %" : "", "Source", "Présélection", "Message", "Date"].filter(Boolean);
    const rows = toExport.map((app) => {
      const score = getAppMatchScore(app, matchByCandidateId);
      const sourceLabel = app.applicationSource ?? (app.utmSource ? app.utmSource : null) ?? "—";
      const preselectLabel = app.screeningKnockout ? "Rejeté (présélection)" : "—";
      const base = [
        app.candidate.lastName,
        app.candidate.firstName,
        app.candidate.currentTitle ?? "",
        app.candidate.location ?? "",
        app.candidate.yearsOfExperience ?? "",
        app.status === "applied" ? "Postulé" : "Enregistré",
        app.pipelineStage ? PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage : "",
      ];
      if (hasScores) base.push(score != null ? String(score) : "");
      base.push(sourceLabel, preselectLabel, app.message ?? "", new Date(app.createdAt).toLocaleDateString("fr-FR"));
      return base;
    });
    const csv = [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candidatures-${offerTitle ? offerTitle.replace(/[^a-z0-9]/gi, "-").slice(0, 40) : jobOfferId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé");
  }

  const scoresLoadingCount = useMemo(
    () => pipelineFilteredList.filter((app) => !app.blindMode && app.candidate?.id && matchByCandidateId[app.candidate.id] === "loading").length,
    [pipelineFilteredList, matchByCandidateId]
  );
  const scoresLoadedCount = useMemo(
    () => pipelineFilteredList.filter((app) => getAppMatchScore(app, matchByCandidateId) != null).length,
    [pipelineFilteredList, matchByCandidateId]
  );

  if (loading && list.length === 0) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="h-6 w-48 animate-pulse rounded bg-muted" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <section id="candidatures" className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          <Tooltip content="Liste des candidatures pour cette offre. Filtrez par statut ou étape, consultez les scores de match et gérez le pipeline." side="bottom">
            <span>
              Candidatures ({list.length})
              {pipelineFilter && ` · ${pipelineFilteredList.length} à cette étape`}
              {(scoreMinFilter || pipelineFilter) && filteredList.length !== pipelineFilteredList.length && ` · ${filteredList.length} affichées`}
              {pipelineFilteredList.length > 0 && scoresLoadedCount > 0 && (
                <span className="text-sm font-normal text-[var(--muted-foreground)]">
                  {" "}({scoresLoadedCount} avec score)
                </span>
              )}
            </span>
          </Tooltip>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-muted/50 text-sm">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "" ? "bg-[var(--secondary)] text-[var(--primary)] shadow-sm" : "text-muted-foreground hover:bg-[var(--muted)]/50 hover:text-foreground"}`}
            >
              Toutes
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("applied")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm" : "text-muted-foreground hover:bg-[var(--muted)]/50 hover:text-foreground"}`}
            >
              Postulées
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("saved")}
              className={`rounded-md px-2 py-1 transition-colors ${statusFilter === "saved" ? "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)] shadow-sm" : "text-muted-foreground hover:bg-[var(--muted)]/50 hover:text-foreground"}`}
            >
              Enregistrées
            </button>
          </div>
          <select
            value={pipelineFilter}
            onChange={(e) => setPipelineFilter(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
            aria-label="Filtrer par étape du pipeline"
          >
            <option value="">Toutes les étapes</option>
            {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <Tooltip content="Afficher uniquement les candidatures avec un score de match supérieur ou égal au seuil" side="bottom">
            <select
              value={scoreMinFilter}
              onChange={(e) => setScoreMinFilter(e.target.value as ScoreFilterValue)}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Filtrer par score de match"
            >
              {SCORE_FILTER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Tooltip>
          <Tooltip content="Trier la liste : par date, nom ou score de match" side="bottom">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Trier les candidatures"
            >
              <option value="date">Plus récentes</option>
              <option value="name">Nom A–Z</option>
              <option value="scoreDesc">Meilleur match d&apos;abord</option>
              <option value="scoreAsc">Score croissant</option>
            </select>
          </Tooltip>
          <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-muted/50 text-sm">
            <Tooltip content="Vue cartes" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-md p-1.5 ${viewMode === "cards" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-muted-foreground hover:text-foreground"}`}
                aria-label="Vue cartes"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </Tooltip>
            <Tooltip content="Vue liste" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-muted-foreground hover:text-foreground"}`}
                aria-label="Vue liste"
              >
                <List className="h-4 w-4" />
              </button>
            </Tooltip>
            <Tooltip content="Vue Kanban (pipeline)" side="bottom">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`rounded-md p-1.5 ${viewMode === "kanban" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-muted-foreground hover:text-foreground"}`}
                aria-label="Vue Kanban"
              >
                <Columns3 className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
          {filteredList.length > 0 && (
            <Tooltip content="Télécharger la liste des candidatures en fichier CSV (Excel)" side="bottom">
              <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1.5">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </Tooltip>
          )}
        </div>
      </div>
      {(sortBy === "scoreDesc" || sortBy === "scoreAsc") && scoresLoadingCount > 0 && filteredList.length > 0 && (
        <p className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-2 text-sm text-[var(--muted-foreground)]">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" />
          Calcul des scores en cours… L&apos;ordre peut évoluer lorsque tous les scores sont chargés.
        </p>
      )}
      {list.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
              <Briefcase className="h-6 w-6 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-3 font-medium text-[var(--foreground)]">Aucune candidature pour le moment</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
              Les candidats qui postulent ou enregistrent cette offre apparaîtront ici. Partagez le lien de l&apos;offre pour accélérer les candidatures.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" className="rounded-full" asChild>
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
              <Button size="sm" className="rounded-full" asChild>
                <Link href="/dashboard/offers">Voir mes offres</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredList.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)] animate-fade-in">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <p className="font-medium text-[var(--foreground)]">Aucune candidature à afficher</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {scoreMinFilter
                ? "Aucune candidature ne correspond au filtre de score. Essayez un seuil plus bas (ex. ≥ 50 %) ou affichez tous les scores."
                : "Modifiez l&apos;étape du pipeline ou affichez toutes les candidatures pour voir la liste complète."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => { setPipelineFilter(""); setScoreMinFilter(""); }}>
                Réinitialiser les filtres
              </Button>
              {scoreMinFilter && (
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => setScoreMinFilter("")}>
                  Afficher tous les scores
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
        {viewMode === "kanban" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 overflow-x-auto pb-2">
            {kanbanData.order.map((stageKey) => {
              const stageLabel = PIPELINE_STAGE_OPTIONS.find((o) => o.value === stageKey)?.label ?? stageKey;
              const apps = kanbanData.byStage[stageKey] ?? [];
              return (
                <div
                  key={stageKey}
                  className="flex min-w-[180px] flex-col rounded-xl border border-[var(--border)] bg-[var(--card)]"
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-3 py-2">
                    <span className="text-sm font-semibold text-[var(--foreground)]">{stageLabel}</span>
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                      {apps.length}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-2 p-2 max-h-[calc(100vh-280px)] overflow-y-auto">
                    {apps.map((app) => {
                      const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
                      const matchPct = typeof matchData === "object" && matchData
                        ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
                        : null;
                      return (
                        <li key={app.id}>
                          <Card className="overflow-hidden transition-shadow hover:shadow-md">
                            <CardContent className="p-2">
                              <button
                                type="button"
                                onClick={() => setPreviewApp(app)}
                                className="flex w-full items-start gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-lg -m-1 p-1"
                                aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                              >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] text-xs font-medium">
                                  {(app.candidate.firstName?.[0] ?? "").toUpperCase()}{(app.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-[var(--foreground)] text-sm truncate">
                                    {app.candidate.firstName} {app.candidate.lastName}
                                  </p>
                                  <p className="text-xs text-[var(--muted-foreground)] truncate">{app.candidate.currentTitle ?? "—"}</p>
                                  {matchPct != null && (
                                    <span className="mt-0.5 inline-flex items-center gap-0.5 rounded bg-[var(--primary)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                                      <Sparkles className="h-2.5 w-2.5" /> {matchPct}%
                                    </span>
                                  )}
                                  {app.screeningKnockout && (
                                    <span className="mt-0.5 inline-block rounded bg-[var(--destructive)]/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--destructive)]">
                                      Rejeté (présélection)
                                    </span>
                                  )}
                                </div>
                              </button>
                              <select
                                value={app.pipelineStage ?? ""}
                                onChange={(e) => updatePipelineStage(app.id, e.target.value || null)}
                                disabled={updatingStageId === app.id}
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2 w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
                                aria-label="Changer l'étape du pipeline"
                              >
                                {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
                                  <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                              </select>
                            </CardContent>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : viewMode === "list" ? (
          <ul className="space-y-1 rounded-xl border border-[var(--border)] overflow-hidden">
            {filteredList.map((app) => {
              const stageLabel = app.pipelineStage ? PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage : "—";
              const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
              const matchPct = typeof matchData === "object" && matchData
                ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
                : null;
              const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
                ? (matchData.matchReel!.skillsScore <= 1 ? Math.round(matchData.matchReel!.skillsScore * 100) : Math.round(matchData.matchReel!.skillsScore))
                : null;
              const matchLoading = matchData === "loading";
              const matchTooltip = matchLoading
                ? "Calcul du score en cours…"
                : matchPct != null
                  ? skillsPct != null
                    ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                    : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                  : "";
              return (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => setPreviewApp(app)}
                    className="flex w-full items-center gap-3 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--muted)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                    aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] text-sm font-medium">
                      {(app.candidate.firstName?.[0] ?? "").toUpperCase()}{(app.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--foreground)] truncate">
                        {app.candidate.firstName} {app.candidate.lastName}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">{app.candidate.currentTitle ?? "—"}</p>
                    </div>
                    {!app.blindMode && (matchLoading || matchPct != null) && (
                      <Tooltip content={matchTooltip} side="top">
                        <span className="shrink-0 flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                          {matchLoading ? (
                            <span className="inline-block h-3 w-4 animate-pulse rounded bg-[var(--primary)]/30" aria-hidden />
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3" />
                              {matchPct}%
                              {skillsPct != null && skillsPct !== matchPct && (
                                <Tooltip content="Score compétences (adéquation avec les besoins du poste)" side="top">
                                  <span className="text-[10px] font-normal text-[var(--muted-foreground)]"> · Comp. {skillsPct}%</span>
                                </Tooltip>
                              )}
                            </>
                          )}
                        </span>
                      </Tooltip>
                    )}
                    <Tooltip content="Étape actuelle du candidat dans votre pipeline de recrutement" side="top">
                      <span className="shrink-0 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                        {stageLabel}
                      </span>
                    </Tooltip>
                    {app.screeningKnockout && (
                      <span className="shrink-0 rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--destructive)]">
                        Rejeté (présélection)
                      </span>
                    )}
                    <Tooltip content="Date de candidature" side="top">
                      <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                        {new Date(app.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                        {(app.applicationSource || app.utmSource) && ` · ${app.applicationSource ?? app.utmSource}`}
                      </span>
                    </Tooltip>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
        <ul className="space-y-2">
          {filteredList.map((app) => {
            const isBlindAnonymous = app.blindMode && !app.identityRevealedAt;
            const matchData = !app.blindMode && app.candidate?.id ? matchByCandidateId[app.candidate.id] : undefined;
            const matchPct = typeof matchData === "object" && matchData
              ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
              : null;
            const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
              ? (matchData.matchReel!.skillsScore <= 1 ? Math.round(matchData.matchReel!.skillsScore * 100) : Math.round(matchData.matchReel!.skillsScore))
              : null;
            const matchLoading = matchData === "loading";
            const matchTooltip = matchLoading
              ? "Calcul du score en cours…"
              : matchPct != null
                ? skillsPct != null
                  ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                  : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                : "";
            const CandidateBlock = (
              <>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground group-hover:text-[var(--primary)]">
                    {app.candidate.firstName} {app.candidate.lastName}
                  </p>
                  {app.candidate.currentTitle && (
                    <p className="text-sm text-muted-foreground">{app.candidate.currentTitle}</p>
                  )}
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0 text-xs text-muted-foreground">
                    {app.candidate.location && (
                      <span className="flex items-center gap-0.5">
                        <MapPin className="h-3 shrink-0" />
                        {app.candidate.location}
                      </span>
                    )}
                    {app.candidate.yearsOfExperience != null && (
                      <span>{app.candidate.yearsOfExperience} an(s) d&apos;exp.</span>
                    )}
                    {isBlindAnonymous && (app.candidate.expectedSalaryMin != null || app.candidate.expectedSalaryMax != null) && (
                      <span>
                        Prétention : {app.candidate.expectedSalaryMin != null && app.candidate.expectedSalaryMax != null
                          ? `${app.candidate.expectedSalaryMin}–${app.candidate.expectedSalaryMax} K€`
                          : app.candidate.expectedSalaryMin != null
                            ? `≥ ${app.candidate.expectedSalaryMin} K€`
                            : `≤ ${app.candidate.expectedSalaryMax} K€`}
                      </span>
                    )}
                  </div>
                  {app.message && (
                    <p className="mt-1.5 line-clamp-2 text-sm italic text-muted-foreground">
                      « {app.message} »
                    </p>
                  )}
                </div>
              </>
            );
            return (
            <li key={app.id}>
              <Card className="card-linkedin transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewApp(app)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 -m-1 p-1"
                      aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                    >
                      {CandidateBlock}
                    </button>
                    <div className="flex shrink-0 flex-wrap items-center gap-2" onClick={(e) => e.preventDefault()}>
                      {(matchLoading || matchPct != null) && (
                        <Tooltip content={matchTooltip} side="top">
                          <span className="flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-1 text-xs font-semibold text-[var(--primary)]">
                            {matchLoading ? "—" : <><Sparkles className="h-3.5 w-3.5" /> {matchPct}%{skillsPct != null && skillsPct !== matchPct ? ` · Comp. ${skillsPct}%` : ""}</>}
                          </span>
                        </Tooltip>
                      )}
                      <Tooltip content="Aperçu rapide" side="top">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full gap-1"
                          onClick={() => setPreviewApp(app)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Aperçu
                        </Button>
                      </Tooltip>
                      {app.status === "applied" && app.pipelineStage !== "shortlisted" && (
                        <Tooltip content="Présélectionner" side="top">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full gap-1 text-[var(--status-success)] border-[var(--status-success)] hover:bg-[var(--status-success-bg)]"
                            onClick={() => quickShortlist(app)}
                            disabled={updatingStageId === app.id}
                          >
                            <Star className="h-3.5 w-3.5" />
                            Présélectionner
                          </Button>
                        </Tooltip>
                      )}
                      {isBlindAnonymous && (
                        <Tooltip content="Révéler l'identité du candidat (candidature en mode anonyme Blind First)" side="top">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => revealIdentity(app.id)}
                            disabled={revealingId === app.id}
                            className="gap-1.5 text-xs"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            {revealingId === app.id ? "Révélation…" : "Révéler l'identité"}
                          </Button>
                        </Tooltip>
                      )}
                      {app.status === "applied" && (
                        <select
                          value={app.pipelineStage ?? ""}
                          onChange={(e) => updatePipelineStage(app.id, e.target.value || null)}
                          disabled={updatingStageId === app.id}
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {PIPELINE_STAGE_OPTIONS.map((o) => (
                            <option key={o.value || "empty"} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      )}
                      <Tooltip content={app.status === "applied" ? "Le candidat a postulé à cette offre" : "Le candidat a enregistré l'offre sans postuler"} side="top">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            app.status === "applied"
                              ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                              : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                          }`}
                        >
                          {app.status === "applied" ? "Postulé" : "Enregistré"}
                        </span>
                      </Tooltip>
                      {app.screeningKnockout && (
                        <span className="rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-xs font-medium text-[var(--destructive)]">
                          Rejeté (présélection)
                        </span>
                      )}
                      <Tooltip content="Date de candidature" side="top">
                        <span className="text-muted-foreground text-xs">
                          {new Date(app.createdAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {(app.applicationSource || app.utmSource) && (
                            <> · <span className="text-[var(--muted-foreground)]">Source : {app.applicationSource ?? app.utmSource}</span></>
                          )}
                        </span>
                      </Tooltip>
                      {!isBlindAnonymous && (
                        <Tooltip content="Ouvrir le profil complet du candidat (avec contexte de l'offre)" side="top">
                          <Button variant="ghost" size="sm" className="rounded-full gap-1" asChild>
                            <Link href={`/dashboard/candidates/${app.candidate.id}?offerId=${jobOfferId}`} onClick={(e) => e.stopPropagation()}>
                              Profil
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                  {isBlindAnonymous && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Candidature en mode anonyme (Blind First). Révélez l&apos;identité pour accéder au profil complet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </li>
          );
          })}
        </ul>
        )}
        </>
      )}
      <Drawer
        open={previewApp != null}
        onOpenChange={(open) => { if (!open) { setPreviewApp(null); setNoteInput(""); } }}
        title={previewApp ? `${previewApp.candidate.firstName} ${previewApp.candidate.lastName}` : undefined}
        side="right"
        className="max-w-[min(100vw,480px)]"
      >
        {previewApp && (
          <div className="flex flex-col gap-5 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)] font-semibold text-lg">
                {(previewApp.candidate.firstName?.[0] ?? "").toUpperCase()}{(previewApp.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
              </div>
              <div className="min-w-0 flex-1">
                {previewApp.candidate.currentTitle && (
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">{previewApp.candidate.currentTitle}</p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {previewApp.candidate.location && (
                    <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
                      <MapPin className="h-3.5 w-3.5" />
                      {previewApp.candidate.location}
                    </span>
                  )}
                  {previewApp.candidate.yearsOfExperience != null && (
                    <span className="text-[var(--muted-foreground)]">{previewApp.candidate.yearsOfExperience} an(s) d&apos;exp.</span>
                  )}
                  {!previewApp.blindMode && (previewApp.candidate.expectedSalaryMin != null || previewApp.candidate.expectedSalaryMax != null) && (
                    <span className="text-[var(--muted-foreground)]">
                      Prétention : {[previewApp.candidate.expectedSalaryMin, previewApp.candidate.expectedSalaryMax].filter((v) => v != null).join("–")} K€
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    previewApp.status === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                  }`}>
                    {previewApp.status === "applied" ? "Postulé" : "Enregistré"}
                  </span>
                  {previewApp.screeningKnockout && (
                    <span className="rounded-full bg-[var(--destructive)]/15 px-2 py-0.5 text-xs font-medium text-[var(--destructive)]">
                      Rejeté (présélection)
                    </span>
                  )}
                  <span className="text-xs text-[var(--muted-foreground)]">
                    Candidature le {new Date(previewApp.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                    {(previewApp.applicationSource || previewApp.utmSource) && (
                      <> · Source : {previewApp.applicationSource ?? previewApp.utmSource}</>
                    )}
                  </span>
                </div>
              </div>
            </div>
            {previewApp.screeningAnswers && Object.keys(previewApp.screeningAnswers).length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Réponses de présélection
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {Object.entries(previewApp.screeningAnswers).map(([qId, answer]) => {
                    const q = offerScreeningQuestions?.find((x) => x.id === qId);
                    return (
                      <li key={qId} className="text-sm">
                        <span className="font-medium text-[var(--foreground)]">{q?.text ?? `Question`}</span>
                        <span className="text-[var(--muted-foreground)]"> — {answer}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-3">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                <MessageSquare className="h-3.5 w-3.5" />
                Notes d&apos;équipe
              </h4>
              <ul className="mt-2 max-h-32 space-y-2 overflow-y-auto">
                {applicationNotes.length === 0 && (
                  <li className="text-xs text-[var(--muted-foreground)]">Aucune note.</li>
                )}
                {applicationNotes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-sm">
                    {n.content}
                    <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                      {new Date(n.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </li>
                ))}
              </ul>
              <form
                className="mt-2 flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const content = noteInput.trim();
                  if (!content || !previewApp?.id || !jobOfferId) return;
                  setNoteSubmitting(true);
                  try {
                    const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${previewApp.id}/notes`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ content }),
                    });
                    if (res.ok) {
                      const note = await res.json();
                      setApplicationNotes((prev) => [{ id: note.id, content: note.content, createdAt: note.createdAt }, ...prev]);
                      setNoteInput("");
                      toast.success("Note ajoutée");
                    } else toast.error("Erreur");
                  } finally {
                    setNoteSubmitting(false);
                  }
                }}
              >
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Ajouter une note…"
                  className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                  maxLength={5000}
                  disabled={noteSubmitting}
                />
                <Button type="submit" size="sm" disabled={noteSubmitting || !noteInput.trim()}>
                  Ajouter
                </Button>
              </form>
            </div>
            {matchLoading && (
              <p className="text-sm text-[var(--muted-foreground)]">Calcul du score de match…</p>
            )}
            {!matchLoading && matchScore && !previewApp.blindMode && (
              <>
                {/* Match Réel — Score compétences + 3 dimensions */}
                {(matchScore.matchReel != null && (matchScore.matchReel.skillsScore != null || matchScore.matchReel.overall != null)) && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                      Match Réel — Score de réussite prévisionnelle
                    </h4>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {matchScore.matchReel.overall != null && (
                        <Tooltip content="Score global de réussite prévisionnelle (synthèse des 3 dimensions ci-dessous)" side="top">
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                            <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score global</p>
                            <p className="text-lg font-bold text-[var(--primary)]">{matchScore.matchReel.overall} %</p>
                          </div>
                        </Tooltip>
                      )}
                      <Tooltip content="Adéquation des compétences du candidat avec les besoins du poste" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score compétences</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.skillsScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Compatibilité du contexte de travail (rythme, autonomie, environnement) candidat / offre" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Contexte de travail</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.workContextScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Stabilité et cohérence du parcours (durée moyenne par poste, évolution)" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Trajectoire</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.trajectoryScore ?? "—"} %</p>
                          {matchScore.matchReel.trajectorySummary && matchScore.matchReel.trajectorySummary.totalJobs > 0 && (
                            <Tooltip content="Durée moyenne passée par poste (indicateur de stabilité)" side="top">
                              <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                                ~{matchScore.matchReel.trajectorySummary.averageTenureMonths} mois / poste
                              </p>
                            </Tooltip>
                          )}
                        </div>
                      </Tooltip>
                    </div>
                    {(matchScore.matchReel.strengths?.length > 0 || matchScore.matchReel.concerns?.length > 0) && (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-4">
                        {matchScore.matchReel.strengths?.length > 0 && (
                          <Tooltip content="Atouts du candidat par rapport à l'offre" side="top">
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points forts</p>
                              <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                                {matchScore.matchReel.strengths.map((s, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
                                    {s}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </Tooltip>
                        )}
                        {matchScore.matchReel.concerns?.length > 0 && (
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points d&apos;attention</p>
                            <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                              {matchScore.matchReel.concerns.map((c, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)]" />
                                  {c}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                    {matchScore.matchReel.alerts?.length > 0 && (
                      <Tooltip content="Alertes importantes à prendre en compte" side="top">
                        <div className="mt-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-bg)]/50 p-2 text-xs text-[var(--foreground)]">
                          {matchScore.matchReel.alerts.map((a, i) => (
                            <p key={i}>{a}</p>
                          ))}
                        </div>
                      </Tooltip>
                    )}
                  </div>
                )}
                {/* Synthèse match (IA) — explanation + recommendations */}
                {(matchScore.explanation || (matchScore.recommendations && matchScore.recommendations.length > 0)) && (
                  <Tooltip content="Synthèse et recommandations générées par l'IA à partir du profil et de l'offre" side="top">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                        Synthèse match
                      </h4>
                      {matchScore.explanation && (
                        <p className="mt-2 text-sm text-[var(--foreground)]">{matchScore.explanation}</p>
                      )}
                      {matchScore.recommendations && matchScore.recommendations.length > 0 && (
                        <div className="mt-2">
                          <Tooltip content="Suggestions pour la suite du recrutement" side="top">
                            <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Recommandations</p>
                          </Tooltip>
                          <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                            {matchScore.recommendations.map((r, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-[var(--primary)]">•</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </Tooltip>
                )}
                {/* Fallback: only overall % when no matchReel */}
                {!(matchScore.matchReel != null && (matchScore.matchReel.skillsScore != null || matchScore.matchReel.overall != null)) && matchScore.overallScore != null && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Pertinence pour cette offre</h4>
                    <p className="mt-2">
                      <span className="rounded-full bg-[var(--primary)]/20 px-3 py-1 text-sm font-semibold text-[var(--primary)]">
                        {matchScore.overallScore <= 1 ? Math.round(matchScore.overallScore * 100) : Math.round(matchScore.overallScore)}% match
                      </span>
                    </p>
                    {matchScore.explanation && <p className="mt-2 text-sm text-[var(--muted-foreground)]">{matchScore.explanation}</p>}
                  </div>
                )}
              </>
            )}
            {previewApp.message && (
              <Tooltip content="Message laissé par le candidat lors de sa candidature" side="top">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Message du candidat</h4>
                  <p className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-sm text-[var(--foreground)] whitespace-pre-wrap italic">
                    « {previewApp.message} »
                  </p>
                </div>
              </Tooltip>
            )}
            {previewApp.status === "applied" && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">Étape du pipeline</h4>
                <select
                  value={previewApp.pipelineStage ?? ""}
                  onChange={(e) => updatePipelineStage(previewApp.id, e.target.value || null)}
                  disabled={updatingStageId === previewApp.id}
                  className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
                >
                  {PIPELINE_STAGE_OPTIONS.map((o) => (
                    <option key={o.value || "empty"} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
              {previewApp.status === "applied" && previewApp.pipelineStage !== "shortlisted" && (
                <Tooltip content="Marquer ce candidat comme présélectionné pour cette offre" side="top">
                  <Button size="sm" className="rounded-full gap-1.5" onClick={() => quickShortlist(previewApp)} disabled={updatingStageId === previewApp.id}>
                    <Star className="h-4 w-4" />
                    Présélectionner
                  </Button>
                </Tooltip>
              )}
              {previewApp.blindMode && (
                <Tooltip content="Révéler l'identité du candidat (candidature en mode anonyme)" side="top">
                  <Button variant="outline" size="sm" className="rounded-full gap-1.5" onClick={() => revealIdentity(previewApp.id)} disabled={revealingId === previewApp.id}>
                    <EyeOff className="h-4 w-4" />
                    {revealingId === previewApp.id ? "Révélation…" : "Révéler l'identité"}
                  </Button>
                </Tooltip>
              )}
              {!previewApp.blindMode && (
                <Tooltip content="Ouvrir le profil complet du candidat avec le contexte de cette offre" side="top">
                  <Button variant="default" size="sm" className="rounded-full gap-1.5" asChild>
                    <Link href={`/dashboard/candidates/${previewApp.candidate.id}?offerId=${jobOfferId}`} onClick={() => setPreviewApp(null)}>
                      Voir le profil complet
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Tooltip>
              )}
            </div>
            <p className="text-[11px] text-[var(--muted-foreground)]">Échap pour fermer</p>
          </div>
        )}
      </Drawer>
    </section>
  );
}
