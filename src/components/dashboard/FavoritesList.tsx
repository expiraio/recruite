"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";
import { Heart, Download, RefreshCw, Search, Sparkles, List, LayoutGrid, SlidersHorizontal, X, ChevronRight, Eye, MapPin, User, Check, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

type Candidate = {
  id: string;
  firstName: string;
  lastName: string;
  currentTitle: string | null;
  location: string | null;
  yearsOfExperience: number | null;
  professionalSummary: string | null;
  skills: { skill: { name: string } }[];
};

type Favorite = {
  id: string;
  candidateId: string;
  candidate: Candidate;
};

type SortOption = "nameAsc" | "nameDesc" | "scoreDesc" | "scoreAsc";
type ScoreFilterValue = "" | "80" | "70" | "50" | "any";

const SCORE_FILTER_OPTIONS: { value: ScoreFilterValue; label: string }[] = [
  { value: "", label: "Tous les scores" },
  { value: "80", label: "≥ 80 %" },
  { value: "70", label: "≥ 70 %" },
  { value: "50", label: "≥ 50 %" },
  { value: "any", label: "Avec score uniquement" },
];

function matchKey(candidateId: string, offerId: string): string {
  return `${candidateId}-${offerId}`;
}

function getMatchScore(
  candidateId: string,
  offerId: string,
  matchByKey: Record<string, { overallScore?: number; matchReel?: { overall: number; skillsScore?: number } } | "loading">
): number | null {
  if (!offerId) return null;
  const m = matchByKey[matchKey(candidateId, offerId)];
  if (m === "loading" || !m) return null;
  const overall = m.matchReel?.overall ?? m.overallScore;
  if (overall == null) return null;
  return overall <= 1 ? overall * 100 : overall;
}

export function FavoritesList({
  initialFavorites,
  className = "",
}: {
  initialFavorites: Favorite[];
  className?: string;
}) {
  const [list, setList] = useState(initialFavorites);
  const [refreshing, setRefreshing] = useState(false);
  const [offers, setOffers] = useState<{ id: string; title: string }[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);
  const [offerForScore, setOfferForScore] = useState<string>("");
  const [matchByKey, setMatchByKey] = useState<Record<string, { overallScore?: number; matchReel?: { overall: number; skillsScore?: number } } | "loading">>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("nameAsc");
  const [scoreMinFilter, setScoreMinFilter] = useState<ScoreFilterValue>("");
  const [viewMode, setViewMode] = useState<"list" | "cards">(() => {
    if (typeof window === "undefined") return "list";
    const v = localStorage.getItem("favorites-view-mode");
    return v === "cards" || v === "list" ? v : "list";
  });
  const [previewFavorite, setPreviewFavorite] = useState<Favorite | null>(null);
  const [drawerMatch, setDrawerMatch] = useState<{
    overallScore?: number;
    explanation?: string;
    recommendations?: string[];
    matchReel?: {
      overall: number;
      skillsScore: number;
      workContextScore: number;
      trajectoryScore: number;
      strengths?: string[];
      concerns?: string[];
      alerts?: string[];
      trajectorySummary?: { averageTenureMonths: number; totalJobs: number };
    };
  } | null>(null);
  const [drawerMatchLoading, setDrawerMatchLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/recruiters/job-offers");
        const data = await (res.ok ? res.json() : []);
        const items = Array.isArray(data) ? data : [];
        if (!cancelled) setOffers(items.map((o: { id: string; title: string }) => ({ id: o.id, title: o.title || "Sans titre" })));
      } catch {
        if (!cancelled) setOffers([]);
      } finally {
        if (!cancelled) setOffersLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("favorites-view-mode", viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (!previewFavorite?.candidate?.id || !offerForScore) {
      setDrawerMatch(null);
      setDrawerMatchLoading(false);
      return;
    }
    let cancelled = false;
    setDrawerMatchLoading(true);
    setDrawerMatch(null);
    fetch(`/api/recruiters/candidates/${previewFavorite.candidate.id}/match?offerId=${encodeURIComponent(offerForScore)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled && data) setDrawerMatch(data); })
      .catch(() => { if (!cancelled) setDrawerMatch(null); })
      .finally(() => { if (!cancelled) setDrawerMatchLoading(false); });
    return () => { cancelled = true; };
  }, [previewFavorite?.candidate?.id, offerForScore]);

  const fetchMatch = useCallback(async (candidateId: string, offerId: string) => {
    const key = matchKey(candidateId, offerId);
    setMatchByKey((prev) => ({ ...prev, [key]: "loading" }));
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/match?offerId=${encodeURIComponent(offerId)}`);
      const data = await (res.ok ? res.json() : {});
      const overall = data?.matchReel?.overall ?? data?.overallScore;
      const skillsScore = data?.matchReel?.skillsScore;
      setMatchByKey((prev) => ({
        ...prev,
        [key]: {
          overallScore: data?.overallScore,
          matchReel: overall != null ? { overall: overall <= 1 ? overall * 100 : overall, skillsScore } : undefined,
        },
      }));
    } catch {
      setMatchByKey((prev) => ({ ...prev, [key]: {} }));
    }
  }, []);

  const candidateIdsKey = useMemo(() => list.map((f) => f.candidateId).sort().join(","), [list]);

  useEffect(() => {
    if (!offerForScore || list.length === 0) return;
    const toFetch: string[] = [];
    setMatchByKey((prev) => {
      const next = { ...prev };
      list.forEach((fav) => {
        const key = matchKey(fav.candidateId, offerForScore);
        if (prev[key] === undefined) {
          next[key] = "loading";
          toFetch.push(fav.candidateId);
        }
      });
      return next;
    });
    if (toFetch.length === 0) return;
    const CONCURRENCY = 5;
    let index = 0;
    function runNext() {
      if (index >= toFetch.length) return;
      const candidateId = toFetch[index++];
      fetchMatch(candidateId, offerForScore).finally(runNext);
    }
    for (let i = 0; i < Math.min(CONCURRENCY, toFetch.length); i++) runNext();
  }, [offerForScore, candidateIdsKey, list, fetchMatch]);

  const filteredList = useMemo(() => {
    let out = list;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      out = out.filter((fav) => {
        const c = fav.candidate;
        const name = `${c.firstName ?? ""} ${c.lastName ?? ""}`.toLowerCase();
        const title = (c.currentTitle ?? "").toLowerCase();
        const loc = (c.location ?? "").toLowerCase();
        const skills = (c.skills ?? []).map((s) => s.skill?.name ?? "").join(" ").toLowerCase();
        return name.includes(q) || title.includes(q) || loc.includes(q) || skills.includes(q);
      });
    }
    if (offerForScore && scoreMinFilter) {
      const min = scoreMinFilter === "any" ? 0 : parseInt(scoreMinFilter, 10);
      out = out.filter((fav) => {
        const s = getMatchScore(fav.candidateId, offerForScore, matchByKey);
        if (s == null) return scoreMinFilter === "any";
        return s >= min;
      });
    }
    const sorted = [...out].sort((a, b) => {
      const nameA = `${a.candidate.firstName ?? ""} ${a.candidate.lastName ?? ""}`.toLowerCase();
      const nameB = `${b.candidate.firstName ?? ""} ${b.candidate.lastName ?? ""}`.toLowerCase();
      if (sortBy === "nameAsc") return nameA.localeCompare(nameB);
      if (sortBy === "nameDesc") return nameB.localeCompare(nameA);
      if (sortBy === "scoreDesc" || sortBy === "scoreAsc") {
        const sa = getMatchScore(a.candidateId, offerForScore, matchByKey) ?? -1;
        const sb = getMatchScore(b.candidateId, offerForScore, matchByKey) ?? -1;
        return sortBy === "scoreDesc" ? sb - sa : sa - sb;
      }
      return 0;
    });
    return sorted;
  }, [list, searchQuery, offerForScore, scoreMinFilter, sortBy, matchByKey]);

  const withScoreCount = useMemo(() => {
    if (!offerForScore) return 0;
    return list.filter((fav) => getMatchScore(fav.candidateId, offerForScore, matchByKey) != null).length;
  }, [list, offerForScore, matchByKey]);

  const hasActiveFilters = searchQuery.trim() !== "" || scoreMinFilter !== "" || sortBy !== "nameAsc" || offerForScore !== "";
  function clearFilters() {
    setSearchQuery("");
    setScoreMinFilter("");
    setSortBy("nameAsc");
    setOfferForScore("");
  }

  async function refreshList() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/recruiters/favorites");
      const data = await (res.ok ? res.json() : []);
      setList(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Impossible de charger les favoris.");
    } finally {
      setRefreshing(false);
    }
  }

  async function removeFavorite(candidateId: string) {
    if (!confirm("Retirer ce candidat des favoris ?")) return;
    const res = await fetch(`/api/recruiters/favorites/${candidateId}`, { method: "DELETE" });
    if (res.ok) {
      setList((prev) => prev.filter((f) => f.candidateId !== candidateId));
      if (previewFavorite?.candidateId === candidateId) setPreviewFavorite(null);
      toast.success("Retiré des favoris");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error((data as { error?: string }).error ?? "Erreur lors du retrait. Réessayez.");
    }
  }

  function escapeCsvCell(value: string | number): string {
    const s = String(value);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportCsv() {
    const withScore = Boolean(offerForScore);
    const headers = ["Prénom", "Nom", "Poste actuel", "Lieu", "Années d'expérience", "Compétences", "Résumé", ...(withScore ? ["Score match %"] : [])];
    const rows = filteredList.map((fav) => {
      const c = fav.candidate;
      const skills = c.skills?.map((s) => s.skill.name).filter(Boolean).join(", ") ?? "";
      const summary = (c.professionalSummary ?? "").slice(0, 500).replace(/\s+/g, " ");
      const score = withScore ? getMatchScore(fav.candidateId, offerForScore, matchByKey) : null;
      return [
        c.firstName ?? "",
        c.lastName ?? "",
        c.currentTitle ?? "",
        c.location ?? "",
        c.yearsOfExperience != null ? String(c.yearsOfExperience) : "",
        skills,
        summary,
        ...(withScore ? [score != null ? String(Math.round(score)) : ""] : []),
      ].map(escapeCsvCell);
    });
    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `favoris-candidats-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé");
  }

  if (list.length === 0) {
    return (
      <Card className={`overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] ${className}`}>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
            <Heart className="h-7 w-7 text-[var(--muted-foreground)]" />
          </div>
          <p className="mt-4 font-medium text-[var(--foreground)]">Aucun favori</p>
          <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
            Ajoutez des candidats depuis la recherche pour les retrouver ici.
          </p>
          <Button asChild className="mt-4 rounded-full" size="sm" variant="outline">
            <Link href="/dashboard/search">Rechercher des candidats</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`min-w-0 space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
            <Heart className="h-4 w-4 text-[var(--primary)]" />
            <strong>{list.length}</strong> candidat{list.length !== 1 ? "s" : ""} en favori{list.length !== 1 ? "s" : ""}
          </span>
          {offerForScore && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <strong>{withScoreCount}</strong> avec score
            </span>
          )}
          {filteredList.length !== list.length && (
            <span className="text-sm text-[var(--muted-foreground)]">
              → {filteredList.length} affichés
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-lg"
            onClick={() => refreshList()}
            disabled={refreshing}
            aria-label="Actualiser la liste"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Actualisation…" : "Actualiser"}
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} className="h-9 gap-2 rounded-lg" aria-label="Exporter la liste en CSV">
            <Download className="h-4 w-4 shrink-0" />
            Exporter en CSV
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
        <CardContent className="p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--muted-foreground)]">
            <SlidersHorizontal className="h-4 w-4" />
            Filtres et recherche
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="search"
                placeholder="Nom, poste, lieu, compétences…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
                aria-label="Rechercher"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-[var(--muted-foreground)]">Offre (score)</label>
              <select
                value={offerForScore}
                onChange={(e) => setOfferForScore(e.target.value)}
                disabled={offersLoading}
                className="h-9 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
                aria-label="Offre pour le score de match"
              >
                <option value="">— Aucune —</option>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </select>
            </div>
            {offerForScore && (
              <>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-[var(--muted-foreground)]">Score min.</label>
                  <select
                    value={scoreMinFilter}
                    onChange={(e) => setScoreMinFilter(e.target.value as ScoreFilterValue)}
                    className="h-9 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    aria-label="Score minimum"
                  >
                    {SCORE_FILTER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-[var(--muted-foreground)]">Tri</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-9 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    aria-label="Trier par"
                  >
                    <option value="nameAsc">Nom A–Z</option>
                    <option value="nameDesc">Nom Z–A</option>
                    <option value="scoreDesc">Score décroissant</option>
                    <option value="scoreAsc">Score croissant</option>
                  </select>
                </div>
              </>
            )}
            {!offerForScore && (
              <div className="flex items-center gap-2">
                <label className="text-sm text-[var(--muted-foreground)]">Tri</label>
                <select
                  value={sortBy === "scoreDesc" || sortBy === "scoreAsc" ? "nameAsc" : sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  aria-label="Trier par"
                >
                  <option value="nameAsc">Nom A–Z</option>
                  <option value="nameDesc">Nom Z–A</option>
                </select>
              </div>
            )}
            <div className="flex items-center gap-1 border-l border-[var(--border)] pl-3">
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                className="h-9 w-9 p-0"
                onClick={() => setViewMode("list")}
                aria-label="Vue liste"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                size="sm"
                className="h-9 w-9 p-0"
                onClick={() => setViewMode("cards")}
                aria-label="Vue cartes"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" className="h-9 gap-1 text-[var(--muted-foreground)]" onClick={clearFilters}>
                <X className="h-4 w-4" />
                Tout effacer
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {viewMode === "cards" ? (
        filteredList.length === 0 ? (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
            <CardContent className="py-12 text-center">
              <p className="font-medium text-[var(--foreground)]">Aucun résultat</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                {list.length > 0 ? "Modifiez les filtres ou la recherche." : "Ajoutez des candidats en favoris depuis la recherche."}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" className="mt-4 rounded-full" onClick={clearFilters}>
                  Tout effacer
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredList.map((fav) => {
            const c = fav.candidate;
            const score = offerForScore ? getMatchScore(fav.candidateId, offerForScore, matchByKey) : null;
            const key = offerForScore ? matchKey(fav.candidateId, offerForScore) : "";
            const matchLoading = offerForScore && matchByKey[key] === "loading";
            const isTopMatch = score != null && score >= 80;
            return (
              <li key={fav.id}>
                <Card className={`h-full flex flex-col transition-all duration-200 hover:shadow-md ${isTopMatch ? "ring-2 ring-[var(--primary)]/40 bg-[var(--primary)]/5" : ""}`}>
                  <CardContent className="pt-6 flex flex-col flex-1">
                    <button
                      type="button"
                      onClick={() => setPreviewFavorite(fav)}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 -m-1 p-1 w-full"
                      aria-label={`Aperçu de ${c.firstName} ${c.lastName}`}
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold truncate">
                          {c.firstName} {c.lastName}
                        </h3>
                        {c.currentTitle && <p className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-1">{c.currentTitle}</p>}
                        {c.location && <p className="text-sm text-[var(--muted)] flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5 shrink-0" />{c.location}</p>}
                      </div>
                      {offerForScore && (
                        <div className="shrink-0 flex items-center gap-2">
                          {matchLoading ? (
                            <span className="inline-flex h-8 min-w-[3rem] items-center justify-center rounded-lg bg-[var(--muted)] animate-pulse text-xs">—</span>
                          ) : score != null ? (
                            <Tooltip
                              content={(() => {
                                const m = matchByKey[key];
                                const skills = m && m !== "loading" && typeof (m as { matchReel?: { skillsScore?: number } }).matchReel?.skillsScore === "number"
                                  ? ` · Compétences: ${Math.round((m as { matchReel: { skillsScore: number } }).matchReel.skillsScore)}%`
                                  : "";
                                return `Match Réel: ${Math.round(score)}%${skills}`;
                              })()}
                            >
                              <span className="inline-flex h-8 min-w-[3rem] items-center justify-center rounded-lg bg-[var(--primary)]/15 text-[var(--primary)] font-semibold text-sm">
                                <Sparkles className="h-3.5 w-3.5 mr-0.5" />
                                {Math.round(score)}%
                              </span>
                            </Tooltip>
                          ) : null}
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        </div>
                      )}
                      {!offerForScore && <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />}
                    </button>
                    {c.yearsOfExperience != null && (
                      <p className="text-sm text-[var(--muted-foreground)] mt-1 px-1">{c.yearsOfExperience} an{c.yearsOfExperience > 1 ? "s" : ""} d’expérience</p>
                    )}
                    {c.professionalSummary && <p className="mt-2 line-clamp-2 text-sm text-[var(--muted-foreground)] px-1">{c.professionalSummary}</p>}
                    {c.skills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                        {c.skills.slice(0, 5).map((s) => (
                          <span key={s.skill.name} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            {s.skill.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]" onClick={(e) => e.stopPropagation()}>
                      <Tooltip content="Ouvrir l'aperçu détaillé (match, synthèse)" side="top">
                        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => setPreviewFavorite(fav)}>
                          <Eye className="h-3.5 w-3.5" />
                          Aperçu
                        </Button>
                      </Tooltip>
                      <Button variant="secondary" size="sm" asChild className="rounded-lg">
                        <Link href={`/dashboard/candidates/${c.id}`}>Profil</Link>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-lg border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => removeFavorite(c.id)}>
                        Retirer
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
        )
      ) : filteredList.length === 0 ? (
          <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
            <CardContent className="py-12 text-center">
              <p className="font-medium text-[var(--foreground)]">Aucun résultat</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                {list.length > 0 ? "Modifiez les filtres ou la recherche." : "Ajoutez des candidats en favoris depuis la recherche."}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" className="mt-4 rounded-full" onClick={clearFilters}>
                  Tout effacer
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
      <ul className="space-y-2">
      {filteredList.map((fav) => {
        const c = fav.candidate;
        const score = offerForScore ? getMatchScore(fav.candidateId, offerForScore, matchByKey) : null;
        const key = offerForScore ? matchKey(fav.candidateId, offerForScore) : "";
        const matchLoading = offerForScore && matchByKey[key] === "loading";
        const isTopMatch = score != null && score >= 80;
        return (
          <li key={fav.id}>
            <Card className={`transition-all duration-200 hover:shadow-md ${isTopMatch ? "ring-2 ring-[var(--primary)]/40 bg-[var(--primary)]/5" : ""}`}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setPreviewFavorite(fav)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 -m-1 p-1"
                    aria-label={`Aperçu de ${c.firstName} ${c.lastName}`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--foreground)]">
                        {c.firstName} {c.lastName}
                      </p>
                      {c.currentTitle && <p className="text-sm text-[var(--muted-foreground)]">{c.currentTitle}</p>}
                      {c.location && (
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)] flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {c.location}
                        </p>
                      )}
                      {c.yearsOfExperience != null && (
                        <p className="text-xs text-[var(--muted-foreground)]">{c.yearsOfExperience} an{c.yearsOfExperience > 1 ? "s" : ""} d’expérience</p>
                      )}
                    </div>
                    {offerForScore && (
                      <span className="shrink-0 flex items-center gap-2">
                        {matchLoading ? (
                          <span className="inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded-md bg-[var(--muted)] animate-pulse text-xs">—</span>
                        ) : score != null ? (
                          <Tooltip
                            content={(() => {
                              const m = matchByKey[key];
                              const skills = m && m !== "loading" && typeof (m as { matchReel?: { skillsScore?: number } }).matchReel?.skillsScore === "number"
                                ? ` · Compétences: ${Math.round((m as { matchReel: { skillsScore: number } }).matchReel.skillsScore)}%`
                                : "";
                              return `Match Réel: ${Math.round(score)}%${skills}`;
                            })()}
                          >
                            <span className="inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                              <Sparkles className="h-3 w-3 mr-0.5" />
                              {Math.round(score)}%
                            </span>
                          </Tooltip>
                        ) : null}
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                      </span>
                    )}
                    {!offerForScore && <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />}
                  </button>
                  <div className="flex shrink-0 flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <Tooltip content="Ouvrir l'aperçu détaillé (match, synthèse)" side="top">
                      <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => setPreviewFavorite(fav)}>
                        <Eye className="h-3.5 w-3.5" />
                        Aperçu
                      </Button>
                    </Tooltip>
                    <Button variant="secondary" size="sm" asChild className="rounded-lg">
                      <Link href={`/dashboard/candidates/${c.id}`}>Profil</Link>
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-lg border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => removeFavorite(c.id)}>
                      Retirer
                    </Button>
                  </div>
                </div>
                {c.professionalSummary && (
                  <p className="mt-2 line-clamp-2 text-sm text-[var(--muted-foreground)] pl-14">{c.professionalSummary}</p>
                )}
                {c.skills?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-14">
                    {c.skills.slice(0, 6).map((s) => (
                      <span key={s.skill.name} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {s.skill.name}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </li>
        );
      })}
      </ul>
      )}
      <Drawer
        open={previewFavorite != null}
        onOpenChange={(open) => { if (!open) setPreviewFavorite(null); }}
        title={previewFavorite ? `${previewFavorite.candidate.firstName} ${previewFavorite.candidate.lastName}` : undefined}
        side="right"
        className="max-w-[min(100vw,480px)]"
      >
        {previewFavorite && (
          <div className="flex flex-col gap-5 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)] font-semibold text-lg">
                {(previewFavorite.candidate.firstName?.[0] ?? "").toUpperCase()}{(previewFavorite.candidate.lastName?.[0] ?? "").toUpperCase() || "?"}
              </div>
              <div className="min-w-0 flex-1">
                {previewFavorite.candidate.currentTitle && (
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">{previewFavorite.candidate.currentTitle}</p>
                )}
                {offerForScore && (
                  <p className="text-xs font-medium text-[var(--primary)] mt-0.5">
                    Offre : {offers.find((o) => o.id === offerForScore)?.title ?? "—"}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {previewFavorite.candidate.location && (
                    <span className="flex items-center gap-1 text-[var(--muted-foreground)]">
                      <MapPin className="h-3.5 w-3.5" />
                      {previewFavorite.candidate.location}
                    </span>
                  )}
                  {previewFavorite.candidate.yearsOfExperience != null && (
                    <span className="text-[var(--muted-foreground)]">{previewFavorite.candidate.yearsOfExperience} an(s) d&apos;exp.</span>
                  )}
                </div>
                <span className="mt-2 inline-flex rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                  <Heart className="h-3 w-3 mr-1" />
                  En favori
                </span>
              </div>
            </div>

            {previewFavorite.candidate.professionalSummary && (
              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Résumé</h4>
                <p className="mt-1.5 text-sm text-[var(--foreground)] line-clamp-4">{previewFavorite.candidate.professionalSummary}</p>
              </div>
            )}
            {previewFavorite.candidate.skills?.length > 0 && (
              <div className="border-t border-[var(--border)] pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">Compétences</h4>
                <div className="flex flex-wrap gap-1.5">
                  {previewFavorite.candidate.skills.map((s) => (
                    <span key={s.skill.name} className="rounded-full bg-[var(--muted)] px-2.5 py-0.5 text-xs font-medium">
                      {s.skill.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(offerForScore && (drawerMatchLoading || drawerMatch)) && (
              <div className="border-t border-[var(--border)] pt-4">
                {drawerMatchLoading && (
                  <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                    <p className="text-sm text-[var(--muted-foreground)]">Calcul du score de match…</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-14 animate-pulse rounded-lg bg-[var(--muted)]" aria-hidden />
                      ))}
                    </div>
                  </div>
                )}
                {!drawerMatchLoading && drawerMatch && (
                  <>
                    {drawerMatch.matchReel != null && (drawerMatch.matchReel.skillsScore != null || drawerMatch.matchReel.overall != null) && (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                          Match Réel — Score de réussite prévisionnelle
                        </h4>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {drawerMatch.matchReel.overall != null && (
                            <Tooltip content="Score global" side="top">
                              <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                                <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Score global</p>
                                <p className="text-lg font-bold text-[var(--primary)]">{drawerMatch.matchReel.overall} %</p>
                              </div>
                            </Tooltip>
                          )}
                          <Tooltip content="Compétences / poste" side="top">
                            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                              <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Compétences</p>
                              <p className="text-lg font-bold text-[var(--foreground)]">{drawerMatch.matchReel.skillsScore ?? "—"} %</p>
                            </div>
                          </Tooltip>
                          <Tooltip content="Contexte de travail" side="top">
                            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                              <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Contexte</p>
                              <p className="text-lg font-bold text-[var(--foreground)]">{drawerMatch.matchReel.workContextScore ?? "—"} %</p>
                            </div>
                          </Tooltip>
                          <Tooltip content="Trajectoire" side="top">
                            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
                              <p className="text-[10px] font-medium text-[var(--muted-foreground)]">Trajectoire</p>
                              <p className="text-lg font-bold text-[var(--foreground)]">{drawerMatch.matchReel.trajectoryScore ?? "—"} %</p>
                              {drawerMatch.matchReel.trajectorySummary && drawerMatch.matchReel.trajectorySummary.totalJobs > 0 && (
                                <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                                  ~{drawerMatch.matchReel.trajectorySummary.averageTenureMonths} mois / poste
                                </p>
                              )}
                            </div>
                          </Tooltip>
                        </div>
                        {(drawerMatch.matchReel.strengths && drawerMatch.matchReel.strengths.length > 0 || (drawerMatch.matchReel.concerns && drawerMatch.matchReel.concerns.length > 0)) && (
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-4">
                            {drawerMatch.matchReel.strengths && drawerMatch.matchReel.strengths.length > 0 && (
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points forts</p>
                                <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                                  {drawerMatch.matchReel.strengths.map((s, i) => (
                                    <li key={i} className="flex items-start gap-1.5">
                                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
                                      {s}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {drawerMatch.matchReel.concerns && drawerMatch.matchReel.concerns.length > 0 && (
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Points d&apos;attention</p>
                                <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                                  {drawerMatch.matchReel.concerns.map((c, i) => (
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
                        {drawerMatch.matchReel.alerts && drawerMatch.matchReel.alerts.length > 0 && (
                          <div className="mt-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-bg)]/50 p-2 text-xs text-[var(--foreground)]">
                            {drawerMatch.matchReel.alerts.map((a, i) => (
                              <p key={i}>{a}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {(drawerMatch.explanation || (drawerMatch.recommendations && drawerMatch.recommendations.length > 0)) && (
                      <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                          Synthèse match
                        </h4>
                        {drawerMatch.explanation && (
                          <p className="mt-2 text-sm text-[var(--foreground)]">{drawerMatch.explanation}</p>
                        )}
                        {drawerMatch.recommendations && drawerMatch.recommendations.length > 0 && (
                          <div className="mt-2">
                            <p className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Recommandations</p>
                            <ul className="mt-1 space-y-0.5 text-xs text-[var(--foreground)]">
                              {drawerMatch.recommendations.map((r, i) => (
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
                  </>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="default" size="sm" className="rounded-lg gap-1.5" asChild>
                  <Link href={`/dashboard/candidates/${previewFavorite.candidate.id}${offerForScore ? `?offerId=${offerForScore}` : ""}`} onClick={() => setPreviewFavorite(null)}>
                    Voir le profil complet
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg gap-1.5 border-destructive/50 text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    removeFavorite(previewFavorite.candidate.id);
                    setPreviewFavorite(null);
                  }}
                >
                  Retirer des favoris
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
