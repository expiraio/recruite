"use client";

import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Building2, RotateCcw, Bookmark, BookmarkCheck, ChevronDown, Sparkles, SlidersHorizontal, X, Globe, Clock, Binoculars, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { BackToTop } from "@/components/dashboard/BackToTop";
import { JobOfferDetail } from "@/components/dashboard/JobOfferDetail";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";
import { EMPLOYMENT_LABELS, SENIORITY_LABELS, WORK_MODE_LABELS } from "@/lib/offer-labels";
import { TIMEZONE_OPTIONS, getDefaultTimezone } from "@/lib/timezones";

type OfferItem = {
  id: string;
  title: string;
  description: string;
  city: string | null;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  workMode: string | null;
  timezone?: string | null;
  publishedAt: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  benefits: string | null;
  company: { id: string; companyName: string; companyWebsite: string | null; logoUrl: string | null } | null;
  recruiter: { firstName: string; lastName: string };
  matchScore?: number;
  scout?: boolean;
};

type CompanyOption = { id: string; companyName: string; industry: string | null; publishedOffersCount?: number };
type LocationOption = { location: string; count: number };

function formatRelativeDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Publiée aujourd'hui";
  if (diffDays === 1) return "Publiée hier";
  if (diffDays < 7) return `Publiée il y a ${diffDays} jours`;
  if (diffDays < 30) return `Publiée il y a ${Math.floor(diffDays / 7)} sem.`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function matchScoreColor(score: number): string {
  if (score >= 70) return "bg-[var(--status-success-bg)] text-[var(--status-success)]";
  if (score >= 40) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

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

export function JobOffersBrowse({ className = "" }: { className?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [myApplicationByOfferId, setMyApplicationByOfferId] = useState<Record<string, "applied" | "saved">>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1));
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState(() => searchParams.get("title") ?? "");
  const [location, setLocation] = useState(() => searchParams.get("location") ?? "");
  const [companyId, setCompanyId] = useState(() => searchParams.get("companyId") ?? "");
  const [employmentType, setEmploymentType] = useState(() => searchParams.get("employmentType") ?? "");
  const [seniority, setSeniority] = useState(() => searchParams.get("seniority") ?? "");
  const [workMode, setWorkMode] = useState(() => searchParams.get("workMode") ?? "");
  const [timezone, setTimezone] = useState(() => searchParams.get("timezone") ?? "");
  const [userTimezone, setUserTimezone] = useState<string | null>(null); // from preferences, for "Mon fuseau"
  const [salaryMin, setSalaryMin] = useState(() => searchParams.get("salaryMin") ?? "");
  const [salaryMax, setSalaryMax] = useState(() => searchParams.get("salaryMax") ?? "");
  const [skillsKeywords, setSkillsKeywords] = useState(() => searchParams.get("skillsKeywords") ?? "");
  const [savingOfferId, setSavingOfferId] = useState<string | null>(null);
  const [scoutOnly, setScoutOnly] = useState(() => searchParams.get("scout") === "1" || searchParams.get("scout") === "true");
  const [companySearch, setCompanySearch] = useState("");
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companySearchLoading, setCompanySearchLoading] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<CompanyOption | null>(null);
  const companyComboRef = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState(() => {
    const l = parseInt(searchParams.get("limit") ?? "6", 10) || 6;
    return Math.min(50, Math.max(6, l));
  });
  const [scoreFilter, setScoreFilter] = useState<"all" | "50" | "75" | "90">(() => {
    const v = searchParams.get("scoreMin");
    return v === "50" || v === "75" || v === "90" ? v : "all";
  });
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(() => searchParams.get("offerId"));
  const [detailData, setDetailData] = useState<{
    offer: Record<string, unknown>;
    matchScore?: number;
    matchReel?: { overall: number; skillsScore: number; workContextScore: number; trajectoryScore: number; strengths: string[]; concerns: string[]; alerts: string[] };
    similarOffers?: { id: string; title: string; location: string | null; company: { id: string; companyName: string; logoUrl: string | null } | null }[];
    salaryBenchmark?: { avgMin: number; avgMax: number; count: number; belowMarketPercent?: number; aboveMarketPercent?: number };
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [aiSearchLoading, setAiSearchLoading] = useState(false);
  const [lastExtractedFilters, setLastExtractedFilters] = useState<{
    title?: string | null;
    location?: string | null;
    employmentType?: string | null;
    seniority?: string | null;
    workMode?: string | null;
    skillsKeywords?: string | null;
  } | null>(null);
  const [locationSuggestions, setLocationSuggestions] = useState<LocationOption[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const locationComboRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<{ offersCount: number; candidatesCount: number } | null>(null);

  const totalPages = Math.ceil(total / pageSize) || 1;
  const activeFilterCount = [
    title.trim(),
    location.trim(),
    companyId,
    employmentType,
    seniority,
    workMode,
    timezone.trim(),
    salaryMin.trim(),
    salaryMax.trim(),
    skillsKeywords.trim(),
    scoreFilter !== "all",
    scoutOnly,
  ].filter(Boolean).length;

  type FilterKey = "title" | "location" | "companyId" | "employmentType" | "seniority" | "workMode" | "timezone" | "salaryMin" | "salaryMax" | "skillsKeywords" | "scoreFilter" | "scoutOnly";
  function removeFilter(key: FilterKey) {
    if (key === "title") setTitle("");
    else if (key === "location") setLocation("");
    else if (key === "companyId") { setCompanyId(""); setSelectedCompany(null); setCompanySearch(""); }
    else if (key === "employmentType") setEmploymentType("");
    else if (key === "seniority") setSeniority("");
    else if (key === "workMode") setWorkMode("");
    else if (key === "timezone") setTimezone("");
    else if (key === "salaryMin") setSalaryMin("");
    else if (key === "salaryMax") setSalaryMax("");
    else if (key === "skillsKeywords") setSkillsKeywords("");
    else if (key === "scoreFilter") setScoreFilter("all");
    else if (key === "scoutOnly") setScoutOnly(false);
    setPage(1);
    const override: Parameters<typeof updateUrl>[0] = { page: 1 };
    if (key === "title") override.title = "";
    if (key === "location") override.location = "";
    if (key === "companyId") override.companyId = "";
    if (key === "employmentType") override.employmentType = "";
    if (key === "seniority") override.seniority = "";
    if (key === "workMode") override.workMode = "";
    if (key === "timezone") override.timezone = "";
    if (key === "salaryMin") override.salaryMin = "";
    if (key === "salaryMax") override.salaryMax = "";
    if (key === "skillsKeywords") override.skillsKeywords = "";
    if (key === "scoreFilter") override.scoreFilter = "all";
    if (key === "scoutOnly") override.scoutOnly = false;
    updateUrl(override);
  }

  function updateUrl(override: { page?: number; pageSize?: number; title?: string; location?: string; companyId?: string; employmentType?: string; seniority?: string; workMode?: string; timezone?: string; salaryMin?: string; salaryMax?: string; skillsKeywords?: string; scoreFilter?: "all" | "50" | "75" | "90"; scoutOnly?: boolean }) {
    const p = override.page ?? page;
    const limit = override.pageSize ?? pageSize;
    const t = override.title ?? title;
    const loc = override.location ?? location;
    const cid = override.companyId ?? companyId;
    const et = override.employmentType ?? employmentType;
    const sen = override.seniority ?? seniority;
    const wm = override.workMode ?? workMode;
    const tz = override.timezone ?? timezone;
    const smin = override.salaryMin ?? salaryMin;
    const smax = override.salaryMax ?? salaryMax;
    const sk = override.skillsKeywords ?? skillsKeywords;
    const sf = override.scoreFilter ?? scoreFilter;
    const so = override.scoutOnly ?? scoutOnly;
    const params = new URLSearchParams({ page: String(p), limit: String(limit) });
    if (t.trim()) params.set("title", t.trim());
    if (loc.trim()) params.set("location", loc.trim());
    if (cid) params.set("companyId", cid);
    if (et) params.set("employmentType", et);
    if (sen) params.set("seniority", sen);
    if (wm) params.set("workMode", wm);
    if (tz.trim()) params.set("timezone", tz.trim());
    if (smin.trim()) params.set("salaryMin", smin.trim());
    if (smax.trim()) params.set("salaryMax", smax.trim());
    if (sk.trim()) params.set("skillsKeywords", sk.trim());
    if (sf !== "all") params.set("scoreMin", sf);
    if (so) params.set("scout", "1");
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

  // Requête API entreprises (avec debounce) pour le filtre dynamique
  useEffect(() => {
    if (!companyOpen) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: "20" });
      if (companySearch.trim()) params.set("q", companySearch.trim());
      setCompanySearchLoading(true);
      fetch(`/api/companies?${params}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled) setCompanies(data.companies ?? []);
        })
        .catch(() => {
          if (!cancelled) setCompanies([]);
        })
        .finally(() => {
          if (!cancelled) setCompanySearchLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [companyOpen, companySearch]);

  // Location autocomplete
  useEffect(() => {
    if (!locationOpen) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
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
      window.clearTimeout(timeout);
    };
  }, [locationOpen, location]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (companyComboRef.current && !companyComboRef.current.contains(e.target as Node)) {
        setCompanyOpen(false);
      }
      if (locationComboRef.current && !locationComboRef.current.contains(e.target as Node)) {
        setLocationOpen(false);
      }
    }
    if (companyOpen || locationOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [companyOpen, locationOpen]);

  const filteredCompanies = useMemo(() => companies, [companies]);

  function fetchCompanies() {
    fetch("/api/companies?limit=100")
      .then((r) => r.json())
      .then((data) => setCompanies(data.companies ?? []))
      .catch(() => setCompanies([]));
  }

  function fetchMyApplications() {
    fetch("/api/candidates/job-offers/applications")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { jobOfferId?: string; jobOffer?: { id: string }; status: string }[]) => {
        const map: Record<string, "applied" | "saved"> = {};
        for (const app of list) {
          const offerId = app.jobOffer?.id ?? app.jobOfferId;
          if (offerId && (app.status === "applied" || app.status === "saved")) {
            map[offerId] = app.status as "applied" | "saved";
          }
        }
        setMyApplicationByOfferId(map);
      })
      .catch(() => setMyApplicationByOfferId({}));
  }

  // Sync from URL (initial load + browser back/forward) and fetch
  useEffect(() => {
    const p = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(6, parseInt(searchParams.get("limit") ?? "6", 10) || 6));
    setPage(p);
    setPageSize(limit);
    setTitle(searchParams.get("title") ?? "");
    setLocation(searchParams.get("location") ?? "");
    setCompanyId(searchParams.get("companyId") ?? "");
    setEmploymentType(searchParams.get("employmentType") ?? "");
    setSeniority(searchParams.get("seniority") ?? "");
    setWorkMode(searchParams.get("workMode") ?? "");
    setTimezone(searchParams.get("timezone") ?? "");
    setSalaryMin(searchParams.get("salaryMin") ?? "");
    setSalaryMax(searchParams.get("salaryMax") ?? "");
    setSkillsKeywords(searchParams.get("skillsKeywords") ?? "");
    const scoreMinVal = searchParams.get("scoreMin");
    setScoreFilter(scoreMinVal === "50" || scoreMinVal === "75" || scoreMinVal === "90" ? scoreMinVal : "all");
    setScoutOnly(searchParams.get("scout") === "1" || searchParams.get("scout") === "true");
    const params = new URLSearchParams({ page: String(p), limit: String(limit) });
    if (searchParams.get("title")) params.set("title", searchParams.get("title")!);
    if (searchParams.get("location")) params.set("location", searchParams.get("location")!);
    if (searchParams.get("companyId")) params.set("companyId", searchParams.get("companyId")!);
    if (searchParams.get("employmentType")) params.set("employmentType", searchParams.get("employmentType")!);
    if (searchParams.get("seniority")) params.set("seniority", searchParams.get("seniority")!);
    if (searchParams.get("workMode")) params.set("workMode", searchParams.get("workMode")!);
    if (searchParams.get("timezone")) params.set("timezone", searchParams.get("timezone")!);
    if (searchParams.get("salaryMin")) params.set("salaryMin", searchParams.get("salaryMin")!);
    if (searchParams.get("salaryMax")) params.set("salaryMax", searchParams.get("salaryMax")!);
    if (searchParams.get("skillsKeywords")) params.set("skillsKeywords", searchParams.get("skillsKeywords")!);
    if (scoreMinVal === "50" || scoreMinVal === "75" || scoreMinVal === "90") params.set("scoreMin", scoreMinVal);
    if (searchParams.get("scout") === "1" || searchParams.get("scout") === "true") params.set("scout", "1");
    setLoading(true);
    fetch(`/api/job-offers?${params}`)
      .then((r) => r.json())
      .then((data) => {
        const list = data.offers ?? [];
        setOffers(list);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
        const cid = searchParams.get("companyId") ?? "";
        if (cid && list.length > 0 && list[0].company) {
          setSelectedCompany({
            id: list[0].company.id,
            companyName: list[0].company.companyName,
            industry: null,
          });
        }
        resultsPanelRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    fetchCompanies();
    fetchMyApplications();
    fetch("/api/stats")
      .then((r) => r.json())
      .then((data) => setStats({ offersCount: data.offersCount ?? 0, candidatesCount: data.candidatesCount ?? 0 }))
      .catch(() => setStats(null));
    fetch("/api/users/me/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((prefs: { timezone?: string } | null) => {
        if (prefs?.timezone) setUserTimezone(prefs.timezone);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedOfferId) {
      setDetailData(null);
      return;
    }
    setDetailLoading(true);
    fetch(`/api/candidates/job-offers/${selectedOfferId}/detail`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed"))))
      .then((data) => {
        setDetailData({
          offer: data.offer,
          matchScore: data.matchScore,
          matchReel: data.matchReel,
          similarOffers: data.similarOffers ?? [],
          salaryBenchmark: data.salaryBenchmark,
        });
      })
      .catch(() => {
        setDetailData(null);
        toast.error("Impossible de charger le détail de l'offre");
      })
      .finally(() => setDetailLoading(false));
  }, [selectedOfferId]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    updateUrl({ page: 1 });
  }

  function runAISearch(e: React.FormEvent) {
    e.preventDefault();
    const q = aiQuery.trim();
    if (!q) return;
    setAiSearchLoading(true);
    setLastExtractedFilters(null);
    setOffers([]);
    setTotal(0);
    fetch("/api/candidates/job-offers/ai-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q, page: 1, limit: pageSize }),
    })
      .then((r) => r.json())
      .then((data) => {
        setOffers(data.offers ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
        const ef = data.extractedFilters;
        if (ef) {
          setLastExtractedFilters(ef);
          if (ef.title != null) setTitle(ef.title ?? "");
          if (ef.location != null) setLocation(ef.location ?? "");
          if (ef.employmentType != null) setEmploymentType(ef.employmentType ?? "");
          if (ef.seniority != null) setSeniority(ef.seniority ?? "");
          if (ef.workMode != null) setWorkMode(ef.workMode ?? "");
          if (ef.skillsKeywords != null) setSkillsKeywords(ef.skillsKeywords ?? "");
        }
        if (resultsPanelRef.current) resultsPanelRef.current.scrollTop = 0;
      })
      .catch(() => toast.error("Recherche indisponible"))
      .finally(() => setAiSearchLoading(false));
  }

  function resetFilters() {
    setTitle("");
    setLocation("");
    setCompanyId("");
    setSelectedCompany(null);
    setCompanySearch("");
    setEmploymentType("");
    setSeniority("");
    setWorkMode("");
    setTimezone("");
    setSalaryMin("");
    setSalaryMax("");
    setSkillsKeywords("");
    setScoreFilter("all");
    setScoutOnly(false);
    setPage(1);
    updateUrl({ page: 1, title: "", location: "", companyId: "", employmentType: "", seniority: "", workMode: "", timezone: "", salaryMin: "", salaryMax: "", skillsKeywords: "", scoreFilter: "all", scoutOnly: false });
  }

  async function toggleSave(offerId: string, current: "applied" | "saved" | undefined) {
    if (current === "applied") return;
    if (current === "saved" && !confirm("Retirer cette offre des enregistrements ?")) return;
    setSavingOfferId(offerId);
    try {
      if (current === "saved") {
        const res = await fetch(`/api/candidates/job-offers/${offerId}/apply`, { method: "DELETE" });
        if (res.ok) {
          setMyApplicationByOfferId((prev) => {
            const next = { ...prev };
            delete next[offerId];
            return next;
          });
          toast.success("Offre retirée des enregistrements");
        } else toast.error("Une erreur s'est produite. Réessayez.");
      } else {
        const res = await fetch(`/api/candidates/job-offers/${offerId}/apply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save",
            referralCode: searchParams.get("ref") ?? undefined,
          }),
        });
        if (res.ok) {
          setMyApplicationByOfferId((prev) => ({ ...prev, [offerId]: "saved" }));
          toast.success("Offre enregistrée");
        } else toast.error("Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setSavingOfferId(null);
    }
  }

  const resultsPanelRef = useRef<HTMLDivElement>(null);

  const handleWheelForward = useCallback((e: React.WheelEvent) => {
    const el = resultsPanelRef.current;
    if (!el || el.contains(e.target as Node)) return;
    const { scrollHeight, clientHeight, scrollTop } = el;
    if (scrollHeight <= clientHeight) return;
    const atTop = scrollTop <= 0;
    const atBottom = scrollTop + clientHeight >= scrollHeight;
    if ((e.deltaY > 0 && atBottom) || (e.deltaY < 0 && atTop)) return;
    el.scrollTop += e.deltaY;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  return (
    <div className={`jobs-browse-w flex min-h-0 flex-col ${className}`}>
      <a
        href="#jobs-results"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller à la liste des offres
      </a>
      {/* Top bar: IA search (primary) + Filtres + count — reduces visual competition */}
      <div className="mb-4 flex shrink-0 flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <form onSubmit={runAISearch} className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--accent-teal)]" />
              <input
                type="text"
                placeholder="Décrivez le poste en quelques mots…"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-2 pl-10 pr-3 text-sm placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Recherche par IA"
              />
            </div>
            <Tooltip content="Lancer la recherche : l'IA trouve les offres qui correspondent à votre description." side="bottom">
            <Button
              type="submit"
              size="sm"
              disabled={!aiQuery.trim() || aiSearchLoading}
              aria-busy={aiSearchLoading}
              className="h-11 shrink-0 gap-1.5 rounded-xl bg-[var(--accent-teal)] px-5 text-white hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--accent-teal)] focus-visible:ring-offset-2"
            >
              {aiSearchLoading ? (
                <>
                  <Spinner size="sm" className="text-white" />
                  Recherche…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Rechercher
                </>
              )}
            </Button>
            </Tooltip>
          </form>
          <div className="flex items-center gap-3 border-t border-[var(--border)] pt-3 sm:border-t-0 sm:pt-0">
            <Tooltip content="Ouvrir ou fermer les filtres avancés (lieu, entreprise, type de contrat, salaire…)" side="bottom">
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
            </Tooltip>
            {total > 0 && (
              <p className="text-sm text-[var(--muted-foreground)]">
                <strong className="font-semibold text-[var(--foreground)]">{total}</strong> offre{total !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[var(--muted-foreground)]">Rapide :</span>
          <button
            type="button"
            onClick={() => {
              setWorkMode(workMode === "remote" ? "" : "remote");
              setPage(1);
              setFiltersPanelOpen(true);
              updateUrl({ page: 1, workMode: workMode === "remote" ? "" : "remote" });
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
              workMode === "remote"
                ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            }`}
            aria-pressed={workMode === "remote"}
            aria-label={workMode === "remote" ? "Retirer le filtre télétravail uniquement" : "Afficher uniquement les offres en télétravail"}
          >
            <Globe className="h-3.5 w-3.5" />
            Télétravail uniquement
          </button>
          <button
            type="button"
            onClick={() => {
              const tz = userTimezone || getDefaultTimezone();
              const nextTz = timezone === tz ? "" : tz;
              setTimezone(nextTz);
              setPage(1);
              setFiltersPanelOpen(true);
              updateUrl({ page: 1, timezone: nextTz });
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
              timezone
                ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            }`}
            aria-pressed={!!timezone}
            aria-label={timezone ? "Retirer le filtre fuseau horaire" : "Offres compatibles avec mon fuseau"}
            title={timezone ? "Retirer le filtre fuseau" : `Afficher les offres compatibles avec ${TIMEZONE_OPTIONS.find((o) => o.value === (userTimezone || getDefaultTimezone()))?.label ?? "mon fuseau"}`}
          >
            <Clock className="h-3.5 w-3.5" />
            {timezone ? (TIMEZONE_OPTIONS.find((o) => o.value === timezone)?.label ?? "Fuseau") : "Mon fuseau"}
          </button>
          <span className="text-xs text-[var(--muted-foreground)]">Raccourcis :</span>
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
          <span className="text-xs text-[var(--muted-foreground)]">Suggestions :</span>
          {["CDI à Paris", "Télétravail", "Débutant", "Marketing", "Développeur"].map((suggestion) => (
            <Tooltip key={suggestion} content="Cliquez pour ajouter à la recherche" side="bottom">
            <button
              type="button"
              onClick={() => setAiQuery((q) => (q ? `${q} ${suggestion}` : suggestion))}
              className="rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:border-[var(--accent-teal)] hover:bg-[var(--accent-teal-bg)]/50 hover:text-[var(--accent-teal)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-teal)]/30 focus-visible:ring-offset-2"
            >
              {suggestion}
            </button>
            </Tooltip>
          ))}
          <Link href="/aide/recherche-ia" className="ml-1 text-xs text-[var(--primary)] hover:underline">
            Comment ça marche ?
          </Link>
        </div>
      </div>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 gap-6 lg:gap-y-8 lg:grid-cols-[minmax(0,300px)_1fr] ${!filtersPanelOpen ? "lg:gap-x-0 lg:!grid-cols-[0fr_1fr]" : "lg:gap-x-8"}`}
        onWheel={handleWheelForward}
      >
        {/* Left: filters — collapsible on desktop */}
        <aside
          className={`dashboard-left-column scroll-panel flex shrink-0 flex-col transition-[width,opacity] duration-200 lg:overflow-hidden ${
            filtersPanelOpen ? "w-full max-w-[300px] opacity-100" : "lg:w-0 lg:max-w-0 lg:opacity-0 lg:pointer-events-none"
          }`}
        >
          {/* Stats compact */}
          {stats && (
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2 text-sm">
              <span className="font-medium text-[var(--foreground)]">
                <span className="text-[var(--primary)]">{stats.offersCount}</span> offres actives
              </span>
              <span className="text-[var(--muted-foreground)]">·</span>
              <span className="font-medium text-[var(--foreground)]">
                <span className="text-[var(--primary)]">{stats.candidatesCount}</span> candidats
              </span>
            </div>
          )}
          {/* Filtres form only — no IA card here */}
          <Card className="overflow-hidden rounded-xl border-[var(--border)] shadow-[var(--shadow-sm)]">
            <CardContent className="p-4">
              <form onSubmit={onSearch} className="space-y-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[var(--foreground)]">Filtres avancés</h2>
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="h-9 gap-1.5 rounded-lg text-xs font-medium">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Réinitialiser
                  </Button>
                </div>
                {/* Score IA (candidate only) */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">Score de match IA</p>
                  <div className="flex flex-wrap gap-2">
                    {(["90", "75", "50", "all"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => { setScoreFilter(v); setPage(1); updateUrl({ page: 1, scoreFilter: v }); }}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          scoreFilter === v
                            ? "border-[var(--primary)] bg-[var(--secondary)] text-[var(--primary)]"
                            : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                        }`}
                      >
                        {v === "all" ? "Tous" : `${v}%+`}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Offres Scout */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="candidate-filter-scout"
                    checked={scoutOnly}
                    onChange={(e) => setScoutOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--input)] text-[var(--primary)] focus:ring-[var(--primary)]"
                  />
                  <label htmlFor="candidate-filter-scout" className="text-sm font-medium text-[var(--foreground)] cursor-pointer">
                    Offres Scout uniquement
                  </label>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] -mt-1">
                  Offres repérées par notre équipe (profil particulièrement recherché).
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Titre du poste</label>
                    <Input
                      placeholder="Ex. Développeur Full Stack"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="h-9 rounded-xl border-[var(--input)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Lieu</label>
                    <div className="relative" ref={locationComboRef}>
                      <Input
                        placeholder="Ex. Paris, Lyon, remote"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        onFocus={() => setLocationOpen(true)}
                        className="h-9 rounded-xl pr-8 border-[var(--input)]"
                        aria-autocomplete="list"
                        aria-expanded={locationOpen}
                        aria-controls="location-listbox"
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
                          id="location-listbox"
                          role="listbox"
                          className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg"
                        >
                          <li role="option" aria-selected={!location}>
                            <button
                              type="button"
                              className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                              onClick={() => {
                                setLocation("");
                                setLocationOpen(false);
                              }}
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
                                  onClick={() => {
                                    setLocation(opt.location);
                                    setLocationOpen(false);
                                  }}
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
                  </div>
                  <div className="relative" ref={companyComboRef}>
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Entreprise</label>
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder={selectedCompany ? undefined : "Rechercher par entreprise…"}
                        value={companyOpen ? companySearch : (selectedCompany ? `${selectedCompany.companyName}${selectedCompany.industry ? ` · ${selectedCompany.industry}` : ""}` : "")}
                        onChange={(e) => {
                          setCompanySearch(e.target.value);
                          setCompanyOpen(true);
                        }}
                        onFocus={() => setCompanyOpen(true)}
                        className="h-9 rounded-xl pr-8 border-[var(--input)]"
                      />
                      <button
                        type="button"
                        onClick={() => setCompanyOpen((o) => !o)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        aria-expanded={companyOpen}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>
                    {companyOpen && (
                      <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg">
                        {companySearchLoading ? (
                          <li className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-[var(--muted-foreground)]">
                            <Spinner size="sm" />
                            Chargement…
                          </li>
                        ) : (
                          <>
                            <li>
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                                onClick={() => {
                                  setCompanyId("");
                                  setSelectedCompany(null);
                                  setCompanySearch("");
                                  setCompanyOpen(false);
                                }}
                              >
                                <span className="font-medium">Toutes les entreprises</span>
                              </button>
                            </li>
                            {filteredCompanies.map((c) => (
                              <li key={c.id}>
                                <button
                                  type="button"
                                  className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                                  onClick={() => {
                                    setCompanyId(c.id);
                                    setSelectedCompany(c);
                                    setCompanySearch("");
                                    setCompanyOpen(false);
                                  }}
                                >
                                  <span className="font-medium">{c.companyName}</span>
                                  {c.publishedOffersCount != null && c.publishedOffersCount >= 3 && (
                                    <span className="ml-1 rounded-full bg-[var(--primary)]/15 px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]">Active</span>
                                  )}
                                  {c.industry && <span className="text-[var(--muted-foreground)]"> · {c.industry}</span>}
                                  {c.publishedOffersCount != null && c.publishedOffersCount > 0 && (
                                    <span className="text-[var(--muted-foreground)]"> · {c.publishedOffersCount} offre{c.publishedOffersCount > 1 ? "s" : ""}</span>
                                  )}
                                </button>
                              </li>
                            ))}
                            {filteredCompanies.length === 0 && (
                              <li className="px-3 py-2 text-sm text-[var(--muted-foreground)]">Aucune entreprise trouvée</li>
                            )}
                          </>
                        )}
                      </ul>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Type de contrat</label>
                    <select
                      value={employmentType}
                      onChange={(e) => setEmploymentType(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1"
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
                      className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1"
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
                      className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1"
                    >
                      <option value="">Tous</option>
                      {Object.entries(WORK_MODE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Fuseau horaire</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1"
                    >
                      <option value="">Tous</option>
                      {TIMEZONE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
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
                    <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Compétences</label>
                    <Input
                      placeholder="Ex. React, TypeScript"
                      value={skillsKeywords}
                      onChange={(e) => setSkillsKeywords(e.target.value)}
                      className="h-9 rounded-xl border-[var(--input)]"
                    />
                  </div>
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
        </aside>

        {/* Results list — full width of second column; detail opens in drawer */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Filtres actifs: removable chips only (toggle + count are in top bar) */}
          <div className="mb-3 flex shrink-0 flex-col gap-2">
            {companyId && (
              <p className="text-sm text-[var(--muted-foreground)]">
                <Link
                  href={`/dashboard/companies/${encodeURIComponent(companyId)}`}
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden />
                  Voir la fiche entreprise
                </Link>
              </p>
            )}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {title.trim() && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    Titre: {title.slice(0, 20)}{title.length > 20 ? "…" : ""}
                    <button type="button" onClick={() => removeFilter("title")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre titre">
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
                {companyId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    {selectedCompany?.companyName ?? (offers[0]?.company?.companyName ?? "Entreprise")}
                    <button type="button" onClick={() => removeFilter("companyId")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre entreprise">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {employmentType && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    {EMPLOYMENT_LABELS[employmentType] ?? employmentType}
                    <button type="button" onClick={() => removeFilter("employmentType")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre type">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {seniority && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    {SENIORITY_LABELS[seniority] ?? seniority}
                    <button type="button" onClick={() => removeFilter("seniority")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre séniorité">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {workMode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    {WORK_MODE_LABELS[workMode] ?? workMode}
                    <button type="button" onClick={() => removeFilter("workMode")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre mode">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {timezone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    {TIMEZONE_OPTIONS.find((o) => o.value === timezone)?.label ?? timezone}
                    <button type="button" onClick={() => removeFilter("timezone")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre fuseau">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {(salaryMin.trim() || salaryMax.trim()) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    Salaire
                    <button
                      type="button"
                      onClick={() => { setSalaryMin(""); setSalaryMax(""); setPage(1); updateUrl({ page: 1, salaryMin: "", salaryMax: "" }); }}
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
                    <button type="button" onClick={() => removeFilter("skillsKeywords")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre compétences">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
                {scoreFilter !== "all" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] py-1 pl-2.5 pr-1 text-sm font-medium text-[var(--primary)]">
                    Score {scoreFilter}%+
                    <button type="button" onClick={() => removeFilter("scoreFilter")} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer filtre score">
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
          <div
            id="jobs-results"
            ref={resultsPanelRef}
            className="scroll-panel scroll-panel-results relative flex-1 min-h-0 overflow-y-auto flex flex-col"
          >
            <BackToTop scrollRef={resultsPanelRef} />
            <div className="flex-1 min-h-0 pb-24">
            {loading && offers.length > 0 && (
              <div className="sticky top-0 z-10 flex items-center justify-center gap-2 rounded-b-lg border-b border-[var(--border)] bg-[var(--background)]/95 py-3 text-sm text-[var(--muted-foreground)] backdrop-blur-sm">
                <Spinner size="sm" />
                <span>Mise à jour des résultats…</span>
              </div>
            )}
          {(loading || aiSearchLoading) && offers.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <OfferCardSkeleton key={i} />
              ))}
            </div>
          ) : offers.length > 0 ? (
            <>
              {!selectedOfferId && (
                <p className="mb-3 rounded-lg bg-[var(--muted)]/50 px-4 py-2.5 text-center text-sm text-[var(--muted-foreground)]">
                  Cliquez sur une offre pour afficher le détail
                </p>
              )}
              <ul className="space-y-3">
                {offers.map((offer) => {
                  const status = myApplicationByOfferId[offer.id];
                  return (
                  <li key={offer.id}>
                    <Card
                      role="button"
                      tabIndex={0}
                      className={`relative overflow-hidden rounded-xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-all duration-200 lg:cursor-pointer ${
                        selectedOfferId === offer.id
                          ? "border-gray-300 bg-gray-100 ring-2 ring-gray-300 ring-offset-2 shadow-[var(--shadow)] dark:border-gray-600 dark:bg-gray-800"
                          : "hover:bg-gray-50 hover:shadow-[var(--shadow)] focus-within:ring-2 focus-within:ring-gray-300 focus-within:ring-offset-2 dark:hover:bg-gray-800/50 dark:focus-within:ring-gray-600"
                      }`}
                      onClick={() => { setSelectedOfferId(offer.id); updateUrlOfferId(offer.id); }}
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
                        {/* Match score top-right — color-coded, with tooltip */}
                        {offer.matchScore != null && (
                          <Tooltip
                            content={
                              <span>
                                Score de correspondance avec votre profil (compétences, expérience, localisation). Vert = bon match, orange = moyen, rouge = à améliorer.
                              </span>
                            }
                            side="left"
                          >
                          <div
                            className={`absolute right-4 top-4 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${matchScoreColor(offer.matchScore)}`}
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            {offer.matchScore}%
                          </div>
                          </Tooltip>
                        )}
                        <div className="flex items-start gap-4">
                          {offer.company && (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                              {offer.company.logoUrl ? (
                                offer.company.logoUrl.startsWith("/") ? (
                                  <Image src={offer.company.logoUrl} alt="" width={56} height={56} className="h-full w-full object-contain" />
                                ) : (
                                  // eslint-disable-next-line @next/next/no-img-element -- external logo URL
                                  <img src={offer.company.logoUrl} alt="" className="h-full w-full object-contain" width={56} height={56} />
                                )
                              ) : (
                                <Building2 className="h-7 w-7 text-[var(--muted-foreground)]" />
                              )}
                            </div>
                          )}
                          <div className="min-w-0 flex-1 pr-20">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-[var(--primary)]">{offer.title}</h3>
                              {offer.scout && (
                                <Tooltip content="Offre repérée par notre équipe — profil particulièrement recherché." side="top">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-bg)] px-2 py-0.5 text-xs font-medium text-[var(--accent-teal)]">
                                    <Binoculars className="h-3 w-3" />
                                    Scout
                                  </span>
                                </Tooltip>
                              )}
                              {status === "applied" && (
                                <span className="rounded-full bg-[var(--status-success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-success)]">
                                  Postulé
                                </span>
                              )}
                            </div>
                            {offer.company && (
                              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                                {offer.company.id ? (
                                  <Link
                                    href={`/dashboard/companies/${offer.company.id}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-medium text-[var(--primary)] hover:underline"
                                  >
                                    {offer.company.companyName}
                                  </Link>
                                ) : (
                                  offer.company.companyName
                                )}
                              </p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted-foreground)]">
                              {(offer.city || offer.location) && (
                                <span className="flex items-center gap-0.5">
                                  <MapPin className="h-3 shrink-0" />
                                  {offer.city ?? offer.location}
                                </span>
                              )}
                              {offer.employmentType && (
                                <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[var(--secondary-foreground)]">
                                  {EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType}
                                </span>
                              )}
                              {offer.seniority && <span>{SENIORITY_LABELS[offer.seniority] ?? offer.seniority}</span>}
                              {offer.workMode && <span>{WORK_MODE_LABELS[offer.workMode] ?? offer.workMode}</span>}
                            </div>
                            {(offer.salaryMin != null || offer.salaryMax != null) && (
                              <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                {offer.salaryMin != null && offer.salaryMax != null
                                  ? `${offer.salaryMin}–${offer.salaryMax} K€ brut/an`
                                  : offer.salaryMin != null
                                    ? `À partir de ${offer.salaryMin} K€`
                                    : `Jusqu'à ${offer.salaryMax} K€`}
                              </p>
                            )}
                            {offer.salaryMin == null && offer.salaryMax == null && (
                              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                                <span aria-hidden>💰</span> Salaire non communiqué
                              </p>
                            )}
                            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatRelativeDate(offer.publishedAt)}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Tooltip
                              content={status === "saved" ? "Retirer des enregistrements" : status === "applied" ? "Déjà postulé" : "Enregistrer l'offre pour la retrouver plus tard"}
                              side="left"
                            >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSave(offer.id, status);
                              }}
                              disabled={savingOfferId === offer.id || status === "applied"}
                              className="min-h-[44px] min-w-[44px] rounded-full p-2 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--accent-amber)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 disabled:opacity-50"
                              aria-label={status === "saved" ? "Retirer des enregistrements" : "Enregistrer l'offre"}
                            >
                              {status === "applied" ? (
                                <BookmarkCheck className="h-5 w-5 text-[var(--status-success)]" />
                              ) : status === "saved" ? (
                                <BookmarkCheck className="h-5 w-5 text-[var(--accent-amber)]" />
                              ) : (
                                <Bookmark className="h-5 w-5" />
                              )}
                            </button>
                            </Tooltip>
                            <Tooltip content="Ouvrir la page complète de l'offre (description, équipe, candidature)" side="left">
                            <Button variant="outline" size="sm" asChild className="min-h-[44px] rounded-xl gap-1.5">
                              <Link href={`/dashboard/jobs/${offer.id}`} onClick={(e) => e.stopPropagation()}>
                                Voir l&apos;offre →
                              </Link>
                            </Button>
                            </Tooltip>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
        </>
          ) : !loading && !aiSearchLoading && offers.length === 0 ? (
            <Card className="overflow-hidden rounded-xl border-[var(--border)]">
              <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]/60">
                  <Building2 className="h-8 w-8 text-[var(--muted-foreground)]" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                  {companyId ? "Aucune offre ouverte pour cette entreprise" : "Aucune offre trouvée"}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted-foreground)]">
                  {companyId
                    ? "Cette entreprise n'a pas d'offre publiée pour le moment. Consultez sa fiche ou élargissez la recherche."
                    : lastExtractedFilters
                      ? "Élargissez vos critères ou réinitialisez les filtres pour découvrir plus d'offres."
                      : "Ajustez les filtres ou utilisez la recherche par IA pour trouver des offres correspondant à votre profil."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {companyId && (
                    <>
                      <Button variant="default" size="sm" className="rounded-xl gap-1.5" asChild>
                        <Link href={`/dashboard/companies/${encodeURIComponent(companyId)}`}>
                          <Building2 className="h-4 w-4" aria-hidden />
                          Voir la fiche entreprise
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-xl"
                        onClick={() => removeFilter("companyId")}
                      >
                        Voir toutes les offres
                      </Button>
                    </>
                  )}
                  {!companyId && lastExtractedFilters && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => {
                        setLastExtractedFilters(null);
                        setAiQuery("");
                      }}
                    >
                      Nouvelle recherche IA
                    </Button>
                  )}
                  {!companyId && (
                    <Button variant="default" size="sm" className="rounded-xl" onClick={resetFilters}>
                      Réinitialiser les filtres
                    </Button>
                  )}
                  <Button variant="link" size="sm" className="rounded-xl" asChild>
                    <Link href="/aide/recherche-ia">Conseils recherche IA</Link>
                  </Button>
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
                onPageChange={(p) => { setPage(p); updateUrl({ page: p }); }}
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
          </div>
        )}
        </div>
      </div>

        {/* Detail drawer — slides in from right when an offer is selected */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {selectedOfferId && detailData?.offer
            ? `Détail de l'offre ${detailData.offer.title} affiché.`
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
          title={detailData?.offer ? (detailData.offer.title as string) : "Détail de l'offre"}
          side="right"
          className="w-full max-w-[min(100vw,768px)] lg:max-w-[min(90vw,960px)]"
        >
          {detailLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 p-8">
              <Spinner size="lg" />
              <p className="text-sm text-[var(--muted-foreground)]">Chargement…</p>
            </div>
          ) : detailData?.offer ? (
            <div className="p-4 pb-10">
              <JobOfferDetail
                offer={detailData.offer as Parameters<typeof JobOfferDetail>[0]["offer"]}
                matchScore={detailData.matchScore}
                matchReel={detailData.matchReel}
                similarOffers={detailData.similarOffers}
                salaryBenchmark={detailData.salaryBenchmark}
              />
            </div>
          ) : null}
        </Drawer>
      </div>
    </div>
  );
}
