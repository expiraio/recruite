"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { User, Briefcase, ChevronRight, ChevronDown, ChevronLeft, Download, Eye, List, LayoutGrid, Sparkles, Check, AlertTriangle, MapPin, RefreshCw, Search, Star, X, SlidersHorizontal, Building2, Link2, Copy, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";
import { toast } from "sonner";

type ApplicationItem = {
  id: string;
  status: string;
  message: string | null;
  pipelineStage: string | null;
  createdAt: string;
  jobOffer: { id: string; title: string; status: string; schedulingLinkUrl?: string | null };
  agency: { id: string; name: string } | null;
  referredBy?: { id: string; firstName: string | null; lastName: string | null } | null;
  candidate: {
    id: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
  };
};

type SortOption = "date" | "name" | "scoreDesc" | "scoreAsc";
type ScoreFilterValue = "" | "80" | "70" | "50" | "any";

function matchKey(app: ApplicationItem): string {
  return `${app.candidate.id}-${app.jobOffer.id}`;
}

function referredByLabel(r: { firstName: string | null; lastName: string | null } | null | undefined): string {
  if (!r) return "";
  const name = [r.firstName, r.lastName].filter(Boolean).join(" ").trim();
  return name || "Cooptant";
}

function getAppMatchScore(
  app: ApplicationItem,
  matchByKey: Record<string, { overallScore?: number; matchReel?: { overall: number } } | "loading">
): number | null {
  const key = matchKey(app);
  const m = matchByKey[key];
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

const PIPELINE_STAGE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "— Étape —" },
  { value: "viewed", label: "En cours d'examen" },
  { value: "shortlisted", label: "Présélectionné" },
  { value: "interview", label: "Entretien" },
  { value: "offer", label: "Offre" },
  { value: "hired", label: "Embauché" },
  { value: "rejected", label: "Refusé" },
];

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Toute période" },
  { value: "7", label: "7 derniers jours" },
  { value: "30", label: "30 derniers jours" },
  { value: "90", label: "90 derniers jours" },
];

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function RecruiterApplicationsList({ className = "" }: { className?: string }) {
  const [list, setList] = useState<ApplicationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>(() => searchParams.get("status") ?? "");
  const [offerFilter, setOfferFilter] = useState<string>(() => searchParams.get("offerId") ?? "");
  const [agencyFilter, setAgencyFilter] = useState<string>(() => searchParams.get("agencyId") ?? "");
  const [stageFilter, setStageFilter] = useState<string>(() => searchParams.get("pipelineStage") ?? "");
  const [daysFilter, setDaysFilter] = useState<string>(() => searchParams.get("days") ?? "");
  const [staleFilter, setStaleFilter] = useState(() => searchParams.get("stale") === "1");
  const [scopeFilter, setScopeFilter] = useState<"me" | "company">(() => (searchParams.get("scope") === "company" ? "company" : "me"));
  const [hasCompany, setHasCompany] = useState(false);
  const [offerComboOpen, setOfferComboOpen] = useState(false);
  const [offerComboSearch, setOfferComboSearch] = useState("");
  const offerComboRef = useRef<HTMLDivElement>(null);
  const offerComboInputRef = useRef<HTMLInputElement>(null);
  const [offerComboHighlightedIndex, setOfferComboHighlightedIndex] = useState(-1);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("date");
  const [scoreMinFilter, setScoreMinFilter] = useState<ScoreFilterValue>("");
  const [viewMode, setViewMode] = useState<"cards" | "list">(() => {
    if (typeof window === "undefined") return "cards";
    const v = localStorage.getItem("recruiter-applications-view");
    return v === "list" || v === "cards" ? v : "cards";
  });
  const [previewApp, setPreviewApp] = useState<ApplicationItem | null>(null);
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null);
  const [companyAgencies, setCompanyAgencies] = useState<Array<{ id: string; name: string }>>([]);
  const [companyAgenciesLoading, setCompanyAgenciesLoading] = useState(false);
  const [agencyUpdating, setAgencyUpdating] = useState(false);
  const [offers, setOffers] = useState<{ id: string; title: string }[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);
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
  const [matchByKey, setMatchByKey] = useState<Record<string, {
    overallScore?: number;
    matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number };
  } | "loading">>({});

  const limit = 50;
  const totalPages = Math.ceil(total / limit) || 1;
  const staleDays = Math.min(365, Math.max(1, parseInt(searchParams.get("staleDays") ?? "5", 10) || 5));

  useEffect(() => {
    setStatusFilter(searchParams.get("status") ?? "");
    setOfferFilter(searchParams.get("offerId") ?? "");
    setAgencyFilter(searchParams.get("agencyId") ?? "");
    setStageFilter(searchParams.get("pipelineStage") ?? "");
    setDaysFilter(searchParams.get("days") ?? "");
    setStaleFilter(searchParams.get("stale") === "1");
    setScopeFilter(searchParams.get("scope") === "company" ? "company" : "me");
  }, [searchParams]);

  // Sync filter state to URL so links can be shared and refresh preserves filters
  useEffect(() => {
    const params = new URLSearchParams();
    if (scopeFilter === "company") params.set("scope", "company");
    if (statusFilter) params.set("status", statusFilter);
    if (offerFilter) params.set("offerId", offerFilter);
    if (agencyFilter) params.set("agencyId", agencyFilter);
    if (stageFilter) params.set("pipelineStage", stageFilter);
    if (daysFilter) params.set("days", daysFilter);
    if (staleFilter) {
      params.set("stale", "1");
      params.set("staleDays", String(staleDays));
    }
    const qs = params.toString();
    router.replace(qs ? `/dashboard/applications?${qs}` : "/dashboard/applications", { scroll: false });
  }, [scopeFilter, statusFilter, offerFilter, agencyFilter, stageFilter, daysFilter, staleFilter, staleDays, router]);

  const fetchApplications = useCallback((p: number) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: String(limit) });
    if (scopeFilter === "company") params.set("scope", "company");
    if (statusFilter) params.set("status", statusFilter);
    if (offerFilter) params.set("offerId", offerFilter);
    if (agencyFilter) params.set("agencyId", agencyFilter);
    if (stageFilter) params.set("pipelineStage", stageFilter);
    if (daysFilter) params.set("days", daysFilter);
    if (staleFilter) {
      params.set("stale", "1");
      params.set("staleDays", String(staleDays));
    }
    return fetch(`/api/recruiters/applications?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Erreur réseau"))))
      .then((data) => {
        setList(data.applications ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
        if (data.hasCompany === true) setHasCompany(true);
      })
      .catch(() => {
        setList([]);
        setTotal(0);
        setPage(1);
        toast.error("Impossible de charger les candidatures. Réessayez.");
      })
      .finally(() => setLoading(false));
  }, [scopeFilter, statusFilter, offerFilter, agencyFilter, stageFilter, daysFilter, staleFilter, staleDays]);

  useEffect(() => {
    fetchApplications(1);
  }, [fetchApplications]);

  useEffect(() => {
    setOffersLoading(true);
    const scope = scopeFilter === "company" ? "company" : "me";
    fetch(`/api/recruiters/job-offers?scope=${scope}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setOffers(Array.isArray(data) ? data.map((o: { id: string; title: string }) => ({ id: o.id, title: o.title || "Sans titre" })) : []))
      .catch(() => {
        setOffers([]);
        toast.error("Impossible de charger la liste des offres.");
      })
      .finally(() => setOffersLoading(false));
  }, [scopeFilter]);

  useEffect(() => {
    fetch("/api/recruiters/company/agencies")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.agencies)) setCompanyAgencies(data.agencies);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem("recruiter-applications-view", viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (offerComboOpen) {
      offerComboInputRef.current?.focus();
      setOfferComboHighlightedIndex(0);
    } else {
      setOfferComboHighlightedIndex(-1);
    }
  }, [offerComboOpen]);

  useEffect(() => {
    if (!offerComboOpen || offerComboHighlightedIndex < 0) return;
    const el = document.getElementById(`offer-opt-${offerComboHighlightedIndex}`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [offerComboOpen, offerComboHighlightedIndex]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (offerComboRef.current && !offerComboRef.current.contains(event.target as Node)) {
        setOfferComboOpen(false);
      }
    }
    if (offerComboOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [offerComboOpen]);

  const filteredOffers = useMemo(() => {
    if (!offerComboSearch.trim()) return offers;
    const q = offerComboSearch.trim().toLowerCase();
    return offers.filter((o) => o.title.toLowerCase().includes(q));
  }, [offers, offerComboSearch]);

  const selectedOffer = useMemo(() => offers.find((o) => o.id === offerFilter), [offers, offerFilter]);

  const offerOptionCount = offersLoading && offers.length === 0 ? 0 : 1 + filteredOffers.length;

  const listKey = useMemo(
    () => list.map((a) => matchKey(a)).sort().join(","),
    [list]
  );

  useEffect(() => {
    if (list.length === 0) return;
    const keysToFetch = list.map((a) => matchKey(a)).filter((key) => matchByKey[key] === undefined);
    if (keysToFetch.length === 0) return;

    queueMicrotask(() => {
      setMatchByKey((prev) => {
        const next = { ...prev };
        keysToFetch.forEach((key) => { next[key] = "loading"; });
        return next;
      });
    });

    const CONCURRENCY = 5;
    const fetchOne = async (app: ApplicationItem): Promise<{ key: string; data: { overallScore?: number; matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number } } | null }> => {
      const key = matchKey(app);
      try {
        const r = await fetch(`/api/recruiters/candidates/${app.candidate.id}/match?offerId=${app.jobOffer.id}`);
        const data = r.ok ? await r.json() : null;
        return { key, data };
      } catch {
        return { key, data: null };
      }
    };

    const appsToFetch = list.filter((app) => matchByKey[matchKey(app)] === undefined);
    (async () => {
      const results: { key: string; data: { overallScore?: number; matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number } } | null }[] = [];
      for (let i = 0; i < appsToFetch.length; i += CONCURRENCY) {
        const chunk = appsToFetch.slice(i, i + CONCURRENCY);
        const chunkResults = await Promise.all(chunk.map(fetchOne));
        results.push(...chunkResults);
      }
      setMatchByKey((prev) => {
        const next = { ...prev };
        results.forEach(({ key, data }) => {
          if (!data) {
            delete next[key];
            return;
          }
          next[key] = {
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
    // Re-run when the set of applications (page) changes
  // eslint-disable-next-line react-hooks/exhaustive-deps -- matchByKey intentionally excluded to avoid refetch loops
  }, [listKey]);

  useEffect(() => {
    if (!previewApp?.candidate?.id || !previewApp?.jobOffer?.id) {
      queueMicrotask(() => {
        setMatchScore(null);
        setMatchLoading(false);
      });
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      setMatchLoading(true);
      setMatchScore(null);
    });
    fetch(`/api/recruiters/candidates/${previewApp.candidate.id}/match?offerId=${previewApp.jobOffer.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled && data) setMatchScore(data); })
      .catch(() => { if (!cancelled) setMatchScore(null); })
      .finally(() => { if (!cancelled) setMatchLoading(false); });
    return () => { cancelled = true; };
  }, [previewApp?.candidate?.id, previewApp?.jobOffer?.id]);

  useEffect(() => {
    if (!previewApp?.id) {
      return;
    }
    let cancelled = false;
    setCompanyAgenciesLoading(true);
    fetch("/api/recruiters/company/agencies")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.agencies)) setCompanyAgencies(data.agencies);
      })
      .finally(() => { if (!cancelled) setCompanyAgenciesLoading(false); });
    return () => { cancelled = true; };
  }, [previewApp?.id]);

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
        const sa = getAppMatchScore(a, matchByKey);
        const sb = getAppMatchScore(b, matchByKey);
        const na = sa ?? -1;
        const nb = sb ?? -1;
        const scoreCmp = sortBy === "scoreDesc" ? nb - na : na - nb;
        if (scoreCmp !== 0) return scoreCmp;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return arr;
  }, [list, sortBy, matchByKey]);

  const filteredList = useMemo(() => {
    let out = sortedList;
    if (scoreMinFilter) {
      if (scoreMinFilter === "any") {
        out = out.filter((app) => getAppMatchScore(app, matchByKey) != null);
      } else {
        const min = parseInt(scoreMinFilter, 10);
        out = out.filter((app) => {
          const s = getAppMatchScore(app, matchByKey);
          return s != null && s >= min;
        });
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      out = out.filter(
        (app) =>
          `${app.candidate.firstName ?? ""} ${app.candidate.lastName ?? ""}`.toLowerCase().includes(q) ||
          `${app.candidate.lastName ?? ""} ${app.candidate.firstName ?? ""}`.toLowerCase().includes(q) ||
          (app.candidate.currentTitle ?? "").toLowerCase().includes(q) ||
          (app.jobOffer.title ?? "").toLowerCase().includes(q)
      );
    }
    return out;
  }, [sortedList, scoreMinFilter, matchByKey, searchQuery]);

  const scoresLoadingCount = useMemo(
    () => list.filter((app) => matchByKey[matchKey(app)] === "loading").length,
    [list, matchByKey]
  );
  const scoresLoadedCount = useMemo(
    () => list.filter((app) => getAppMatchScore(app, matchByKey) != null).length,
    [list, matchByKey]
  );

  function exportCsv() {
    const toExport = filteredList;
    const hasScores = toExport.some((app) => getAppMatchScore(app, matchByKey) != null);
    const headers = ["Prénom", "Nom", "Poste actuel", "Lieu", "Expérience (ans)", "Offre", "Agence", "Coopté par", hasScores ? "Score match %" : "", "Statut", "Étape pipeline", "Date", "Message"].filter(Boolean);
    const rows = toExport.map((app) => {
      const score = getAppMatchScore(app, matchByKey);
      const stageLabel = app.pipelineStage ? PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage : "";
      const base = [
        app.candidate.firstName ?? "",
        app.candidate.lastName ?? "",
        app.candidate.currentTitle ?? "",
        app.candidate.location ?? "",
        app.candidate.yearsOfExperience != null ? String(app.candidate.yearsOfExperience) : "",
        app.jobOffer.title ?? "",
        app.agency?.name ?? "",
        app.referredBy ? referredByLabel(app.referredBy) : "",
      ];
      if (hasScores) base.push(score != null ? String(score) : "");
      base.push(
        app.status === "applied" ? "Postulé" : "Enregistré",
        stageLabel,
        new Date(app.createdAt).toLocaleDateString("fr-FR"),
        (app.message ?? "").replace(/\s+/g, " ").slice(0, 500)
      );
      return base.map((v) => escapeCsvCell(String(v)));
    });
    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candidatures-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function refreshApplications() {
    setRefreshing(true);
    setMatchByKey((prev) => {
      const next = { ...prev };
      list.forEach((app) => delete next[matchKey(app)]);
      return next;
    });
    fetchApplications(page).finally(() => setRefreshing(false));
  }

  async function updatePipelineStage(applicationId: string, jobOfferId: string, pipelineStage: string | null) {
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

  async function updateApplicationAgency(applicationId: string, jobOfferId: string, agencyId: string | null) {
    setAgencyUpdating(true);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${jobOfferId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId: agencyId || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        const agencyResolved = updated.agency ?? (updated.agencyId
          ? (companyAgencies.find((a) => a.id === updated.agencyId) ?? null)
          : null);
        const agency = agencyResolved ? { id: agencyResolved.id, name: agencyResolved.name } : null;
        setList((prev) => prev.map((a) => (a.id === applicationId ? { ...a, agency } : a)));
        if (previewApp?.id === applicationId) setPreviewApp((p) => (p ? { ...p, agency } : null));
        toast.success(agency ? "Agence mise à jour" : "Agence retirée");
      }
    } finally {
      setAgencyUpdating(false);
    }
  }

  if (loading && list.length === 0) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="h-10 w-64 animate-pulse rounded-xl bg-[var(--muted)]" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-[var(--muted)]" />
        ))}
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Filter bar — grouped and labeled */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--muted)]/20 p-3 sm:p-4 shadow-[var(--shadow-xs)]">
        <div className="mb-3 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--muted-foreground)]" />
          <span className="text-sm font-medium text-[var(--foreground)]">Filtres et recherche</span>
        </div>
        <div className="flex flex-col gap-4">
          {/* Row 1: Scope (when company), Status, Offer, Score, Sort, View */}
          <div className="flex flex-wrap items-end gap-4">
            {hasCompany && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Périmètre</label>
                <select
                  value={scopeFilter}
                  onChange={(e) => setScopeFilter(e.target.value as "me" | "company")}
                  className="h-9 min-w-[180px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  aria-label={"Périmètre : mes postes ou toute l'entreprise"}
                >
                  <option value="me">Mes postes</option>
                  <option value="company">Toute l&apos;entreprise</option>
                </select>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Statut</label>
              <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--background)]">
                <button
                  type="button"
                  onClick={() => setStatusFilter("")}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    statusFilter === "" ? "bg-[var(--secondary)] text-[var(--primary)] shadow-sm" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50"
                  }`}
                >
                  Toutes
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("applied")}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    statusFilter === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50"
                  }`}
                >
                  Postulées
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("saved")}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    statusFilter === "saved" ? "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50"
                  }`}
                >
                  Enregistrées
                </button>
              </div>
            </div>
            <Tooltip content="Rechercher une offre par titre" side="bottom">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Offre</label>
                <div className="relative w-[200px] sm:w-[220px]" ref={offerComboRef}>
                  <div className="flex h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--background)]">
                    <Briefcase className="ml-2.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                    <input
                      ref={offerComboInputRef}
                      type="text"
                      readOnly={!offerComboOpen}
                      placeholder="Toutes les offres"
                      value={offerComboOpen ? offerComboSearch : (selectedOffer ? selectedOffer.title : "")}
                      onChange={(e) => {
                        setOfferComboSearch(e.target.value);
                        setOfferComboOpen(true);
                      }}
                      onFocus={() => setOfferComboOpen(true)}
                      onKeyDown={(e) => {
                        if (!offerComboOpen) return;
                        if (e.key === "Escape") {
                          e.preventDefault();
                          setOfferComboOpen(false);
                          setOfferComboHighlightedIndex(-1);
                          return;
                        }
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setOfferComboHighlightedIndex((i) => (i < 0 ? 0 : Math.min(i + 1, offerOptionCount - 1)));
                          return;
                        }
                        if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setOfferComboHighlightedIndex((i) => Math.max(i - 1, 0));
                          return;
                        }
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (offerOptionCount <= 0) return;
                          if (offerComboHighlightedIndex === 0) {
                            setOfferFilter("");
                            setOfferComboSearch("");
                          } else if (offerComboHighlightedIndex > 0 && filteredOffers[offerComboHighlightedIndex - 1]) {
                            setOfferFilter(filteredOffers[offerComboHighlightedIndex - 1].id);
                            setOfferComboSearch("");
                          }
                          setOfferComboOpen(false);
                          setOfferComboHighlightedIndex(-1);
                        }
                      }}
                      className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm outline-none placeholder:text-[var(--muted-foreground)] focus:ring-0"
                      aria-label="Filtrer par offre"
                      aria-autocomplete="list"
                      aria-expanded={offerComboOpen}
                      aria-controls="offer-listbox"
                      role="combobox"
                      aria-activedescendant={offerComboOpen && offerComboHighlightedIndex >= 0 ? `offer-opt-${offerComboHighlightedIndex}` : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setOfferComboOpen((o) => !o)}
                      className="flex h-full shrink-0 items-center justify-center border-l border-[var(--border)] px-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      aria-expanded={offerComboOpen}
                      tabIndex={-1}
                    >
                      <ChevronDown className={`h-4 w-4 transition-transform ${offerComboOpen ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  {offerComboOpen && (
                    <ul
                      id="offer-listbox"
                      role="listbox"
                      className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg"
                    >
                      {offersLoading && offers.length === 0 ? (
                        <li className="px-3 py-2 text-sm text-[var(--muted-foreground)]">Chargement des offres…</li>
                      ) : (
                        <>
                          <li role="option" aria-selected={!offerFilter} id="offer-opt-0">
                            <button
                              type="button"
                              className={`w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)] ${offerComboHighlightedIndex === 0 ? "bg-[var(--muted)]" : ""}`}
                              onClick={() => {
                                setOfferFilter("");
                                setOfferComboSearch("");
                                setOfferComboOpen(false);
                              }}
                            >
                              Toutes les offres
                            </button>
                          </li>
                          {filteredOffers.map((o, idx) => (
                            <li key={o.id} role="option" aria-selected={offerFilter === o.id} id={`offer-opt-${idx + 1}`}>
                              <button
                                type="button"
                                className={`w-full truncate px-3 py-2 text-left text-sm hover:bg-[var(--muted)] ${offerComboHighlightedIndex === idx + 1 ? "bg-[var(--muted)]" : ""}`}
                                onClick={() => {
                                  setOfferFilter(o.id);
                                  setOfferComboSearch("");
                                  setOfferComboOpen(false);
                                }}
                              >
                                {o.title}
                              </button>
                            </li>
                          ))}
                          {!offersLoading && filteredOffers.length === 0 && offerComboSearch.trim() && (
                            <li className="px-3 py-2 text-sm text-[var(--muted-foreground)]">Aucune offre trouvée</li>
                          )}
                        </>
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </Tooltip>
            {companyAgencies.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Agence</label>
                <select
                  value={agencyFilter}
                  onChange={(e) => setAgencyFilter(e.target.value)}
                  className="h-9 min-w-[140px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  aria-label="Filtrer par agence"
                >
                  <option value="">Toutes les agences</option>
                  {companyAgencies.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Étape</label>
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="h-9 min-w-[160px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Filtrer par étape du pipeline"
              >
                <option value="">Toutes les étapes</option>
                {PIPELINE_STAGE_OPTIONS.filter((o) => o.value).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Période</label>
              <select
                value={daysFilter}
                onChange={(e) => setDaysFilter(e.target.value)}
                className="h-9 min-w-[150px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Filtrer par période"
              >
                {PERIOD_OPTIONS.map((o) => (
                  <option key={o.value || "all"} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Score min.</label>
              <Tooltip content="Afficher uniquement les candidatures avec un score ≥ seuil" side="bottom">
                <select
                  value={scoreMinFilter}
                  onChange={(e) => setScoreMinFilter(e.target.value as ScoreFilterValue)}
                  className="h-9 min-w-[120px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  aria-label="Score minimum"
                >
                  {SCORE_FILTER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Tooltip>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Tri</label>
              <Tooltip content="Ordre d'affichage" side="bottom">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 min-w-[160px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  aria-label="Trier les candidatures"
                >
                  <option value="date">Plus récentes</option>
                  <option value="name">Nom A–Z</option>
                  <option value="scoreDesc">Meilleur match d&apos;abord</option>
                  <option value="scoreAsc">Score croissant</option>
                </select>
              </Tooltip>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Vue</label>
              <div className="flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--background)]">
                <Tooltip content="Vue cartes" side="bottom">
                  <button
                    type="button"
                    onClick={() => setViewMode("cards")}
                    className={`rounded-md p-2 transition-colors ${viewMode === "cards" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50"}`}
                    aria-label="Vue cartes"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                </Tooltip>
                <Tooltip content="Vue liste" side="bottom">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-md p-2 transition-colors ${viewMode === "list" ? "bg-[var(--secondary)] text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50"}`}
                    aria-label="Vue liste"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>
          {/* Row 2: Search + actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="search"
                placeholder="Rechercher par nom, poste actuel ou titre de l'offre…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-9 pr-3 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Rechercher dans les candidatures"
              />
            </div>
            {filteredList.length > 0 && (
              <>
                <Tooltip
                  content={
                    total > limit
                      ? `Exporter les ${filteredList.length} candidature(s) affichées (page actuelle) en CSV. Les scores sont inclus si disponibles.`
                      : `Télécharger les ${filteredList.length} candidature(s) en CSV (avec scores si disponibles).`
                  }
                  side="bottom"
                >
                  <Button variant="outline" size="sm" onClick={exportCsv} className="h-9 gap-2 rounded-lg" aria-label="Exporter en CSV">
                    <Download className="h-4 w-4 shrink-0" />
                    Export CSV
                    {filteredList.length > 0 && (
                      <span className="text-[var(--muted-foreground)]">({filteredList.length})</span>
                    )}
                  </Button>
                </Tooltip>
                <Tooltip content="Actualiser la liste et les scores" side="bottom">
                  <Button variant="outline" size="sm" onClick={refreshApplications} disabled={refreshing} className="h-9 gap-2 rounded-lg" aria-label="Actualiser" aria-busy={refreshing}>
                    <RefreshCw className={`h-4 w-4 shrink-0 ${refreshing ? "animate-spin" : ""}`} />
                    {refreshing ? <span role="status">Actualisation…</span> : "Actualiser"}
                  </Button>
                </Tooltip>
              </>
            )}
          </div>
          {/* Active filters chips */}
          {(scopeFilter === "company" || staleFilter || statusFilter || offerFilter || agencyFilter || stageFilter || daysFilter || scoreMinFilter || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Filtres actifs :</span>
              {scopeFilter === "company" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <Building2 className="h-3 w-3 shrink-0" />
                  Toute l&apos;entreprise
                  <button type="button" onClick={() => setScopeFilter("me")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Revenir à Mes postes">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {staleFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                  En attente (sans mise à jour {staleDays} j+)
                  <button
                    type="button"
                    onClick={() => { router.replace("/dashboard/applications"); setStaleFilter(false); }}
                    className="rounded-full p-0.5 hover:bg-amber-500/25"
                    aria-label="Retirer le filtre en attente"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {scopeFilter === "company" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <Building2 className="h-3 w-3 shrink-0" />
                  Toute l&apos;entreprise
                  <button type="button" onClick={() => setScopeFilter("me")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Revenir à Mes postes">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {statusFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  {statusFilter === "applied" ? "Postulées" : "Enregistrées"}
                  <button type="button" onClick={() => setStatusFilter("")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre statut">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {offerFilter && selectedOffer && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <span className="max-w-[140px] truncate">{selectedOffer.title}</span>
                  <button type="button" onClick={() => setOfferFilter("")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre offre">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {agencyFilter && companyAgencies.find((a) => a.id === agencyFilter) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <Building2 className="h-3 w-3 shrink-0" />
                  <span className="max-w-[120px] truncate">{companyAgencies.find((a) => a.id === agencyFilter)!.name}</span>
                  <button type="button" onClick={() => setAgencyFilter("")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre agence">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {stageFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  Étape : {PIPELINE_STAGE_OPTIONS.find((o) => o.value === stageFilter)?.label ?? stageFilter}
                  <button type="button" onClick={() => setStageFilter("")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre étape">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {daysFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <Calendar className="h-3 w-3 shrink-0" />
                  {PERIOD_OPTIONS.find((o) => o.value === daysFilter)?.label ?? `${daysFilter} jours`}
                  <button type="button" onClick={() => setDaysFilter("")} className="shrink-0 rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre période">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {scoreMinFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  {SCORE_FILTER_OPTIONS.find((o) => o.value === scoreMinFilter)?.label ?? scoreMinFilter}
                  <button type="button" onClick={() => setScoreMinFilter("")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer le filtre score">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {searchQuery.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  « {searchQuery.trim().length > 20 ? searchQuery.trim().slice(0, 20) + "…" : searchQuery.trim()} »
                  <button type="button" onClick={() => setSearchQuery("")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Effacer la recherche">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setScopeFilter("me");
                  setStatusFilter("");
                  setOfferFilter("");
                  setAgencyFilter("");
                  setStageFilter("");
                  setDaysFilter("");
                  setStaleFilter(false);
                  setScoreMinFilter("");
                  setSearchQuery("");
                }}
                className="text-xs font-medium text-[var(--muted-foreground)] underline underline-offset-2 hover:text-[var(--foreground)]"
              >
                Tout effacer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats summary */}
      <div className="flex flex-wrap items-center gap-3" aria-live="polite" aria-atomic="true">
        <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
          <Briefcase className="h-4 w-4 text-[var(--muted-foreground)]" />
          <strong>{total}</strong> candidature{total !== 1 ? "s" : ""} au total
        </span>
        {refreshing && list.length > 0 && (
          <span className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
            <RefreshCw className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
            Mise à jour…
          </span>
        )}
        {total > limit && (
          <span className="text-sm text-[var(--muted-foreground)]">
            Affichage de la page courante ({limit} par page). L&apos;export CSV contient les candidatures de cette page (filtres appliqués).
          </span>
        )}
        {list.length > 0 && scoresLoadedCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--primary)]/5 px-3 py-1.5 text-sm text-[var(--muted-foreground)]">
            <Sparkles className="h-4 w-4 text-[var(--primary)]" />
            {scoresLoadedCount} avec score sur cette page
          </span>
        )}
        {filteredList.length > 0 && (scopeFilter === "company" || staleFilter || statusFilter || offerFilter || agencyFilter || stageFilter || daysFilter || scoreMinFilter || searchQuery.trim()) && (
          <span className="text-sm text-[var(--muted-foreground)]">
            → {filteredList.length} affichée{filteredList.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {(sortBy === "scoreDesc" || sortBy === "scoreAsc") && scoresLoadingCount > 0 && filteredList.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-2 text-sm text-[var(--muted-foreground)]">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" />
          Calcul des scores en cours… L&apos;ordre peut évoluer lorsque tous les scores sont chargés.
        </p>
      )}

      {list.length === 0 ? (
        loading ? (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardContent className="p-0">
              <ul className="divide-y divide-[var(--border)]">
                {[1, 2, 3, 4, 5].map((i) => (
                  <li key={i} className="flex items-center gap-4 px-4 py-3">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[var(--muted)]" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-32 animate-pulse rounded bg-[var(--muted)]" />
                      <div className="h-3 w-48 animate-pulse rounded bg-[var(--muted)]" />
                    </div>
                    <div className="h-6 w-16 animate-pulse rounded-full bg-[var(--muted)]" />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]">
              <Briefcase className="h-8 w-8 text-[var(--muted-foreground)]" />
            </div>
            <p className="mt-5 text-lg font-medium text-[var(--foreground)]">Aucune candidature pour le moment</p>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              Les candidatures à vos offres apparaîtront ici. Partagez le lien d&apos;une offre ou parcourez la CVthèque pour trouver des candidats.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild variant="outline" size="sm" className="rounded-lg gap-2">
                <Link href="/dashboard/offers">
                  <Briefcase className="h-4 w-4" />
                  Voir mes offres
                </Link>
              </Button>
              <Button asChild size="sm" className="rounded-lg gap-2">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
        )
      ) : filteredList.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <p className="font-medium text-[var(--foreground)]">Aucune candidature à afficher</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
              {scoreMinFilter
                ? "Aucune candidature ne correspond au filtre de score. Baissez le seuil ou affichez tous les scores."
                : "Aucun résultat pour les filtres sélectionnés. Modifiez les critères ou réinitialisez."}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-lg"
              onClick={() => {
                setScopeFilter("me");
                setStatusFilter("");
                setOfferFilter("");
                setAgencyFilter("");
                setStageFilter("");
                setDaysFilter("");
                setStaleFilter(false);
                setScoreMinFilter("");
                setSearchQuery("");
              }}
            >
              Réinitialiser les filtres
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === "list" ? (
        <div className="relative">
          {loading && (
            <div className="absolute left-0 right-0 top-0 z-10 flex justify-center pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-1 text-xs font-medium text-[var(--primary)]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Actualisation…
              </span>
            </div>
          )}
        <ul className={`space-y-1 rounded-xl border border-[var(--border)] overflow-hidden ${loading ? "opacity-80" : ""}`}>
          {filteredList.map((app) => {
            const key = matchKey(app);
            const matchData = matchByKey[key];
            const matchPct = typeof matchData === "object" && matchData
              ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
              : null;
            const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
              ? (matchData.matchReel.skillsScore <= 1 ? Math.round(matchData.matchReel.skillsScore * 100) : Math.round(matchData.matchReel.skillsScore))
              : null;
            const matchLoading = matchData === "loading";
            const matchTooltip = matchLoading
              ? "Calcul du score en cours…"
              : matchPct != null
                ? skillsPct != null
                  ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                  : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                : "";
            const isTopMatch = matchPct != null && matchPct >= 80;
            return (
              <li key={app.id}>
                <button
                  type="button"
                  onClick={() => setPreviewApp(app)}
                  className={`flex w-full items-center gap-3 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[var(--muted)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${isTopMatch ? "border-l-4 border-l-[var(--primary)] bg-[var(--primary)]/5" : ""}`}
                  aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] text-sm font-medium">
                    {(app.candidate.firstName?.[0] ?? "").toUpperCase()}{(app.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--foreground)] truncate">
                      {app.candidate.firstName} {app.candidate.lastName}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">{app.candidate.currentTitle ?? "—"} · {app.jobOffer.title}</p>
                  </div>
                  {(matchLoading || matchPct != null) && (
                    <Tooltip content={matchTooltip} side="top">
                      <span className="shrink-0 flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                        {matchLoading ? (
                          <span className="inline-block h-3 w-4 animate-pulse rounded bg-[var(--primary)]/30" aria-hidden />
                        ) : (
                          <><Sparkles className="h-3 w-3" /> {matchPct}%{skillsPct != null && skillsPct !== matchPct ? ` · Comp. ${skillsPct}%` : ""}</>
                        )}
                      </span>
                    </Tooltip>
                  )}
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    app.status === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                  }`}>
                    {app.status === "applied" ? "Postulé" : "Enregistré"}
                  </span>
                  {app.pipelineStage && (
                    <span className="shrink-0 rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                      {PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage}
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                    {new Date(app.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                </button>
              </li>
            );
          })}
        </ul>
        </div>
      ) : (
        <div className="relative">
          {loading && (
            <div className="absolute left-0 right-0 top-0 z-10 flex justify-center pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-1 text-xs font-medium text-[var(--primary)]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Actualisation…
              </span>
            </div>
          )}
        <ul className={`space-y-2 ${loading ? "opacity-80" : ""}`}>
          {filteredList.map((app) => {
            const key = matchKey(app);
            const matchData = matchByKey[key];
            const matchPct = typeof matchData === "object" && matchData
              ? (matchData.matchReel?.overall ?? (matchData.overallScore != null ? (matchData.overallScore <= 1 ? Math.round(matchData.overallScore * 100) : Math.round(matchData.overallScore)) : null))
              : null;
            const skillsPct = typeof matchData === "object" && matchData?.matchReel?.skillsScore != null
              ? (matchData.matchReel.skillsScore <= 1 ? Math.round(matchData.matchReel.skillsScore * 100) : Math.round(matchData.matchReel.skillsScore))
              : null;
            const matchLoading = matchData === "loading";
            const matchTooltip = matchLoading
              ? "Calcul du score en cours…"
              : matchPct != null
                ? skillsPct != null
                  ? `Match Réel : ${matchPct} % · Score compétences : ${skillsPct} %. Cliquez pour le détail.`
                  : `Match Réel : ${matchPct} %. Cliquez pour le détail.`
                : "";
            const isTopMatch = matchPct != null && matchPct >= 80;
            return (
              <li key={app.id}>
                <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] ${isTopMatch ? "ring-2 ring-[var(--primary)]/40 bg-[var(--primary)]/5" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setPreviewApp(app)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 -m-1 p-1"
                        aria-label={`Aperçu de ${app.candidate.firstName} ${app.candidate.lastName}`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
                          <User className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[var(--foreground)] group-hover:text-[var(--primary)]">
                            {app.candidate.firstName} {app.candidate.lastName}
                          </p>
                          {app.candidate.currentTitle && (
                            <p className="text-sm text-[var(--muted-foreground)]">{app.candidate.currentTitle}</p>
                          )}
                          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                            Offre : {app.jobOffer.title}{app.agency ? ` · Agence : ${app.agency.name}` : ""}{app.referredBy ? ` · Coopté par ${referredByLabel(app.referredBy)}` : ""}
                          </p>
                          {app.message && (
                            <p className="mt-1 line-clamp-1 text-sm italic text-[var(--muted-foreground)]">
                              « {app.message} »
                            </p>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                      </button>
                      <div className="flex shrink-0 flex-wrap items-center gap-2" onClick={(e) => e.preventDefault()}>
                        {(matchLoading || matchPct != null) && (
                          <Tooltip content={matchTooltip} side="top">
                            <span className="flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2 py-1 text-xs font-semibold text-[var(--primary)]">
                              {matchLoading ? (
                                <span className="inline-block h-3.5 w-5 animate-pulse rounded bg-[var(--primary)]/30" aria-hidden />
                              ) : (
                                <><Sparkles className="h-3.5 w-3.5" /> {matchPct}%{skillsPct != null && skillsPct !== matchPct ? ` · Comp. ${skillsPct}%` : ""}</>
                              )}
                            </span>
                          </Tooltip>
                        )}
                        <Tooltip content="Ouvrir l'aperçu détaillé (match, synthèse IA)" side="top">
                          <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => setPreviewApp(app)}>
                            <Eye className="h-3.5 w-3.5" />
                            Aperçu
                          </Button>
                        </Tooltip>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          app.status === "applied"
                            ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                            : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                        }`}>
                          {app.status === "applied" ? "Postulé" : "Enregistré"}
                        </span>
                        {app.pipelineStage && (
                          <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                            {PIPELINE_STAGE_OPTIONS.find((o) => o.value === app.pipelineStage)?.label ?? app.pipelineStage}
                          </span>
                        )}
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {new Date(app.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        <Button variant="ghost" size="sm" className="rounded-full gap-1" asChild>
                          <Link href={`/dashboard/offers/${app.jobOffer.id}`} onClick={(e) => e.stopPropagation()} className="text-xs font-medium text-[var(--primary)]">
                            Voir l&apos;offre
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" className="rounded-full gap-1" asChild>
                          <Link href={`/dashboard/candidates/${app.candidate.id}?offerId=${app.jobOffer.id}`} onClick={(e) => e.stopPropagation()}>
                            Profil
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
        </div>
      )}

      {totalPages > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-2 pt-6" aria-label="Pagination des candidatures">
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 rounded-lg"
            disabled={page <= 1}
            onClick={() => fetchApplications(page - 1)}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
            Précédent
          </Button>
          <span className="flex h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--muted-foreground)]">
            Page <strong className="mx-1 text-[var(--foreground)]">{page}</strong> sur {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 rounded-lg"
            disabled={page >= totalPages}
            onClick={() => fetchApplications(page + 1)}
            aria-label="Page suivante"
          >
            Suivant
            <ChevronRight className="h-4 w-4" />
          </Button>
        </nav>
      )}

      <Drawer
        open={previewApp != null}
        onOpenChange={(open) => { if (!open) setPreviewApp(null); }}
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
                <p className="text-xs font-medium text-[var(--primary)] mt-0.5">Offre : {previewApp.jobOffer.title}{previewApp.agency ? ` · Agence : ${previewApp.agency.name}` : ""}</p>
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
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    previewApp.status === "applied" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                  }`}>
                    {previewApp.status === "applied" ? "Postulé" : "Enregistré"}
                  </span>
                  <span className="text-xs text-[var(--muted-foreground)]">
                    Candidature le {new Date(previewApp.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                  </span>
                </div>
              </div>
            </div>

            {(companyAgencies.length > 0 || companyAgenciesLoading || previewApp.agency) && (
              <div className="border-t border-[var(--border)] pt-4">
                <label className="text-xs font-medium text-[var(--muted-foreground)]">Soumis par l&apos;agence</label>
                {companyAgenciesLoading ? (
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">Chargement…</p>
                ) : (
                  <select
                    className="mt-1.5 w-full max-w-xs rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                    value={previewApp.agency?.id ?? ""}
                    onChange={(e) => updateApplicationAgency(previewApp.id, previewApp.jobOffer.id, e.target.value || null)}
                    disabled={agencyUpdating}
                  >
                    <option value="">Aucune</option>
                    {companyAgencies.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="border-t border-[var(--border)] pt-4">
            {matchLoading && (
              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                <p className="text-sm text-[var(--muted-foreground)]">Calcul du score de match…</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 animate-pulse rounded-lg bg-[var(--muted)]" aria-hidden />
                  ))}
                </div>
              </div>
            )}
            {!matchLoading && matchScore && (
              <>
                {(matchScore.matchReel != null && (matchScore.matchReel.skillsScore != null || matchScore.matchReel.overall != null)) && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                      Match Réel — Score de réussite prévisionnelle
                    </h4>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {matchScore.matchReel.overall != null && (
                        <Tooltip content="Score global (synthèse des 3 dimensions)" side="top">
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                            <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score global</p>
                            <p className="text-lg font-bold text-[var(--primary)]">{matchScore.matchReel.overall} %</p>
                          </div>
                        </Tooltip>
                      )}
                      <Tooltip content="Adéquation compétences / poste" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score compétences</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.skillsScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Contexte de travail" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Contexte de travail</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.workContextScore ?? "—"} %</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Trajectoire" side="top">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                          <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Trajectoire</p>
                          <p className="text-lg font-bold text-[var(--foreground)]">{matchScore.matchReel.trajectoryScore ?? "—"} %</p>
                          {matchScore.matchReel.trajectorySummary && matchScore.matchReel.trajectorySummary.totalJobs > 0 && (
                            <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                              ~{matchScore.matchReel.trajectorySummary.averageTenureMonths} mois / poste
                            </p>
                          )}
                        </div>
                      </Tooltip>
                    </div>
                    {(matchScore.matchReel.strengths?.length > 0 || matchScore.matchReel.concerns?.length > 0) && (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-4">
                        {matchScore.matchReel.strengths?.length > 0 && (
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
                      <div className="mt-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-bg)]/50 p-2 text-xs text-[var(--foreground)]">
                        {matchScore.matchReel.alerts.map((a, i) => (
                          <p key={i}>{a}</p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {(matchScore.explanation || (matchScore.recommendations && matchScore.recommendations.length > 0)) && (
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
                        <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Recommandations</p>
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
                )}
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
            </div>

            {previewApp.message && (
              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Message du candidat</h4>
                <p className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-sm text-[var(--foreground)] whitespace-pre-wrap italic">
                  « {previewApp.message} »
                </p>
              </div>
            )}
            {previewApp.status === "applied" && (
              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">Étape du pipeline</h4>
                <select
                  value={previewApp.pipelineStage ?? ""}
                  onChange={(e) => updatePipelineStage(previewApp.id, previewApp.jobOffer.id, e.target.value || null)}
                  disabled={updatingStageId === previewApp.id}
                  className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                >
                  {PIPELINE_STAGE_OPTIONS.map((o) => (
                    <option key={o.value || "empty"} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            )}
            {previewApp.jobOffer.schedulingLinkUrl && (
              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  <Link2 className="h-3.5 w-3.5" />
                  Lien de planification
                </h4>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Envoyez ce lien au candidat pour qu&apos;il choisisse un créneau (Calendly, Cal.com, etc.).
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a
                    href={previewApp.jobOffer.schedulingLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate text-sm text-[var(--primary)] underline"
                  >
                    {previewApp.jobOffer.schedulingLinkUrl}
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(previewApp.jobOffer.schedulingLinkUrl!);
                        toast.success("Lien copié");
                      } catch {
                        toast.error("Copie impossible");
                      }
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copier
                  </Button>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {previewApp.status === "applied" && previewApp.pipelineStage !== "shortlisted" && (
                  <Tooltip content="Marquer comme présélectionné pour cette offre" side="top">
                    <Button size="sm" className="rounded-lg gap-1.5" onClick={() => updatePipelineStage(previewApp.id, previewApp.jobOffer.id, "shortlisted")} disabled={updatingStageId === previewApp.id}>
                      <Star className="h-4 w-4" />
                      Présélectionner
                    </Button>
                  </Tooltip>
                )}
                <Tooltip content="Ouvrir le profil du candidat avec le contexte de cette offre" side="top">
                  <Button variant="default" size="sm" className="rounded-lg gap-1.5" asChild>
                    <Link href={`/dashboard/candidates/${previewApp.candidate.id}?offerId=${previewApp.jobOffer.id}`} onClick={() => setPreviewApp(null)}>
                      Voir le profil complet
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Tooltip>
                <Button variant="outline" size="sm" className="rounded-lg gap-1.5" asChild>
                  <Link href={`/dashboard/offers/${previewApp.jobOffer.id}`} onClick={() => setPreviewApp(null)}>
                    <Briefcase className="h-4 w-4" />
                    Voir l&apos;offre
                  </Link>
                </Button>
              </div>
              <p className="text-[11px] text-[var(--muted-foreground)]">Échap pour fermer</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
