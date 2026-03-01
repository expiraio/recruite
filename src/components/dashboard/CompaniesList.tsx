"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Building2, Search, ExternalLink, Briefcase, RotateCcw, ChevronRight, X, LayoutList, LayoutGrid } from "lucide-react";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { BackToTop } from "@/components/dashboard/BackToTop";
import { Drawer } from "@/components/ui/drawer";
import { CompanyDetailBlock } from "@/components/dashboard/CompanyDetailBlock";
import { Spinner } from "@/components/ui/spinner";

type CompanyItem = {
  id: string;
  companyName: string;
  companyWebsite: string | null;
  industry: string | null;
  description: string | null;
  logoUrl: string | null;
  companySize: string | null;
  publishedOffersCount: number;
  matchScore?: number | null;
};

type ApiResponse = {
  companies: CompanyItem[];
  total: number;
  page: number;
  totalPages: number;
  industries: string[];
  companySizes: string[];
};

const DEFAULT_LIMIT = 20;

const COMPANY_SIZE_LABELS: Record<string, string> = {
  "1-10": "1-10 salariés",
  "11-50": "11-50 salariés",
  "51-200": "51-200 salariés",
  "201-500": "201-500 salariés",
  "500+": "500+ salariés",
};

const SORT_OPTIONS = [
  { value: "match_desc", label: "Pertinence (mon profil)" },
  { value: "name_asc", label: "Nom (A → Z)" },
  { value: "name_desc", label: "Nom (Z → A)" },
  { value: "offers_desc", label: "Plus d'offres" },
  { value: "offers_asc", label: "Moins d'offres" },
] as const;

const VIEW_MODE_KEY = "companies-view-mode";
function getStoredViewMode(): "list" | "grid" {
  if (typeof window === "undefined") return "list";
  try {
    const v = localStorage.getItem(VIEW_MODE_KEY);
    if (v === "list" || v === "grid") return v;
  } catch {}
  return "list";
}

function matchScoreColor(score: number): string {
  if (score >= 70) return "bg-[var(--status-success-bg)] text-[var(--status-success)]";
  if (score >= 40) return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
  return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
}

function CompanyCardSkeleton({ variant = "list" }: { variant?: "list" | "grid" }) {
  if (variant === "grid") {
    return (
      <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] animate-pulse">
        <CardContent className="p-5 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-2xl bg-[var(--muted)] mb-3" />
          <div className="h-5 w-3/4 rounded bg-[var(--muted)] mb-2" />
          <div className="h-4 w-1/2 rounded bg-[var(--muted)] mb-2" />
          <div className="h-3 w-1/3 rounded bg-[var(--muted)]" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] animate-pulse">
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-5 w-3/4 rounded bg-[var(--muted)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
            <div className="h-3 w-2/3 rounded bg-[var(--muted)]" />
            <div className="h-3 w-1/4 rounded bg-[var(--muted)]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function CompaniesList({ className = "" }: { className?: string }) {
  const [list, setList] = useState<CompanyItem[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [companySizes, setCompanySizes] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [sort, setSort] = useState<string>("name_asc");
  const [pageSize, setPageSize] = useState(DEFAULT_LIMIT);
  const [viewMode, setViewMode] = useState<"list" | "grid">(() => getStoredViewMode());

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlSyncedRef = useRef(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [companyDetail, setCompanyDetail] = useState<{
    id: string;
    companyName: string;
    companyWebsite: string | null;
    industry: string | null;
    companySize: string | null;
    headquarters: string | null;
    specializations: string | null;
    address: string | null;
    description: string | null;
    logoUrl: string | null;
    coverImageUrl: string | null;
    createdAt: string | null;
    offers: Array<{
      id: string;
      title: string;
      location: string | null;
      employmentType: string | null;
      seniority: string | null;
      publishedAt: string | null;
    }>;
  } | null>(null);
  const [similarCompanies, setSimilarCompanies] = useState<Array<{
    id: string;
    companyName: string;
    logoUrl: string | null;
    industry: string | null;
    publishedOffersCount?: number;
  }>>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const resultsPanelRef = useRef<HTMLDivElement>(null);

  function openDrawer(id: string) {
    setSelectedCompanyId(id);
    setDrawerOpen(true);
    setCompanyDetail(null);
    setSimilarCompanies([]);
    setLoadingDetail(true);
    fetch(`/api/companies/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((company) => {
        setCompanyDetail(company);
        const industry = company?.industry?.trim();
        if (industry) {
          const params = new URLSearchParams({ limit: "4", excludeId: id, industry });
          return fetch(`/api/companies?${params}`).then((res) => res.json()).then((data: ApiResponse) => {
            setSimilarCompanies((data.companies ?? []).map((co) => ({
              id: co.id,
              companyName: co.companyName,
              logoUrl: co.logoUrl,
              industry: co.industry,
              publishedOffersCount: co.publishedOffersCount,
            })));
          });
        }
      })
      .catch(() => setCompanyDetail(null))
      .finally(() => setLoadingDetail(false));
  }

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {}
  }, [viewMode]);

  const fetchCompanies = useCallback((p: number, limitOverride?: number, overrides?: { q?: string; industry?: string; companySize?: string; sort?: string }) => {
    const limit = limitOverride ?? pageSize;
    const qVal = overrides?.q !== undefined ? overrides.q : q;
    const ind = overrides?.industry !== undefined ? overrides.industry : industry;
    const size = overrides?.companySize !== undefined ? overrides.companySize : companySize;
    const sortVal = overrides?.sort !== undefined ? overrides.sort : sort;
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: String(limit), sort: sortVal });
    if (qVal.trim()) params.set("q", qVal.trim());
    if (ind) params.set("industry", ind);
    if (size) params.set("companySize", size);
    fetch(`/api/companies?${params}`)
      .then((r) => r.json())
      .then((data: ApiResponse) => {
        setList(data.companies ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
        setTotalPages(data.totalPages ?? 0);
        if (limitOverride != null) setPageSize(limitOverride);
        if (Array.isArray(data.industries)) setIndustries(data.industries);
        if (Array.isArray(data.companySizes)) setCompanySizes(data.companySizes);
        const sp = new URLSearchParams();
        if ((data.page ?? 1) > 1) sp.set("page", String(data.page ?? 1));
        if ((limitOverride ?? pageSize) !== DEFAULT_LIMIT) sp.set("pageSize", String(limitOverride ?? pageSize));
        if (qVal.trim()) sp.set("q", qVal.trim());
        if (ind) sp.set("industry", ind);
        if (size) sp.set("companySize", size);
        if (sortVal && sortVal !== "name_asc") sp.set("sort", sortVal);
        const query = sp.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        resultsPanelRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch(() => {
        setList([]);
        setTotal(0);
        setTotalPages(0);
      })
      .finally(() => setLoading(false));
  }, [q, industry, companySize, sort, pageSize, pathname, router]);

  const fetchRef = useRef(fetchCompanies);
  useEffect(() => {
    fetchRef.current = fetchCompanies;
  }, [fetchCompanies]);

  const skipNextFilterRun = useRef(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) {
      if (skipNextFilterRun.current) return;
      fetchRef.current(1);
      return;
    }
    debounceRef.current = setTimeout(() => {
      fetchRef.current(1);
      debounceRef.current = null;
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q]);

  // Hydrate filters and pagination from URL once on mount (shareable links)
  useEffect(() => {
    const p = searchParams;
    const qInit = p.get("q") ?? "";
    const indInit = p.get("industry") ?? "";
    const sizeInit = p.get("companySize") ?? "";
    const sortInit = p.get("sort") ?? "name_asc";
    const pageNum = Math.max(1, parseInt(p.get("page") ?? "1", 10) || 1);
    const limitNum = [10, 20, 50].includes(parseInt(p.get("pageSize") ?? "", 10))
      ? parseInt(p.get("pageSize")!, 10) : DEFAULT_LIMIT;
    if (!urlSyncedRef.current) {
      urlSyncedRef.current = true;
      setQ(qInit);
      setIndustry(indInit);
      setCompanySize(sizeInit);
      setSort(SORT_OPTIONS.some((o) => o.value === sortInit) ? sortInit : "name_asc");
      setPage(pageNum);
      setPageSize(limitNum);
      fetchRef.current(pageNum, limitNum, { q: qInit, industry: indInit, companySize: sizeInit, sort: sortInit });
      return;
    }
    fetchRef.current(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: init from URL only on first mount
  }, []);

  useEffect(() => {
    if (skipNextFilterRun.current) {
      skipNextFilterRun.current = false;
      return;
    }
    fetchRef.current(1);
  }, [industry, companySize, sort]);

  const hasFilters = !!(q.trim() || industry || companySize);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchCompanies(1);
  }

  function resetFilters() {
    setQ("");
    setIndustry("");
    setCompanySize("");
    setSort("name_asc");
    setPage(1);
    setTimeout(() => fetchRef.current(1), 0);
  }

  function removeFilter(key: "q" | "industry" | "companySize") {
    if (key === "q") {
      setQ("");
      setTimeout(() => fetchRef.current(1), 0);
    }
    if (key === "industry") setIndustry("");
    if (key === "companySize") setCompanySize("");
    if (key !== "q") setPage(1);
  }

  return (
    <div className={`flex min-h-0 flex-col overflow-hidden ${className}`}>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-8 lg:overflow-hidden">
        {/* Left: filters — does not scroll; stays fixed in view */}
        <aside className="dashboard-left-column flex shrink-0 flex-col self-start overflow-visible" aria-label="Filtres de recherche">
          <Card className="card-linkedin card-lift overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)] w-full lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
            <CardContent className="p-5 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
              <form onSubmit={onSearch} className="space-y-4">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
                  <Search className="h-4 w-4 text-[var(--primary)]" aria-hidden /> Filtres
                </h2>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="companies-search" className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Recherche</label>
                    <Input
                      id="companies-search"
                      type="search"
                      placeholder="Nom, secteur, description…"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      className="h-10 rounded-xl border-[var(--input)]"
                      autoComplete="off"
                      aria-describedby="companies-search-hint"
                    />
                    <p id="companies-search-hint" className="sr-only">Rechercher par nom d&apos;entreprise, secteur ou description</p>
                  </div>
                  <div>
                    <label htmlFor="companies-industry" className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Secteur</label>
                    <select
                      id="companies-industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]"
                      aria-label="Filtrer par secteur"
                    >
                      <option value="">Tous les secteurs</option>
                      {industries.map((ind) => (
                        <option key={ind} value={ind}>{ind}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="companies-size" className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Taille</label>
                    <select
                      id="companies-size"
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]"
                      aria-label="Filtrer par taille d'entreprise"
                    >
                      <option value="">Toutes les tailles</option>
                      {companySizes.map((size) => (
                        <option key={size} value={size}>{COMPANY_SIZE_LABELS[size] ?? size}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="companies-sort" className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Trier par</label>
                    <select
                      id="companies-sort"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]"
                      aria-label="Ordre de tri"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="submit" size="sm" className="gap-1.5 rounded-full" disabled={loading} aria-busy={loading}>
                    <Search className="h-4 w-4" aria-hidden />
                    Rechercher
                  </Button>
                  {hasFilters && (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="gap-1.5 rounded-full" aria-label="Réinitialiser les filtres">
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      Réinitialiser
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </aside>

        {/* Right: results */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div ref={resultsPanelRef} className="scroll-panel scroll-panel-results relative flex-1 min-h-0 overflow-y-auto flex flex-col">
            <BackToTop scrollRef={resultsPanelRef} />
          <div className="flex-1 min-h-0 pb-24">
          {loading && list.length === 0 ? (
            <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" : "space-y-3"}>
              {Array.from({ length: viewMode === "grid" ? 6 : 5 }).map((_, i) => (
                <CompanyCardSkeleton key={i} variant={viewMode} />
              ))}
            </div>
          ) : list.length > 0 ? (
            <>
              <div className="sticky top-0 z-10 -mt-px border-b border-[var(--border)] bg-[var(--feed-bg)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--feed-bg)]/80 pb-4 mb-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-[var(--muted-foreground)] flex items-center gap-2 flex-wrap" role="status" aria-live="polite">
                      {loading && list.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          <Spinner size="sm" className="opacity-70" aria-hidden />
                          <span className="sr-only">Chargement</span>
                        </span>
                      )}
                      {total === 0 ? (
                        "0 résultat"
                      ) : pageSize === 1 ? (
                        `1 entreprise`
                      ) : (
                        <>
                          {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} sur <span className="font-medium text-[var(--foreground)]">{total}</span> entreprises
                        </>
                      )}
                    </p>
                    <span className="hidden sm:inline text-[var(--border)]" aria-hidden>·</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        className={`rounded-lg p-2 transition-colors ${viewMode === "list" ? "bg-[var(--primary)]/10 text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"}`}
                        aria-label="Vue liste"
                        aria-pressed={viewMode === "list"}
                      >
                        <LayoutList className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        className={`rounded-lg p-2 transition-colors ${viewMode === "grid" ? "bg-[var(--primary)]/10 text-[var(--primary)]" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"}`}
                        aria-label="Vue grille"
                        aria-pressed={viewMode === "grid"}
                      >
                        <LayoutGrid className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="hidden sm:inline text-[var(--border)]" aria-hidden>·</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--muted-foreground)]">Trier</span>
                      <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        className="h-8 rounded-lg border border-[var(--input)] bg-[var(--background)] pl-2.5 pr-8 py-1 text-sm text-[var(--foreground)]"
                        aria-label="Trier les résultats"
                      >
                        {SORT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                {industries.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 scrollbar-thin">
                    <button
                      type="button"
                      onClick={() => setIndustry("")}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${!industry ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--muted)]/50 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"}`}
                    >
                      Tous
                    </button>
                    {industries.slice(0, 12).map((ind) => (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => setIndustry(ind)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${industry === ind ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--muted)]/50 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"}`}
                      >
                        {ind}
                      </button>
                    ))}
                  </div>
                )}
                {hasFilters && (
                  <div className="flex flex-wrap items-center gap-2">
                    {q.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)]/50 px-2.5 py-1 text-sm">
                        &quot;{q.trim()}&quot;
                        <button type="button" onClick={() => removeFilter("q")} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer le filtre recherche">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    )}
                    {industry && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)]/50 px-2.5 py-1 text-sm">
                        {industry}
                        <button type="button" onClick={() => removeFilter("industry")} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer le filtre secteur">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    )}
                    {companySize && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)]/50 px-2.5 py-1 text-sm">
                        {COMPANY_SIZE_LABELS[companySize] ?? companySize}
                        <button type="button" onClick={() => removeFilter("companySize")} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer le filtre taille">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    )}
                    <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-7 rounded-full text-xs gap-1">
                      <RotateCcw className="h-3 w-3" aria-hidden /> Tout effacer
                    </Button>
                  </div>
                )}
              </div>
              <div className="mb-4 space-y-3">
              <ul className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" : "space-y-3"} role="list" aria-label="Liste des entreprises">
                {list.map((c) => (
                  <li key={c.id}>
                    {viewMode === "grid" ? (
                      <Card className="h-full overflow-hidden rounded-2xl border-[var(--card-border)] bg-[var(--card)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] hover:border-[var(--border)]">
                        <CardContent className="p-0 flex flex-col h-full">
                          <div
                            role="button"
                            tabIndex={0}
                            className="flex flex-col flex-1 p-5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-inset rounded-2xl cursor-pointer"
                            onClick={() => openDrawer(c.id)}
                            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDrawer(c.id); } }}
                          >
                            <div className="flex flex-col items-center text-center">
                              <div className="h-16 w-16 shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--muted)]/30 flex items-center justify-center overflow-hidden mb-3">
                                {c.logoUrl ? (
                                  c.logoUrl.startsWith("/") ? (
                                    <Image src={c.logoUrl} alt="" width={64} height={64} className="h-full w-full object-contain p-1" />
                                  ) : (
                                    <img src={c.logoUrl} alt="" className="h-full w-full object-contain p-1" width={64} height={64} />
                                  )
                                ) : (
                                  <Building2 className="h-8 w-8 text-[var(--muted-foreground)]" aria-hidden />
                                )}
                              </div>
                              <h3 className="font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors line-clamp-1">
                                {c.companyName}
                              </h3>
                              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5">
                                {c.matchScore != null && (
                                  <span
                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${matchScoreColor(c.matchScore)}`}
                                    title="Correspondance avec votre profil"
                                  >
                                    {c.matchScore}% match
                                  </span>
                                )}
                                {c.publishedOffersCount >= 3 && (
                                  <span className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                                    Active
                                  </span>
                                )}
                              </div>
                                {(c.industry || c.companySize) && (
                                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)] line-clamp-1">
                                    {[c.industry, c.companySize ? COMPANY_SIZE_LABELS[c.companySize] : null].filter(Boolean).join(" · ")}
                                  </p>
                                )}
                              <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                                <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                {c.publishedOffersCount} offre{c.publishedOffersCount > 1 ? "s" : ""} ouverte{c.publishedOffersCount > 1 ? "s" : ""}
                              </p>
                            </div>
                            <div className="mt-4 pt-4 border-t border-[var(--border)]">
                              {c.publishedOffersCount > 0 ? (
                                <Link
                                  href={`/dashboard/jobs?companyId=${encodeURIComponent(c.id)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center justify-center gap-1 w-full font-medium text-sm text-[var(--primary)] hover:gap-2 transition-all hover:underline"
                                  aria-label={`Voir les ${c.publishedOffersCount} offre${c.publishedOffersCount > 1 ? "s" : ""} de ${c.companyName}`}
                                >
                                  Voir les offres
                                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                                </Link>
                              ) : (
                                <span className="inline-flex items-center justify-center gap-1 w-full font-medium text-sm text-[var(--primary)] group-hover:gap-2 transition-all">
                                  Voir les offres
                                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                                </span>
                              )}
                            </div>
                          </div>
                          {c.companyWebsite && (
                            <a
                              href={c.companyWebsite.startsWith("http") ? c.companyWebsite : `https://${c.companyWebsite}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mx-5 mb-3 inline-flex items-center justify-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                              onClick={(e) => e.stopPropagation()}
                              aria-label="Site web"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                              Site web
                            </a>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] bg-[var(--card)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] hover:border-[var(--border)]">
                        <CardContent className="p-0">
                          <div
                            role="button"
                            tabIndex={0}
                            className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 rounded-2xl cursor-pointer"
                            onClick={() => openDrawer(c.id)}
                            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDrawer(c.id); } }}
                          >
                            <div className="flex items-start gap-4 min-w-0 flex-1">
                              <div className="h-14 w-14 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 flex items-center justify-center overflow-hidden">
                                {c.logoUrl ? (
                                  c.logoUrl.startsWith("/") ? (
                                    <Image src={c.logoUrl} alt="" width={56} height={56} className="h-full w-full object-contain p-1" />
                                  ) : (
                                    <img src={c.logoUrl} alt="" className="h-full w-full object-contain p-1" width={56} height={56} />
                                  )
                                ) : (
                                  <Building2 className="h-7 w-7 text-[var(--muted-foreground)]" aria-hidden />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
                                    {c.companyName}
                                  </h3>
                                  {c.matchScore != null && (
                                    <span
                                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${matchScoreColor(c.matchScore)}`}
                                      title="Correspondance avec votre profil"
                                    >
                                      {c.matchScore}% match
                                    </span>
                                  )}
                                  {c.publishedOffersCount >= 3 && (
                                    <span className="rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--primary)]">
                                      Entreprise active
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
                                  {c.industry && <span>{c.industry}</span>}
                                  {c.companySize && (
                                    <span className="rounded-md bg-[var(--muted)]/60 px-1.5 py-0.5 text-xs">
                                      {COMPANY_SIZE_LABELS[c.companySize] ?? c.companySize}
                                    </span>
                                  )}
                                </div>
                                {c.description && (
                                  <p className="mt-1 line-clamp-2 text-sm text-[var(--muted-foreground)]">{c.description}</p>
                                )}
                                <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                                  <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                  {c.publishedOffersCount} offre{c.publishedOffersCount > 1 ? "s" : ""} ouverte{c.publishedOffersCount > 1 ? "s" : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 border-t border-[var(--border)] pt-4 sm:border-t-0 sm:pt-0 sm:border-l sm:pl-5">
                              {c.companyWebsite && (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    window.open(c.companyWebsite!.startsWith("http") ? c.companyWebsite! : `https://${c.companyWebsite}`, "_blank", "noopener,noreferrer");
                                  }}
                                  aria-label="Site web de l'entreprise"
                                >
                                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                                  <span className="hidden sm:inline">Site web</span>
                                </button>
                              )}
                              {c.publishedOffersCount > 0 ? (
                                <Link
                                  href={`/dashboard/jobs?companyId=${encodeURIComponent(c.id)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-1.5 text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary)]/10 hover:underline transition-colors"
                                  aria-label={`Voir les ${c.publishedOffersCount} offre${c.publishedOffersCount > 1 ? "s" : ""} de ${c.companyName}`}
                                >
                                  Voir les offres
                                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                                </Link>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/5 px-3 py-1.5 text-sm font-medium text-[var(--primary)] group-hover:bg-[var(--primary)]/10 transition-colors">
                                  Voir les offres
                                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                                </span>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </li>
                ))}
              </ul>
              </div>
            </>
          ) : !loading ? (
            <Card className="overflow-hidden rounded-2xl border-[var(--card-border)]">
              <CardContent className="py-16 sm:py-20 px-6">
                <div className="max-w-md mx-auto text-center">
                  <div className="mx-auto w-20 h-20 rounded-2xl bg-[var(--muted)]/60 flex items-center justify-center mb-6" aria-hidden>
                    <Building2 className="h-10 w-10 text-[var(--muted-foreground)]" />
                  </div>
                <h3 className="text-xl font-semibold text-[var(--foreground)]">
                  {hasFilters ? "Aucun résultat pour ces critères" : "Aucune entreprise avec des offres pour l’instant"}
                </h3>
                <p className="mt-2 text-[var(--muted-foreground)]">
                  {hasFilters
                    ? "Essayez d’élargir la recherche ou de réinitialiser les filtres pour découvrir les entreprises qui recrutent."
                    : "Les entreprises qui publient des offres apparaîtront ici. En attendant, parcourez directement les offres d’emploi."}
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  {hasFilters ? (
                    <Button variant="outline" size="lg" className="rounded-full gap-2" onClick={resetFilters}>
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      Réinitialiser les filtres
                    </Button>
                  ) : (
                      <>
                        <Button asChild size="lg" className="rounded-full gap-2">
                          <Link href="/dashboard/jobs">
                            <Briefcase className="h-4 w-4" aria-hidden />
                            Explorer les offres
                          </Link>
                        </Button>
                        <Button variant="outline" size="lg" asChild className="rounded-full">
                          <Link href="/dashboard">Retour au tableau de bord</Link>
                        </Button>
                      </>
                    )}
                </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
          </div>
        {(totalPages > 1 || total > 0) && (
          <div className="sticky bottom-0 left-0 right-0 z-10 flex flex-col border-t border-[var(--border)] bg-[var(--feed-bg)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--feed-bg)]/80 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0 -4px 6px -1px rgb(0 0 0 / 0.05)]">
            <div className="pagination-bar-holder">
              <PaginationBar
                page={page}
                totalPages={totalPages}
                onPageChange={fetchCompanies}
                total={total}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                  fetchCompanies(1, size);
                }}
                label="entreprises"
              />
            </div>
          </div>
        )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={companyDetail?.companyName ?? (loadingDetail ? "Chargement…" : "Fiche entreprise")}
        side="right"
        className="max-w-[min(100vw,960px)]"
      >
        <div className="p-4">
          {loadingDetail && !companyDetail ? (
            <div className="flex items-center justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : companyDetail ? (
            <>
              <div className="mb-4">
                <Link
                  href={selectedCompanyId ? `/dashboard/companies/${selectedCompanyId}` : "/dashboard/companies"}
                  className="text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Voir la fiche complète →
                </Link>
              </div>
              <CompanyDetailBlock company={companyDetail} similarCompanies={similarCompanies} />
            </>
          ) : (
            <p className="py-8 text-center text-[var(--muted-foreground)]">Cette entreprise est introuvable.</p>
          )}
        </div>
      </Drawer>
    </div>
  </div>
  );
}
