"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Building2, LogIn, RotateCcw, ChevronDown, ChevronUp, SlidersHorizontal, X, Binoculars, Briefcase, Globe, Copy, Check } from "lucide-react";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { Drawer } from "@/components/ui/drawer";
import { JobOfferDetail } from "@/components/dashboard/JobOfferDetail";
import { Spinner } from "@/components/ui/spinner";
import { BackToTop } from "@/components/dashboard/BackToTop";
import { EMPLOYMENT_LABELS, SENIORITY_LABELS, WORK_MODE_LABELS } from "@/lib/offer-labels";

type LocationOption = { location: string; count: number };

type OfferItem = {
  id: string;
  title: string;
  description: string;
  city: string | null;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  workMode: string | null;
  publishedAt: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  company: { id: string; companyName: string; logoUrl: string | null; companyWebsite?: string | null; description?: string | null } | null;
  scout?: boolean;
};

function OfferCardSkeleton() {
  return (
    <Card className="overflow-hidden rounded-xl border-[var(--border)] animate-pulse">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-5 w-3/4 rounded bg-[var(--muted)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
            <div className="h-3 w-1/3 rounded bg-[var(--muted)]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function formatRelativeDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Publiée aujourd'hui";
  if (diffDays === 1) return "Publiée hier";
  if (diffDays < 7) return `Publiée il y a ${diffDays} jours`;
  if (diffDays < 30) return `Publiée il y a ${Math.floor(diffDays / 7)} sem.`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function isNewOffer(publishedAt: string | null): boolean {
  if (!publishedAt) return false;
  const d = new Date(publishedAt).getTime();
  const now = Date.now();
  return now - d < 7 * 24 * 60 * 60 * 1000;
}

function buildParams(
  page: number,
  pageSize: number,
  filters: {
    title: string;
    city: string;
    location: string;
    employmentType: string;
    seniority: string;
    workMode: string;
    salaryMin: string;
    salaryMax: string;
    skillsKeywords: string;
    scoutOnly: boolean;
  }
): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (filters.title.trim()) params.set("title", filters.title.trim());
  if (filters.city.trim()) params.set("city", filters.city.trim());
  if (filters.location.trim()) params.set("location", filters.location.trim());
  if (filters.employmentType) params.set("employmentType", filters.employmentType);
  if (filters.seniority) params.set("seniority", filters.seniority);
  if (filters.workMode) params.set("workMode", filters.workMode);
  if (filters.salaryMin.trim()) params.set("salaryMin", filters.salaryMin.trim());
  if (filters.salaryMax.trim()) params.set("salaryMax", filters.salaryMax.trim());
  if (filters.skillsKeywords.trim()) params.set("skillsKeywords", filters.skillsKeywords.trim());
  if (filters.scoutOnly) params.set("scout", "1");
  return params;
}

export function PublicOffersList({ missionsMode = false }: { missionsMode?: boolean }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const isMissionsPage = missionsMode || pathname === "/missions";

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1));
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(true);
  const [title, setTitle] = useState(() => searchParams.get("title") ?? "");
  const [city, setCity] = useState(() => searchParams.get("city") ?? "");
  const [location, setLocation] = useState(() => searchParams.get("location") ?? "");
  const [employmentType, setEmploymentType] = useState(() =>
    searchParams.get("employmentType") ?? (isMissionsPage ? "contract" : "")
  );
  const [seniority, setSeniority] = useState(() => searchParams.get("seniority") ?? "");
  const [workMode, setWorkMode] = useState(() => searchParams.get("workMode") ?? "");
  const [salaryMin, setSalaryMin] = useState(() => searchParams.get("salaryMin") ?? "");
  const [salaryMax, setSalaryMax] = useState(() => searchParams.get("salaryMax") ?? "");
  const [skillsKeywords, setSkillsKeywords] = useState(() => searchParams.get("skillsKeywords") ?? "");
  const [scoutOnly, setScoutOnly] = useState(() => searchParams.get("scout") === "1" || searchParams.get("scout") === "true");
  const [locationSuggestions, setLocationSuggestions] = useState<LocationOption[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const locationComboRef = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState(() => {
    const l = parseInt(searchParams.get("limit") ?? "6", 10) || 6;
    return Math.min(50, Math.max(6, l));
  });
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(() => searchParams.get("offerId"));
  const [detailData, setDetailData] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedOfferId, setCopiedOfferId] = useState<string | null>(null);
  const totalPages = Math.ceil(total / pageSize) || 1;
  const resultsPanelRef = useRef<HTMLDivElement>(null);

  const filterState = {
    title,
    city,
    location,
    employmentType,
    seniority,
    workMode,
    salaryMin,
    salaryMax,
    skillsKeywords,
    scoutOnly,
  };

  type SearchState = {
    page: number;
    pageSize: number;
    title: string;
    city: string;
    location: string;
    employmentType: string;
    seniority: string;
    workMode: string;
    salaryMin: string;
    salaryMax: string;
    skillsKeywords: string;
    scoutOnly: boolean;
  };

  function loadOffers(override?: Partial<SearchState>) {
    const s: SearchState = {
      page,
      pageSize,
      ...filterState,
      ...override,
    };
    const params = buildParams(s.page, s.pageSize, s);
    setLoading(true);
    fetch(`/api/job-offers?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setOffers(data.offers ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
      })
      .finally(() => setLoading(false));
  }

  function updateUrl(override?: Partial<SearchState>) {
    const s: SearchState = { page, pageSize, ...filterState, ...override };
    const params = buildParams(s.page, s.pageSize, s);
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  function updateUrlOfferId(offerId: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (offerId) params.set("offerId", offerId);
    else params.delete("offerId");
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (pathname === "/missions" && !searchParams.get("employmentType")) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("employmentType", "contract");
      router.replace(`/missions?${params.toString()}`, { scroll: false });
      return;
    }
    const p = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(6, parseInt(searchParams.get("limit") ?? "6", 10) || 6));
    const defaultEmployment = pathname === "/missions" ? "contract" : "";
    setPage(p);
    setPageSize(limit);
    setTitle(searchParams.get("title") ?? "");
    setCity(searchParams.get("city") ?? "");
    setLocation(searchParams.get("location") ?? "");
    setEmploymentType(searchParams.get("employmentType") ?? defaultEmployment);
    setSeniority(searchParams.get("seniority") ?? "");
    setWorkMode(searchParams.get("workMode") ?? "");
    setSalaryMin(searchParams.get("salaryMin") ?? "");
    setSalaryMax(searchParams.get("salaryMax") ?? "");
    setSkillsKeywords(searchParams.get("skillsKeywords") ?? "");
    setScoutOnly(searchParams.get("scout") === "1" || searchParams.get("scout") === "true");
    const state: SearchState = {
      page: p,
      pageSize: limit,
      title: searchParams.get("title") ?? "",
      city: searchParams.get("city") ?? "",
      location: searchParams.get("location") ?? "",
      employmentType: searchParams.get("employmentType") ?? defaultEmployment,
      seniority: searchParams.get("seniority") ?? "",
      workMode: searchParams.get("workMode") ?? "",
      salaryMin: searchParams.get("salaryMin") ?? "",
      salaryMax: searchParams.get("salaryMax") ?? "",
      skillsKeywords: searchParams.get("skillsKeywords") ?? "",
      scoutOnly: searchParams.get("scout") === "1" || searchParams.get("scout") === "true",
    };
    loadOffers(state);
    // Sync from URL (including browser back/forward)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- searchParams is the source of truth
  }, [searchParams, pathname]);

  useEffect(() => {
    if (!selectedOfferId) {
      setDetailData(null);
      return;
    }
    setDetailLoading(true);
    fetch(`/api/job-offers/${selectedOfferId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Not found"))))
      .then((data) => setDetailData(data))
      .catch(() => setDetailData(null))
      .finally(() => setDetailLoading(false));
  }, [selectedOfferId]);

  useEffect(() => {
    if (!locationOpen) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: "15" });
      if (location.trim()) params.set("q", location.trim());
      setLocationLoading(true);
      fetch(`/api/job-offers/locations?${params}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled) setLocationSuggestions(data.locations ?? []);
        })
        .catch(() => {
          if (!cancelled) setLocationSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setLocationLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [locationOpen, location]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (locationComboRef.current && !locationComboRef.current.contains(e.target as Node)) setLocationOpen(false);
    }
    if (locationOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [locationOpen]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    updateUrl({ page: 1 });
  }

  function resetFilters() {
    setTitle("");
    setCity("");
    setLocation("");
    setEmploymentType("");
    setSeniority("");
    setWorkMode("");
    setSalaryMin("");
    setSalaryMax("");
    setSkillsKeywords("");
    setScoutOnly(false);
    setLocationOpen(false);
    setPage(1);
    updateUrl({
      page: 1,
      title: "",
      city: "",
      location: "",
      employmentType: "",
      seniority: "",
      workMode: "",
      salaryMin: "",
      salaryMax: "",
      skillsKeywords: "",
      scoutOnly: false,
    });
  }

  const hasActiveFilters = !!(
    title.trim() ||
    city.trim() ||
    location.trim() ||
    employmentType ||
    seniority ||
    workMode ||
    salaryMin.trim() ||
    salaryMax.trim() ||
    skillsKeywords.trim() ||
    scoutOnly
  );

  const activeFilterCount = [
    title.trim(),
    city.trim(),
    location.trim(),
    employmentType,
    seniority,
    workMode,
    salaryMin.trim() || salaryMax.trim(),
    skillsKeywords.trim(),
    scoutOnly,
  ].filter(Boolean).length;

  function removeFilter(
    key:
      | "title"
      | "city"
      | "location"
      | "employmentType"
      | "seniority"
      | "workMode"
      | "salaryMin"
      | "salaryMax"
      | "skillsKeywords"
      | "scoutOnly"
  ) {
    switch (key) {
      case "title":
        setTitle("");
        break;
      case "city":
        setCity("");
        break;
      case "location":
        setLocation("");
        setLocationOpen(false);
        break;
      case "employmentType":
        setEmploymentType("");
        break;
      case "seniority":
        setSeniority("");
        break;
      case "workMode":
        setWorkMode("");
        break;
      case "salaryMin":
        setSalaryMin("");
        break;
      case "salaryMax":
        setSalaryMax("");
        break;
      case "skillsKeywords":
        setSkillsKeywords("");
        break;
      case "scoutOnly":
        setScoutOnly(false);
        break;
    }
    setPage(1);
    const cleared = {
      page: 1 as number,
      pageSize,
      title: key === "title" ? "" : title,
      city: key === "city" ? "" : city,
      location: key === "location" ? "" : location,
      employmentType: key === "employmentType" ? "" : employmentType,
      seniority: key === "seniority" ? "" : seniority,
      workMode: key === "workMode" ? "" : workMode,
      salaryMin: key === "salaryMin" ? "" : salaryMin,
      salaryMax: key === "salaryMax" ? "" : salaryMax,
      skillsKeywords: key === "skillsKeywords" ? "" : skillsKeywords,
      scoutOnly: key === "scoutOnly" ? false : scoutOnly,
    };
    updateUrl(cleared);
  }

  const filtersForm = (
    <Card className="overflow-hidden rounded-xl border-[var(--border)] shadow-[var(--shadow-sm)]">
      <CardContent className="p-4">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Filtres avancés</h2>
            <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="h-9 gap-1.5 rounded-lg text-xs font-medium">
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Mots-clés / Titre</label>
              <Input
                type="text"
                placeholder="Ex. Commercial, Développeur"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 rounded-xl border-[var(--input)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Ville</label>
              <Input
                type="text"
                placeholder="Ex. Paris, Lyon (filtre exact)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="relative" ref={locationComboRef}>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Lieu</label>
              <Input
                type="text"
                placeholder="Ex. Paris, Lyon, remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onFocus={() => setLocationOpen(true)}
                className="h-9 rounded-xl border-[var(--input)] pr-8"
                aria-autocomplete="list"
                aria-expanded={locationOpen}
                aria-controls="public-location-listbox"
                role="combobox"
                aria-label="Lieu (ville ou région)"
              />
              <button
                type="button"
                onClick={() => setLocationOpen((o) => !o)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                aria-expanded={locationOpen}
                tabIndex={-1}
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              {locationOpen && (
                <ul
                  id="public-location-listbox"
                  role="listbox"
                  className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg"
                >
                  <li role="option" aria-selected={!location}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                      onClick={() => { setLocation(""); setLocationOpen(false); }}
                    >
                      <span className="font-medium">Tous les lieux</span>
                    </button>
                  </li>
                  {locationLoading ? (
                    <li className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-[var(--muted-foreground)]">
                      <Spinner size="sm" />
                      Chargement…
                    </li>
                  ) : (
                    locationSuggestions.map((opt) => (
                      <li key={opt.location} role="option" aria-selected={location === opt.location}>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                          onClick={() => { setLocation(opt.location); setLocationOpen(false); }}
                        >
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                            {opt.location}
                          </span>
                          <span className="text-xs text-[var(--muted-foreground)]">{opt.count} offre{opt.count !== 1 ? "s" : ""}</span>
                        </button>
                      </li>
                    ))
                  )}
                  {!locationLoading && locationSuggestions.length === 0 && (
                    <li className="px-3 py-2 text-sm text-[var(--muted-foreground)]">Aucun lieu trouvé</li>
                  )}
                </ul>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Type de contrat</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
              >
                <option value="">Tous</option>
                {Object.entries(EMPLOYMENT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Séniorité</label>
              <select
                value={seniority}
                onChange={(e) => setSeniority(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
              >
                <option value="">Toutes</option>
                {Object.entries(SENIORITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Mode de travail</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
              >
                <option value="">Tous</option>
                {Object.entries(WORK_MODE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Salaire min (K€ brut/an)</label>
              <Input
                type="number"
                min={0}
                placeholder="Ex. 35"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="h-9 rounded-xl border-[var(--input)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Salaire max (K€ brut/an)</label>
              <Input
                type="number"
                min={0}
                placeholder="Ex. 55"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="h-9 rounded-xl border-[var(--input)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Compétences / Mots-clés</label>
              <Input
                type="text"
                placeholder="Ex. React, Python (séparés par des virgules)"
                value={skillsKeywords}
                onChange={(e) => setSkillsKeywords(e.target.value)}
                className="h-9 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="public-filter-scout"
                checked={scoutOnly}
                onChange={(e) => setScoutOnly(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--input)] text-[var(--primary)] focus:ring-[var(--primary)]"
              />
              <label htmlFor="public-filter-scout" className="text-sm font-medium text-[var(--foreground)] cursor-pointer">
                Offres Scout uniquement
              </label>
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">
              Les offres Scout sont repérées par notre équipe (profil particulièrement recherché).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" size="sm" className="h-9 gap-1.5 rounded-lg" disabled={loading} aria-busy={loading}>
              {loading ? <Spinner size="sm" /> : <Search className="h-4 w-4" />}
              Appliquer
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );

  return (
    <div className="jobs-browse-w flex min-h-0 flex-1 flex-col">
      <a
        href="#offres-results"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller à la liste des offres
      </a>
      {/* Top bar: Filtres + count (same as candidate page, without IA) */}
      <div className="mb-4 flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
        <button
          type="button"
          onClick={() => setFiltersPanelOpen((o) => !o)}
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
            filtersPanelOpen
              ? "border-[var(--primary)] bg-[var(--secondary)] text-[var(--primary)]"
              : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
          }`}
          aria-expanded={filtersPanelOpen}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Filtres</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-bold text-[var(--primary-foreground)]">
              {activeFilterCount}
            </span>
          )}
        </button>
        <span className="text-xs text-[var(--gray-500)]">Raccourcis :</span>
        <button
          type="button"
          onClick={() => {
            const next = employmentType === "contract" ? "" : "contract";
            setEmploymentType(next);
            setPage(1);
            setFiltersPanelOpen(true);
            updateUrl({ page: 1, employmentType: next });
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
            employmentType === "contract"
              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
              : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
          }`}
          aria-pressed={employmentType === "contract"}
          aria-label={employmentType === "contract" ? "Retirer le filtre missions" : "Afficher les missions et freelance"}
        >
          <Briefcase className="h-3.5 w-3.5" />
          Missions &amp; freelance
        </button>
        <button
          type="button"
          onClick={() => {
            const next = workMode === "remote" ? "" : "remote";
            setWorkMode(next);
            setPage(1);
            setFiltersPanelOpen(true);
            updateUrl({ page: 1, workMode: next });
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
            workMode === "remote"
              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
              : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
          }`}
          aria-pressed={workMode === "remote"}
          aria-label={workMode === "remote" ? "Retirer le filtre télétravail" : "Afficher les offres 100% télétravail"}
        >
          <Globe className="h-3.5 w-3.5" />
          100% télétravail
        </button>
        {total > 0 && (
          <p className="text-sm text-[var(--muted-foreground)]">
            <strong className="font-semibold text-[var(--foreground)]">{total}</strong> offre{total !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 gap-6 lg:gap-y-8 lg:grid-cols-[minmax(0,300px)_1fr] ${!filtersPanelOpen ? "lg:gap-x-0 lg:!grid-cols-[0fr_1fr]" : "lg:gap-x-8"}`}
      >
        {/* Left: filters — collapsible (same as candidate) */}
        <aside
          className={`flex shrink-0 flex-col transition-[width,opacity] duration-200 lg:overflow-hidden ${
            filtersPanelOpen ? "w-full max-w-[300px] opacity-100" : "lg:w-0 lg:max-w-0 lg:opacity-0 lg:pointer-events-none"
          }`}
        >
          <div className="hidden lg:block">{filtersForm}</div>
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--white)] px-4 py-3 text-left font-medium text-[var(--foreground)] shadow-sm"
              aria-expanded={filtersOpen}
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" />
                Filtres
                {hasActiveFilters && (
                  <span className="rounded-full bg-[var(--primary)]/20 px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
                    Actifs
                  </span>
                )}
              </span>
              {filtersOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            {filtersOpen && <div className="mt-3">{filtersForm}</div>}
          </div>
        </aside>

        {/* Results list — full width of second column (no third column) */}
        <div id="offres-results" ref={resultsPanelRef} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto" aria-label="Liste des offres d'emploi" aria-busy={loading}>
        {/* Active filters bar */}
        <div className="flex flex-col gap-2">
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {title.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  Titre
                  <button type="button" onClick={() => removeFilter("title")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre titre">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {city.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  Ville
                  <button type="button" onClick={() => removeFilter("city")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre ville">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {location.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  Lieu
                  <button type="button" onClick={() => removeFilter("location")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre lieu">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {employmentType && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  {EMPLOYMENT_LABELS[employmentType] ?? employmentType}
                  <button type="button" onClick={() => removeFilter("employmentType")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer type contrat">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {seniority && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  {SENIORITY_LABELS[seniority] ?? seniority}
                  <button type="button" onClick={() => removeFilter("seniority")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer séniorité">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {workMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  {WORK_MODE_LABELS[workMode] ?? workMode}
                  <button type="button" onClick={() => removeFilter("workMode")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer mode travail">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {(salaryMin.trim() || salaryMax.trim()) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  Salaire
                  <button
                    type="button"
                    onClick={() => {
                      setSalaryMin("");
                      setSalaryMax("");
                      setPage(1);
                      updateUrl({ page: 1, salaryMin: "", salaryMax: "" });
                    }}
                    className="rounded-full p-0.5 hover:bg-[var(--primary)]/20"
                    aria-label="Retirer filtre salaire"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {skillsKeywords.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  Compétences
                  <button type="button" onClick={() => removeFilter("skillsKeywords")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer compétences">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
              {scoutOnly && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                  <Binoculars className="h-3.5 w-3.5" />
                  Scout
                  <button type="button" onClick={() => removeFilter("scoutOnly")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre Scout">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
        {loading && offers.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <OfferCardSkeleton key={i} />
            ))}
          </div>
        ) : offers.length > 0 ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--secondary)] px-3 py-1.5 text-sm font-medium text-[var(--secondary-foreground)]">
                <span>{total}</span> offre{total !== 1 ? "s" : ""} trouvée{total !== 1 ? "s" : ""}
              </p>
            </div>
            <ul className="space-y-3">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <Card
                    role="button"
                    tabIndex={0}
                    className={`overflow-hidden rounded-xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] lg:cursor-pointer ${
                      selectedOfferId === offer.id ? "ring-2 ring-[var(--primary)]" : ""
                    }`}
                    onClick={() => {
                        setSelectedOfferId(offer.id);
                        updateUrlOfferId(offer.id);
                      }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedOfferId(offer.id);
                        updateUrlOfferId(offer.id);
                      }
                    }}
                    aria-label={`Voir le détail de l'offre : ${offer.title}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        {offer.company ? (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                            {offer.company.logoUrl ? (
                              offer.company.logoUrl.startsWith("/") ? (
                                <Image src={offer.company.logoUrl} alt="" width={56} height={56} className="h-full w-full object-contain" />
                              ) : (
                                <Image src={offer.company.logoUrl} alt="" width={56} height={56} className="h-full w-full object-contain" unoptimized />
                              )
                            ) : (
                              <Building2 className="h-6 w-6 text-[var(--muted-foreground)]" />
                            )}
                          </div>
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                            <Building2 className="h-6 w-6 text-[var(--muted-foreground)]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-semibold text-[var(--foreground)]">
                              <Link href={`/offres/${offer.id}`} className="hover:text-[var(--primary)] hover:underline" onClick={(e) => e.stopPropagation()}>
                                {offer.title}
                              </Link>
                            </h2>
                            {isNewOffer(offer.publishedAt) && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" title="Offre publiée il y a moins de 7 jours">
                                Nouveau
                              </span>
                            )}
                            {offer.employmentType === "contract" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--primary)]" title="Offre type mission / freelance">
                                <Briefcase className="h-3 w-3" />
                                Mission
                              </span>
                            )}
                            {offer.scout && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-bg)] px-2 py-0.5 text-xs font-medium text-[var(--accent-teal)]" title="Offre repérée par notre équipe — profil particulièrement recherché.">
                                <Binoculars className="h-3 w-3" />
                                Scout
                              </span>
                            )}
                          </div>
                          {offer.company && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                              {offer.company.companyName}
                              {offer.company.id && (
                                <Link
                                  href={`/careers/${offer.company.id}`}
                                  className="text-[var(--primary)] hover:underline"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Voir la vitrine entreprise ${offer.company!.companyName}`}
                                >
                                  Voir l&apos;entreprise
                                </Link>
                              )}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted-foreground)]">
                            {offer.city && (
                              <span className="flex items-center gap-0.5 font-medium text-[var(--foreground)]">
                                <MapPin className="h-3 shrink-0" />
                                Ville : {offer.city}
                              </span>
                            )}
                            {offer.location && (
                              <span className="flex items-center gap-0.5">
                                {offer.city ? "Lieu : " : <MapPin className="h-3 shrink-0" />}
                                {offer.location}
                              </span>
                            )}
                            {!offer.city && !offer.location && (
                              <span className="flex items-center gap-0.5">
                                <MapPin className="h-3 shrink-0" />
                                —
                              </span>
                            )}
                            {offer.employmentType && (
                              <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 font-medium text-[var(--secondary-foreground)]">
                                {EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType}
                              </span>
                            )}
                            {offer.seniority && (
                              <span>{SENIORITY_LABELS[offer.seniority] ?? offer.seniority}</span>
                            )}
                            {offer.workMode && (
                              <span>{WORK_MODE_LABELS[offer.workMode] ?? offer.workMode}</span>
                            )}
                          </div>
                          {(offer.salaryMin != null || offer.salaryMax != null) ? (
                            <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
                              {offer.salaryMin != null && offer.salaryMax != null
                                ? `${offer.salaryMin}–${offer.salaryMax} K€ brut/an`
                                : offer.salaryMin != null
                                  ? `À partir de ${offer.salaryMin} K€`
                                  : `Jusqu'à ${offer.salaryMax} K€`}
                            </p>
                          ) : (
                            <p className="mt-1 inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300" role="status">
                              Salaire non communiqué
                            </p>
                          )}
                          <p className="mt-1 line-clamp-2 text-sm text-[var(--gray-600)]">
                            {offer.description?.replace(/\s+/g, " ").trim().slice(0, 200)}
                            {(offer.description?.length ?? 0) > 200 ? "…" : ""}
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                            {formatRelativeDate(offer.publishedAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const url = `${typeof window !== "undefined" ? window.location.origin : ""}/offres/${offer.id}`;
                              navigator.clipboard.writeText(url).then(() => {
                                setCopiedOfferId(offer.id);
                                setTimeout(() => setCopiedOfferId(null), 2000);
                              });
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                            aria-label={copiedOfferId === offer.id ? "Lien copié" : "Copier le lien de cette offre"}
                          >
                            {copiedOfferId === offer.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                          </button>
                          <Button variant="default" size="sm" asChild className="rounded-full gap-1.5">
                            <Link href={`/offres/${offer.id}`} onClick={(e) => e.stopPropagation()}>
                              Voir l&apos;offre →
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
            {(totalPages > 1 || total > 0) && (
              <div className="pagination-bar-holder">
                <PaginationBar
                  page={page}
                  totalPages={totalPages}
                  onPageChange={(p) => {
                    setPage(p);
                    updateUrl({ page: p });
                  }}
                  total={total}
                  pageSize={pageSize}
                  pageSizeOptions={[6, 12, 20, 50]}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                    updateUrl({ page: 1, pageSize: size });
                  }}
                  label="offres"
                />
              </div>
            )}
          </>
        ) : (
          <Card className="card-exsit overflow-hidden rounded-xl">
            <CardContent className="py-12 px-6 text-center">
              <Building2 className="mx-auto h-12 w-12 text-[var(--muted-foreground)]" />
              <h3 className="mt-4 text-lg font-semibold text-[var(--foreground)]">
                {hasActiveFilters ? "Aucune offre ne correspond à vos critères" : "Aucune offre pour le moment"}
              </h3>
              <p className="mt-2 text-sm text-[var(--gray-500)]">
                {hasActiveFilters
                  ? "Essayez d'élargir vos filtres (lieu, type de contrat, salaire) ou réinitialisez pour voir toutes les offres."
                  : "Les recruteurs publient régulièrement de nouvelles offres. Revenez plus tard ou créez un compte pour être alerté."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters ? (
                  <Button variant="outline" className="rounded-full gap-1.5" onClick={resetFilters}>
                    <RotateCcw className="h-4 w-4" />
                    Réinitialiser les filtres
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" className="rounded-full" asChild>
                      <Link href="/offres">Actualiser la liste</Link>
                    </Button>
                    <Button variant="default" className="rounded-full gap-1.5" asChild>
                      <Link href="/register?role=recruiter">Publier des offres (recruteur)</Link>
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="rounded-xl border-2 border-[var(--primary)]/20 bg-[var(--secondary)]/30 p-6 text-center">
          <p className="font-semibold text-[var(--foreground)]">Pour postuler, créez un compte candidat gratuit</p>
          <p className="mt-1 text-sm text-[var(--gray-600)]">
            Accédez à la fiche détaillée, enregistrez vos favoris et déposez votre candidature en un clic.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild className="gap-2 rounded-full bg-[var(--primary)]">
              <Link href="/register?role=candidate">
                <LogIn className="h-4 w-4" />
                S&apos;inscrire (candidat)
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/login">Déjà un compte ? Connexion</Link>
            </Button>
          </div>
        </div>
        </div>
      </div>

      {/* Detail: Drawer with JobOfferDetail (same as candidate page) */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {selectedOfferId && detailData && typeof detailData === "object" && "title" in detailData
          ? `Détail de l'offre ${(detailData as { title: string }).title} affiché.`
          : !loading && offers.length > 0
            ? `${total} offre${total !== 1 ? "s" : ""} trouvée${total !== 1 ? "s" : ""}.`
            : !loading && offers.length === 0 && !hasActiveFilters
              ? "Aucune offre pour le moment."
              : !loading && offers.length === 0 && hasActiveFilters
                ? "Aucune offre ne correspond à vos critères."
                : null}
      </div>
      <Drawer
        open={!!selectedOfferId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOfferId(null);
            updateUrlOfferId(null);
          }
        }}
        title={detailData && typeof detailData === "object" && "title" in detailData ? String(detailData.title) : "Détail de l'offre"}
      >
        {detailLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <Spinner size="lg" />
            <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
          </div>
        ) : detailData && typeof detailData === "object" ? (
          <JobOfferDetail offer={detailData as Parameters<typeof JobOfferDetail>[0]["offer"]} />
        ) : null}
      </Drawer>

      <BackToTop scrollRef={resultsPanelRef} />
    </div>
  );
}
