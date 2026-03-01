"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Building2,
  Search,
  FileText,
  Send,
  Archive,
  Copy,
  ChevronRight,
  Users,
  Calendar,
  MapPin,
  Download,
  Trash2,
  Eye,
  ExternalLink,
  Briefcase,
  Banknote,
  X,
  RefreshCw,
  Link2,
  CheckSquare,
  Square,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";

type JobOfferItem = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  city: string | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  company: { companyName: string; logoUrl?: string | null } | null;
  _count: { applications: number };
  employmentType?: string | null;
  seniority?: string | null;
  workMode?: string | null;
  skillsKeywords?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  benefits?: string | null;
};

const WORK_MODE_LABELS: Record<string, string> = {
  remote: "Télétravail",
  hybrid: "Hybride",
  onsite: "Sur site",
  flexible: "Flexible",
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

const STATUS_TABS = [
  { value: "all", label: "Toutes" },
  { value: "draft", label: "Brouillons" },
  { value: "published", label: "Publiées" },
  { value: "closed", label: "Fermées" },
] as const;

const SORT_OPTIONS = [
  { value: "recent", label: "Plus récentes" },
  { value: "oldest", label: "Plus anciennes" },
  { value: "applications", label: "Plus de candidatures" },
  { value: "title", label: "Titre A-Z" },
] as const;

const QUICK_FILTERS = [
  { value: "none", label: "Toutes" },
  { value: "no_applications", label: "Sans candidature" },
  { value: "with_applications", label: "Avec candidatures" },
  { value: "created_this_month", label: "Créées ce mois" },
] as const;

const NEW_OFFER_DAYS = 7;

const OFFERS_PAGE_SIZE = 12;

type ApplicationStats = {
  total: number;
  applied: number;
  saved: number;
  revealedCount: number;
  byStage: Record<string, number>;
};

const PIPELINE_STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionnés",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauchés",
  rejected: "Refusés",
};

function formatDate(s: string | null): string {
  if (!s) return "—";
  const d = new Date(s);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function isNewOffer(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();
  return (Date.now() - created) < NEW_OFFER_DAYS * 24 * 60 * 60 * 1000;
}

function isCreatedThisMonth(createdAt: string): boolean {
  const d = new Date(createdAt);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export function JobOffersList({ className = "" }: { className?: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [list, setList] = useState<JobOfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const statusFilter = (searchParams.get("status") as "all" | "draft" | "published" | "closed") || "all";
  const sortBy = (searchParams.get("sort") as "recent" | "oldest" | "applications" | "title") || "recent";
  const [searchQuery, setSearchQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<"none" | "no_applications" | "with_applications" | "created_this_month">("none");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewOffer, setPreviewOffer] = useState<JobOfferItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(OFFERS_PAGE_SIZE);
  const [appStats, setAppStats] = useState<ApplicationStats | null>(null);
  const [appStatsLoading, setAppStatsLoading] = useState(false);

  useEffect(() => {
    if (!previewOffer?.id || previewOffer._count.applications === 0) {
      setAppStats(null);
      return;
    }
    setAppStatsLoading(true);
    setAppStats(null);
    fetch(`/api/recruiters/job-offers/${previewOffer.id}/application-stats`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setAppStats(data))
      .catch(() => setAppStats(null))
      .finally(() => setAppStatsLoading(false));
  }, [previewOffer?.id, previewOffer?._count?.applications]);

  const setStatusFilter = useCallback(
    (value: "all" | "draft" | "published" | "closed") => {
      const p = new URLSearchParams(searchParams.toString());
      p.set("status", value);
      router.push(`${pathname}?${p.toString()}`);
    },
    [pathname, router, searchParams]
  );

  const setSortBy = useCallback(
    (value: "recent" | "oldest" | "applications" | "title") => {
      const p = new URLSearchParams(searchParams.toString());
      p.set("sort", value);
      router.push(`${pathname}?${p.toString()}`);
    },
    [pathname, router, searchParams]
  );

  const fetchList = useCallback(() => {
    setLoading(true);
    fetch("/api/recruiters/job-offers")
      .then((r) => (r.ok ? r.json() : []))
      .then(setList)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    const q = searchParams.get("q");
    setSearchQuery(q ?? "");
  }, [searchParams]);

  const updateSearchUrl = useCallback(
    (q: string) => {
      const p = new URLSearchParams(searchParams.toString());
      if (q.trim()) p.set("q", q.trim()); else p.delete("q");
      router.push(`${pathname}?${p.toString()}`);
    },
    [pathname, router, searchParams]
  );

  const filteredAndSorted = useMemo(() => {
    let filtered = list;
    if (statusFilter !== "all") {
      filtered = filtered.filter((o) => o.status === statusFilter);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          (o.company?.companyName?.toLowerCase().includes(q) ?? false) ||
          (o.location?.toLowerCase().includes(q) ?? false)
      );
    }
    if (quickFilter === "no_applications") {
      filtered = filtered.filter((o) => (o._count?.applications ?? 0) === 0);
    } else if (quickFilter === "with_applications") {
      filtered = filtered.filter((o) => (o._count?.applications ?? 0) > 0);
    } else if (quickFilter === "created_this_month") {
      filtered = filtered.filter((o) => isCreatedThisMonth(o.createdAt));
    }
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "applications":
          return (b._count?.applications ?? 0) - (a._count?.applications ?? 0);
        case "title":
          return (a.title ?? "").localeCompare(b.title ?? "");
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return sorted;
  }, [list, statusFilter, searchQuery, sortBy, quickFilter]);

  useEffect(() => {
    setVisibleCount(OFFERS_PAGE_SIZE);
  }, [statusFilter, searchQuery, sortBy, quickFilter]);

  const visibleList = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount]
  );

  const hasMore = visibleCount < filteredAndSorted.length;

  const stats = useMemo(() => {
    const published = list.filter((o) => o.status === "published").length;
    const draft = list.filter((o) => o.status === "draft").length;
    const closed = list.filter((o) => o.status === "closed").length;
    const totalApplications = list.reduce((acc, o) => acc + (o._count?.applications ?? 0), 0);
    return { total: list.length, published, draft, closed, totalApplications };
  }, [list]);

  async function updateStatus(id: string, status: "draft" | "published" | "closed") {
    try {
      const res = await fetch(`/api/recruiters/job-offers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated = await res.json();
        setList((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: updated.status, publishedAt: updated.publishedAt } : o))
        );
        toast.success(
          status === "published" ? "Offre publiée" : status === "closed" ? "Offre fermée" : "Offre en brouillon"
        );
      } else {
        toast.error("Erreur");
      }
    } catch {
      toast.error("Erreur");
    }
  }

  async function duplicateOffer(offer: JobOfferItem) {
    setDuplicatingId(offer.id);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}`);
      if (!res.ok) throw new Error("Fetch failed");
      const full = await res.json();
      const createRes = await fetch("/api/recruiters/job-offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: (full.title ?? offer.title) + " (copie)",
          description: full.description ?? "",
          city: full.city ?? undefined,
          location: full.location ?? undefined,
          employmentType: full.employmentType ?? undefined,
          seniority: full.seniority ?? undefined,
          workMode: full.workMode ?? undefined,
          skillsKeywords: full.skillsKeywords ?? undefined,
          salaryMin: full.salaryMin ?? undefined,
          salaryMax: full.salaryMax ?? undefined,
          benefits: full.benefits ?? undefined,
          workStyle: full.workStyle ?? undefined,
          workEnvironment: full.workEnvironment ?? undefined,
          autonomyNeed: full.autonomyNeed ?? undefined,
          workPace: full.workPace ?? undefined,
          scout: full.scout ?? false,
        }),
      });
      if (createRes.ok) {
        const created = await createRes.json();
        setList((prev) => [
          {
            ...created,
            company: offer.company,
            _count: { applications: 0 },
          } as JobOfferItem,
          ...prev,
        ]);
        toast.success("Offre dupliquée en brouillon");
      } else {
        toast.error("Erreur lors de la duplication");
      }
    } catch {
      toast.error("Erreur lors de la duplication");
    } finally {
      setDuplicatingId(null);
    }
  }

  function escapeCsv(s: string | number | null | undefined): string {
    if (s == null) return "";
    const t = String(s);
    if (/[",\n\r]/.test(t)) return `"${t.replace(/"/g, '""')}"`;
    return t;
  }

  function exportToCsv() {
    const headers = ["Titre", "Entreprise", "Lieu", "Statut", "Candidatures", "Publiée le", "Créée le"];
    const rows = filteredAndSorted.map((o) => [
      o.title,
      o.company?.companyName ?? "",
      o.location ?? "",
      o.status === "draft" ? "Brouillon" : o.status === "published" ? "Publiée" : "Fermée",
      String(o._count?.applications ?? 0),
      formatDate(o.publishedAt),
      formatDate(o.createdAt),
    ]);
    const csv = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mes-offres-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé");
  }

  async function deleteOffer(offer: JobOfferItem) {
    if (!confirm(`Supprimer l'offre « ${offer.title} » ? Cette action est irréversible.`)) return;
    setDeletingId(offer.id);
    try {
      const res = await fetch(`/api/recruiters/job-offers/${offer.id}`, { method: "DELETE" });
      if (res.ok) {
        setList((prev) => prev.filter((o) => o.id !== offer.id));
        setSelectedIds((prev) => { const next = new Set(prev); next.delete(offer.id); return next; });
        toast.success("Offre supprimée");
      } else {
        toast.error("Erreur lors de la suppression");
      }
    } catch {
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeletingId(null);
    }
  }

  function copyOfferLink(offer: JobOfferItem) {
    if (offer.status !== "published") return;
    const url = `${typeof window !== "undefined" ? window.location.origin : ""}/offres/${offer.id}`;
    navigator.clipboard.writeText(url).then(
      () => toast.success("Lien copié dans le presse-papier"),
      () => toast.error("Copie impossible")
    );
  }

  const selectedOffers = useMemo(
    () => filteredAndSorted.filter((o) => selectedIds.has(o.id)),
    [filteredAndSorted, selectedIds]
  );

  const selectAllVisible = useCallback(() => {
    const allFilteredIds = new Set(filteredAndSorted.map((o) => o.id));
    setSelectedIds((prev) => (prev.size === allFilteredIds.size && allFilteredIds.size > 0 ? new Set() : allFilteredIds));
  }, [filteredAndSorted]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function bulkExport() {
    const toExport = selectedOffers.length ? selectedOffers : filteredAndSorted;
    const headers = ["Titre", "Entreprise", "Lieu", "Statut", "Candidatures", "Publiée le", "Créée le"];
    const rows = toExport.map((o) => [
      o.title,
      o.company?.companyName ?? "",
      o.location ?? "",
      o.status === "draft" ? "Brouillon" : o.status === "published" ? "Publiée" : "Fermée",
      String(o._count?.applications ?? 0),
      formatDate(o.publishedAt),
      formatDate(o.createdAt),
    ]);
    const csv = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mes-offres-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(selectedOffers.length ? "Export des offres sélectionnées téléchargé" : "Export CSV téléchargé");
    if (selectedOffers.length) setSelectedIds(new Set());
  }

  async function bulkUpdateStatus(status: "published" | "closed") {
    const toUpdate = selectedOffers.filter((o) =>
      status === "published" ? o.status === "draft" : o.status === "published"
    );
    if (toUpdate.length === 0) {
      toast.error(status === "published" ? "Aucun brouillon sélectionné" : "Aucune offre publiée sélectionnée");
      return;
    }
    for (const o of toUpdate) {
      await updateStatus(o.id, status);
    }
    setSelectedIds(new Set());
    toast.success(toUpdate.length > 1 ? `${toUpdate.length} offres mises à jour` : "Offre mise à jour");
  }

  async function bulkDelete() {
    if (selectedOffers.length === 0) return;
    if (!confirm(`Supprimer ${selectedOffers.length} offre(s) ? Cette action est irréversible.`)) return;
    for (const o of selectedOffers) {
      await fetch(`/api/recruiters/job-offers/${o.id}`, { method: "DELETE" });
      setList((prev) => prev.filter((item) => item.id !== o.id));
    }
    setSelectedIds(new Set());
    toast.success("Offres supprimées");
  }

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`} aria-busy="true" aria-live="polite">
        <p className="sr-only">Chargement des offres…</p>
        <div className="h-16 animate-pulse rounded-xl bg-[var(--muted)]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden rounded-2xl border-[var(--card-border)] animate-pulse">
              <CardContent className="p-4">
                <div className="flex gap-3">
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-[var(--muted)]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-5 w-3/4 rounded bg-[var(--muted)]" />
                    <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
                    <div className="h-4 w-1/3 rounded bg-[var(--muted)]" />
                    <div className="flex gap-2 pt-1">
                      <div className="h-5 w-16 rounded-full bg-[var(--muted)]" />
                      <div className="h-5 w-14 rounded-full bg-[var(--muted)]" />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
                  <div className="h-8 w-20 rounded-full bg-[var(--muted)]" />
                  <div className="h-8 w-24 rounded-full bg-[var(--muted)]" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <a
        href="#offres-liste"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-[var(--primary-foreground)] focus:outline-none focus:ring-2 focus:ring-offset-2"
      >
        Aller à la liste des offres
      </a>
      {list.length > 0 && (
        <>
          {/* Stats */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[var(--shadow-sm)]">
            <span className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4 text-[var(--muted-foreground)]" />
              <strong className="text-[var(--foreground)]">{stats.total}</strong>
              <span className="text-[var(--muted-foreground)]">offre{stats.total !== 1 ? "s" : ""}</span>
            </span>
            <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-success)]" aria-hidden />
              {stats.published} publiée{stats.published !== 1 ? "s" : ""}
            </span>
            <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-amber)]" aria-hidden />
              {stats.draft} brouillon{stats.draft !== 1 ? "s" : ""}
            </span>
            {stats.closed > 0 && (
              <span className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted-foreground)]" aria-hidden />
                {stats.closed} fermée{stats.closed !== 1 ? "s" : ""}
              </span>
            )}
            <span className="ml-auto flex items-center gap-2 text-sm font-medium text-[var(--primary)]">
              <Users className="h-4 w-4" />
              {stats.totalApplications} candidature{stats.totalApplications !== 1 ? "s" : ""} au total
            </span>
          </div>

          {/* Tabs + Search + Sort */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {STATUS_TABS.map((tab) => {
                const count = tab.value === "all" ? list.length : list.filter((o) => o.status === tab.value).length;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatusFilter(tab.value)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      statusFilter === tab.value
                        ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {tab.label}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${statusFilter === tab.value ? "bg-white/20" : "bg-[var(--muted)]"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  type="text"
                  placeholder="Rechercher par titre, entreprise, lieu…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onBlur={() => updateSearchUrl(searchQuery)}
                  onKeyDown={(e) => { if (e.key === "Enter") updateSearchUrl(searchQuery); }}
                  className="w-64 rounded-xl border-[var(--input)] bg-[var(--background)] pl-9 pr-9 text-sm"
                  aria-label="Rechercher dans les offres"
                />
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    aria-label="Effacer la recherche"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Trier les offres"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Tooltip content="Actualiser la liste">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full gap-1.5"
                  onClick={() => { fetchList(); toast.success("Liste actualisée"); }}
                  aria-label="Actualiser la liste"
                >
                  <RefreshCw className="h-4 w-4" />
                  Actualiser
                </Button>
              </Tooltip>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={exportToCsv}
                disabled={filteredAndSorted.length === 0}
              >
                <Download className="h-4 w-4" />
                Exporter CSV
              </Button>
            </div>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]" role="status" aria-live="polite">
            {hasMore
              ? `${visibleList.length} sur ${filteredAndSorted.length} offre${filteredAndSorted.length !== 1 ? "s" : ""} affichée${filteredAndSorted.length !== 1 ? "s" : ""}`
              : `${filteredAndSorted.length} offre${filteredAndSorted.length !== 1 ? "s" : ""} affichée${filteredAndSorted.length !== 1 ? "s" : ""}`}
            {searchQuery.trim() && " pour cette recherche"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--muted-foreground)]">Filtres rapides :</span>
            {QUICK_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setQuickFilter(f.value)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  quickFilter === f.value
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]/80 hover:text-[var(--foreground)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--primary)] bg-[var(--primary)]/10 px-4 py-3">
              <span className="text-sm font-medium text-[var(--foreground)]">
                {selectedIds.size} offre{selectedIds.size !== 1 ? "s" : ""} sélectionnée{selectedIds.size !== 1 ? "s" : ""}
              </span>
              <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={selectAllVisible}>
                {selectedIds.size === filteredAndSorted.length ? "Tout désélectionner" : "Tout sélectionner"}
              </Button>
              <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={bulkExport}>
                <Download className="h-3.5 w-3.5" />
                Exporter
              </Button>
              <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => bulkUpdateStatus("published")}>
                <Send className="h-3.5 w-3.5" />
                Publier
              </Button>
              <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => bulkUpdateStatus("closed")}>
                <Archive className="h-3.5 w-3.5" />
                Fermer
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full gap-1 text-[var(--destructive)] hover:bg-[var(--destructive)]/10 hover:text-[var(--destructive)]"
                onClick={bulkDelete}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </Button>
              <Button variant="ghost" size="sm" className="rounded-full ml-auto" onClick={() => setSelectedIds(new Set())}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}

      {list.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)]">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]">
              <Building2 className="h-8 w-8 text-[var(--muted-foreground)]" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[var(--foreground)]">Aucune offre pour le moment</h2>
            <p className="mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              Créez et publiez une offre pour attirer des candidats. Vous pourrez la mettre en brouillon ou la publier tout de suite.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild className="rounded-full" size="sm">
                <Link href="/dashboard/offers/new">Créer une offre</Link>
              </Button>
              <Button variant="outline" asChild className="rounded-full" size="sm">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredAndSorted.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] animate-fade-in">
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-[var(--muted-foreground)]" />
            <p className="mt-3 font-medium text-[var(--foreground)]">Aucune offre ne correspond aux filtres</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Essayez un autre onglet, une autre recherche ou les filtres rapides.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 rounded-full"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
                setQuickFilter("none");
                router.push(pathname);
              }}
            >
              Réinitialiser les filtres
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
        <ul id="offres-liste" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 animate-fade-in" role="list">
          {visibleList.map((offer) => (
            <li key={offer.id}>
              <Card className="card-linkedin card-lift h-full overflow-hidden rounded-2xl border-[var(--card-border)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="flex h-full flex-col p-4">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleSelect(offer.id); }}
                      className="shrink-0 self-start rounded border border-[var(--border)] p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                      aria-label={selectedIds.has(offer.id) ? "Désélectionner" : "Sélectionner"}
                    >
                      {selectedIds.has(offer.id) ? <CheckSquare className="h-4 w-4 text-[var(--primary)]" /> : <Square className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewOffer(offer)}
                      className="flex min-w-0 flex-1 cursor-pointer gap-3 text-left outline-none transition-colors hover:bg-[var(--muted)]/30 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-xl -m-1 p-1"
                      aria-label={`Aperçu de l'offre ${offer.title}`}
                    >
                      {offer.company && (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                          {offer.company.logoUrl ? (
                            <Image
                              src={offer.company.logoUrl}
                              alt=""
                              width={48}
                              height={48}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <Building2 className="h-6 w-6 text-[var(--muted-foreground)]" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[var(--foreground)]">{offer.title}</h3>
                          {isNewOffer(offer.createdAt) && (
                            <span className="rounded-full bg-[var(--primary)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                              Nouvelle
                            </span>
                          )}
                        </div>
                        {offer.company && (
                          <p className="text-sm text-[var(--muted-foreground)]">{offer.company.companyName}</p>
                        )}
                        {offer.location && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            {offer.location}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted-foreground)]">
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {offer._count.applications} candidature{offer._count.applications !== 1 ? "s" : ""}
                          </span>
                          {offer.status === "published" && offer.publishedAt && (
                            <span className="flex items-center gap-1" title="Publiée le">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDate(offer.publishedAt)}
                            </span>
                          )}
                          <span className="flex items-center gap-1" title="Créée le">
                            {formatDate(offer.createdAt)}
                          </span>
                          <span
                            className={
                              offer.status === "published"
                                ? "font-medium text-[var(--status-success)]"
                                : offer.status === "closed"
                                  ? "text-[var(--muted-foreground)]"
                                  : "text-[var(--accent-amber)]"
                            }
                          >
                            {offer.status === "draft"
                              ? "Brouillon"
                              : offer.status === "published"
                                ? "Publiée"
                                : "Fermée"}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                    <Tooltip content="Aperçu rapide">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full gap-1"
                        onClick={() => setPreviewOffer(offer)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Aperçu
                      </Button>
                    </Tooltip>
                    <Button variant="outline" size="sm" className="rounded-full gap-1" asChild>
                      <Link href={`/dashboard/offers/${offer.id}`}>
                        Modifier
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {offer._count.applications > 0 && (
                      <Button variant="default" size="sm" className="rounded-full gap-1" asChild>
                        <Link href={`/dashboard/offers/${offer.id}#candidatures`}>
                          <Users className="h-3.5 w-3.5" />
                          Voir les candidatures ({offer._count.applications})
                        </Link>
                      </Button>
                    )}
                    {offer.status === "published" && (
                      <Tooltip content="Copier le lien public">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full gap-1 text-[var(--muted-foreground)]"
                          onClick={() => copyOfferLink(offer)}
                          aria-label="Copier le lien de l'offre"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Lien
                        </Button>
                      </Tooltip>
                    )}
                    {offer.status === "draft" && (
                      <Button size="sm" className="rounded-full gap-1" onClick={() => updateStatus(offer.id, "published")}>
                        <Send className="h-3.5 w-3.5" />
                        Publier
                      </Button>
                    )}
                    {offer.status === "published" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full gap-1"
                        onClick={() => updateStatus(offer.id, "closed")}
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Fermer
                      </Button>
                    )}
                    <Tooltip content="Dupliquer en brouillon">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full gap-1 text-[var(--muted-foreground)]"
                        onClick={() => duplicateOffer(offer)}
                        disabled={duplicatingId === offer.id}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {duplicatingId === offer.id ? "…" : "Dupliquer"}
                      </Button>
                    </Tooltip>
                    <Tooltip content="Supprimer l'offre">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full gap-1 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                        onClick={() => deleteOffer(offer)}
                        disabled={deletingId === offer.id}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === offer.id ? "…" : "Supprimer"}
                      </Button>
                    </Tooltip>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
        {hasMore && (
          <div className="flex justify-center pt-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => setVisibleCount((c) => c + OFFERS_PAGE_SIZE)}
              >
                Charger plus ({filteredAndSorted.length - visibleCount} restante{filteredAndSorted.length - visibleCount !== 1 ? "s" : ""})
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full text-[var(--muted-foreground)]"
                onClick={() => setVisibleCount(filteredAndSorted.length)}
              >
                Afficher tout ({filteredAndSorted.length})
              </Button>
            </div>
          </div>
        )}
        </>
      )}

      <Drawer
        open={previewOffer != null}
        onOpenChange={(open) => { if (!open) setPreviewOffer(null); }}
        title={previewOffer ? previewOffer.title : undefined}
        side="right"
        className="max-w-[min(100vw,520px)]"
      >
        {previewOffer && (
          <div className="flex flex-col gap-6 p-4">
            <div className="flex items-start gap-3">
              {previewOffer.company && (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--muted)]/50">
                  {previewOffer.company.logoUrl ? (
                    <Image src={previewOffer.company.logoUrl} alt="" width={56} height={56} className="h-full w-full object-contain" />
                  ) : (
                    <Building2 className="h-7 w-7 text-[var(--muted-foreground)]" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--muted-foreground)]">{previewOffer.company?.companyName}</p>
                {previewOffer.location && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {previewOffer.location}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      previewOffer.status === "published"
                        ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        : previewOffer.status === "closed"
                          ? "bg-[var(--muted)] text-[var(--muted-foreground)]"
                          : "bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]"
                    }`}
                  >
                    {previewOffer.status === "draft" ? "Brouillon" : previewOffer.status === "published" ? "Publiée" : "Fermée"}
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-[var(--muted)] px-2.5 py-0.5 text-xs text-[var(--muted-foreground)]">
                    <Users className="h-3.5 w-3.5" />
                    {previewOffer._count.applications} candidature{previewOffer._count.applications !== 1 ? "s" : ""}
                  </span>
                  {previewOffer.publishedAt && (
                    <span className="text-xs text-[var(--muted-foreground)]">
                      Publiée le {formatDate(previewOffer.publishedAt)}
                    </span>
                  )}
                  <span className="text-xs text-[var(--muted-foreground)]">
                    Créée le {formatDate(previewOffer.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-2 text-sm">
              {previewOffer.employmentType && (
                <p className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-[var(--muted-foreground)]" />
                  {EMPLOYMENT_LABELS[previewOffer.employmentType] ?? previewOffer.employmentType}
                </p>
              )}
              {previewOffer.workMode && (
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--muted-foreground)]" />
                  {WORK_MODE_LABELS[previewOffer.workMode] ?? previewOffer.workMode}
                </p>
              )}
              {(previewOffer.salaryMin != null || previewOffer.salaryMax != null) && (
                <p className="flex items-center gap-2">
                  <Banknote className="h-4 w-4 text-[var(--muted-foreground)]" />
                  {[previewOffer.salaryMin, previewOffer.salaryMax].filter((v) => v != null).join(" - ")} k€ brut/an
                </p>
              )}
            </div>

            {previewOffer.skillsKeywords?.trim() && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Compétences</h4>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {previewOffer.skillsKeywords.split(/[,;]/).map((s, i) => (
                    <span key={i} className="rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]">
                      {s.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {previewOffer.benefits?.trim() && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Avantages</h4>
                <p className="mt-1.5 text-sm text-[var(--foreground)]">{previewOffer.benefits}</p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Description</h4>
              <div className="mt-1.5 min-h-[6rem] max-h-48 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-sm text-[var(--foreground)] whitespace-pre-wrap">
                {previewOffer.description || "Aucune description."}
              </div>
            </div>

            {previewOffer._count.applications > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-3">Candidatures</h4>
                {appStatsLoading ? (
                  <p className="text-sm text-[var(--muted-foreground)]">Chargement des indicateurs…</p>
                ) : appStats ? (
                  <>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-semibold text-[var(--foreground)]">{appStats.total} candidature{appStats.total !== 1 ? "s" : ""}</span>
                      {appStats.applied > 0 && (
                        <span className="text-[var(--muted-foreground)]">{appStats.applied} postulée{appStats.applied !== 1 ? "s" : ""}</span>
                      )}
                      {appStats.saved > 0 && (
                        <span className="text-[var(--muted-foreground)]">{appStats.saved} enregistrée{appStats.saved !== 1 ? "s" : ""}</span>
                      )}
                      {appStats.revealedCount > 0 && (
                        <span className="text-[var(--primary)] font-medium">{appStats.revealedCount} contactée{appStats.revealedCount !== 1 ? "s" : ""}</span>
                      )}
                    </div>
                    {(appStats.byStage.shortlisted > 0 || appStats.byStage.interview > 0 || appStats.byStage.offer > 0 || appStats.byStage.hired > 0 || appStats.byStage.rejected > 0) && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(["shortlisted", "interview", "offer", "hired", "rejected"] as const).map((stage) => {
                          const n = appStats.byStage[stage] ?? 0;
                          if (n === 0) return null;
                          return (
                            <span
                              key={stage}
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                stage === "hired"
                                  ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                                  : stage === "rejected"
                                    ? "bg-[var(--muted)] text-[var(--muted-foreground)]"
                                    : "bg-[var(--primary)]/15 text-[var(--primary)]"
                              }`}
                            >
                              {PIPELINE_STAGE_LABELS[stage]}: {n}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <Button variant="default" size="sm" className="mt-3 w-full rounded-full gap-2" asChild>
                      <Link href={`/dashboard/offers/${previewOffer.id}#candidatures`} onClick={() => setPreviewOffer(null)}>
                        <Users className="h-4 w-4" />
                        Voir les candidatures et gérer le pipeline
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </>
                ) : (
                  <Button variant="default" size="sm" className="rounded-full gap-2" asChild>
                    <Link href={`/dashboard/offers/${previewOffer.id}#candidatures`} onClick={() => setPreviewOffer(null)}>
                      <Users className="h-4 w-4" />
                      Voir les candidatures ({previewOffer._count.applications})
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
              <Button variant="default" size="sm" className="rounded-full gap-1.5" asChild>
                <Link href={`/dashboard/offers/${previewOffer.id}`} onClick={() => setPreviewOffer(null)}>
                  <ExternalLink className="h-4 w-4" />
                  Modifier l&apos;offre
                </Link>
              </Button>
              {previewOffer._count.applications > 0 && !appStats && !appStatsLoading && (
                <Button variant="secondary" size="sm" className="rounded-full gap-1.5" asChild>
                  <Link href={`/dashboard/offers/${previewOffer.id}#candidatures`} onClick={() => setPreviewOffer(null)}>
                    <Users className="h-4 w-4" />
                    Voir les candidatures ({previewOffer._count.applications})
                  </Link>
                </Button>
              )}
              {previewOffer.status === "draft" && (
                <Button size="sm" className="rounded-full gap-1" onClick={() => { updateStatus(previewOffer.id, "published"); setPreviewOffer((prev) => prev ? { ...prev, status: "published", publishedAt: new Date().toISOString() } : null); }}>
                  <Send className="h-3.5 w-3.5" />
                  Publier
                </Button>
              )}
              {previewOffer.status === "published" && (
                <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={() => { updateStatus(previewOffer.id, "closed"); setPreviewOffer((prev) => prev ? { ...prev, status: "closed" } : null); }}>
                  <Archive className="h-3.5 w-3.5" />
                  Fermer
                </Button>
              )}
              <Button variant="ghost" size="sm" className="rounded-full gap-1 text-[var(--muted-foreground)]" onClick={() => { duplicateOffer(previewOffer); setPreviewOffer(null); }} disabled={duplicatingId === previewOffer.id}>
                <Copy className="h-3.5 w-3.5" />
                Dupliquer
              </Button>
              {previewOffer.status === "published" && (
                <Button variant="ghost" size="sm" className="rounded-full gap-1 text-[var(--muted-foreground)]" onClick={() => copyOfferLink(previewOffer)}>
                  <Link2 className="h-3.5 w-3.5" />
                  Copier le lien
                </Button>
              )}
              <p className="w-full text-[11px] text-[var(--muted-foreground)]">Échap pour fermer</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
