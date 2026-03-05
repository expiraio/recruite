"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Plus, Calendar, Search, ChevronLeft, ChevronRight, Receipt, LayoutGrid, List, X, Building2, FileText, Settings } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDevisCurrency, DEVIS_STATUS_LABELS, DEVIS_STATUS_STYLE, getValidUntilLabel, isExpiringSoon } from "@/lib/devis-utils";
import { BackLink } from "@/components/dashboard/BackLink";

type Devis = {
  id: string;
  reference: string;
  clientName: string;
  clientCompany: string | null;
  subject: string | null;
  status: string;
  totalCents: number;
  currency: string;
  validUntil: string | null;
  createdAt: string;
  invoice?: { id: string; number: string } | null;
};

const FILTERS = ["all", "draft", "sent", "seen", "accepted", "rejected", "expired", "revised", "cancelled"] as const;

type SortKey = "dateDesc" | "dateAsc" | "amountDesc" | "amountAsc" | "reference" | "client";
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "dateDesc", label: "Plus récents" },
  { value: "dateAsc", label: "Plus anciens" },
  { value: "amountDesc", label: "Montant (décroissant)" },
  { value: "amountAsc", label: "Montant (croissant)" },
  { value: "reference", label: "Référence" },
  { value: "client", label: "Client" },
];

function DevisCardSkeleton() {
  return (
    <Card className="h-full overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="h-4 w-24 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-5 w-36 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-4 max-w-[200px] rounded bg-[var(--muted)]/70 animate-pulse" />
          </div>
          <div className="h-7 w-16 rounded-full bg-[var(--muted)] animate-pulse shrink-0" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border)] pt-4">
          <div className="h-5 w-20 rounded bg-[var(--muted)] animate-pulse" />
          <div className="h-4 w-24 rounded bg-[var(--muted)]/70 animate-pulse" />
          <div className="h-3 w-28 rounded bg-[var(--muted)]/50 animate-pulse" />
        </div>
      </CardContent>
    </Card>
  );
}

const PAGE_SIZE = 20;
const SORT_TO_API: Record<SortKey, string> = {
  dateDesc: "createdAtDesc",
  dateAsc: "createdAtAsc",
  amountDesc: "totalCentsDesc",
  amountAsc: "totalCentsAsc",
  reference: "reference",
  client: "client",
};

export default function DevisListPage() {
  const [devis, setDevis] = useState<Devis[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<{
    byStatus?: Record<string, number>;
    total?: number;
    acceptedCount: number;
    totalAcceptedCents: number;
    acceptanceRate: number;
    expiringSoonCount: number;
    averageResponseDays?: number | null;
    byMonth?: { month: string; count: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("dateDesc");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [listError, setListError] = useState<string | null>(null);

  const loadList = useCallback(() => {
    setLoading(true);
    setListError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    params.set("sort", SORT_TO_API[sort]);
    fetch(`/api/recruiters/devis?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error("Non autorisé");
        return res.json();
      })
      .then((data: { items?: Devis[]; total?: number } | Devis[]) => {
        if (Array.isArray(data)) {
          setDevis(data);
          setTotalItems(data.length);
        } else {
          setDevis(data.items ?? []);
          setTotalItems(data.total ?? 0);
        }
      })
      .catch((err) => {
        setDevis([]);
        setTotalItems(0);
        setListError(err?.message === "Non autorisé" ? "Vous n'êtes pas autorisé à accéder aux devis." : "Impossible de charger la liste des devis.");
      })
      .finally(() => setLoading(false));
  }, [page, statusFilter, search, sort]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    fetch("/api/recruiters/devis/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  const filtered = devis;
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: stats?.total ?? totalItems };
    FILTERS.forEach((s) => {
      if (s === "all") return;
      c[s] = stats?.byStatus?.[s] ?? 0;
    });
    return c;
  }, [stats, totalItems]);

  const chartData = useMemo(() => {
    if (!stats?.byStatus) return [];
    return FILTERS.filter((s) => s !== "all").map((s) => ({
      name: DEVIS_STATUS_LABELS[s] ?? s,
      count: stats.byStatus![s] ?? 0,
      status: s,
    })).filter((d) => d.count > 0);
  }, [stats]);

  const hasActiveFilters = statusFilter !== "all" || search.trim() !== "";
  const clearFilters = () => {
    setStatusFilter("all");
    setSearch("");
    setPage(1);
  };

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, sort]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />

      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">Devis</h1>
          <p className="mt-1 text-[var(--gray-600)]">
            Créez et gérez vos devis pour vos clients.
          </p>
          {totalItems > 0 && (
            <p className="mt-2 text-sm text-[var(--gray-500)]">
              {totalItems} devis
              {counts.draft > 0 && (
                <> · {counts.draft} brouillon{counts.draft !== 1 ? "s" : ""}</>
              )}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <nav className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1 shadow-sm" aria-label="Devis - sections">
            <Link
              href="/dashboard/devis/clients"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--gray-600)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:text-[var(--gray-400)] dark:hover:bg-[var(--gray-800)]"
            >
              <Building2 className="h-4 w-4 shrink-0" aria-hidden />
              Clients
            </Link>
            <Link
              href="/dashboard/devis/invoices"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--gray-600)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:text-[var(--gray-400)] dark:hover:bg-[var(--gray-800)]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden />
              Factures
            </Link>
            <Link
              href="/dashboard/devis/settings"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--gray-600)] transition-colors hover:bg-[var(--gray-100)] hover:text-[var(--foreground)] dark:text-[var(--gray-400)] dark:hover:bg-[var(--gray-800)]"
            >
              <Settings className="h-4 w-4 shrink-0" aria-hidden />
              Paramètres
            </Link>
          </nav>
          <Link href="/dashboard/devis/new" className="shrink-0 self-start sm:self-center">
            <Button className="w-full gap-2 sm:w-auto" size="lg">
              <Plus className="h-4 w-4 shrink-0" />
              Créer un devis
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats KPI cards + Charts in 2 columns */}
      {listError && (
        <Card className="overflow-hidden rounded-xl border-red-200 bg-red-50/80 dark:border-red-800 dark:bg-red-950/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400" aria-hidden>
              <Receipt className="h-7 w-7" strokeWidth={1.5} />
            </div>
            <p className="font-medium text-[var(--foreground)]">{listError}</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Vérifiez votre connexion et réessayez.</p>
            <Button variant="outline" size="sm" className="mt-4 gap-2 rounded-full" onClick={() => loadList()} aria-label="Réessayer de charger la liste">
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}
      {stats != null && !listError && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Acceptés</p>
                <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{stats.acceptedCount}</p>
              </CardContent>
            </Card>
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Chiffre d&apos;affaires</p>
                <p className="mt-1 text-2xl font-bold text-[var(--primary)]">{formatDevisCurrency(stats.totalAcceptedCents)}</p>
              </CardContent>
            </Card>
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Taux d&apos;acceptation</p>
                <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{stats.acceptanceRate} %</p>
              </CardContent>
            </Card>
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Expirent bientôt</p>
                <p className={`mt-1 text-2xl font-bold ${stats.expiringSoonCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-[var(--foreground)]"}`}>
                  {stats.expiringSoonCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold text-[var(--gray-700)] dark:text-[var(--gray-300)]">Répartition par statut</h3>
                {chartData.length > 0 ? (
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} tickFormatter={(v) => (v.length > 10 ? v.slice(0, 8) + "…" : v)} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={24} />
                        <Tooltip formatter={(value: number | undefined) => [value ?? 0, "Devis"]} labelFormatter={(label) => label} />
                        <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Devis" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-[var(--gray-500)]">Aucun devis pour le moment.</p>
                )}
              </CardContent>
            </Card>
            <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold text-[var(--gray-700)] dark:text-[var(--gray-300)]">Évolution (12 derniers mois)</h3>
                {(stats.byMonth?.length ?? 0) > 0 ? (
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.byMonth ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={24} />
                        <Tooltip formatter={(value: number | undefined) => [value ?? 0, "Devis créés"]} />
                        <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Devis créés" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-[var(--gray-500)]">Aucune donnée sur la période.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Filtres – statut + recherche */}
      {!loading && !listError && (totalItems > 0 || stats != null) && (
        <>
          <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
                <div className="flex min-h-10 flex-wrap items-center gap-2 overflow-x-auto pb-1 lg:min-h-0 lg:overflow-visible">
                  <span className="mr-1 hidden text-xs font-medium uppercase tracking-wider text-[var(--gray-500)] sm:inline-block">Statut</span>
                  {FILTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatusFilter(s)}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                        statusFilter === s
                          ? "bg-[var(--primary)] text-white shadow-sm"
                          : "bg-[var(--gray-100)] text-[var(--gray-600)] hover:bg-[var(--gray-200)] dark:bg-[var(--gray-800)] dark:text-[var(--gray-300)] dark:hover:bg-[var(--gray-700)]"
                      }`}
                    >
                      {s === "all" ? "Tous" : DEVIS_STATUS_LABELS[s] ?? s}
                      {counts[s] !== undefined && counts[s] > 0 && (
                        <span className="ml-1.5 opacity-90">({counts[s]})</span>
                      )}
                    </button>
                  ))}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="ml-1 flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--gray-200)] px-3 py-2 text-sm font-medium text-[var(--gray-600)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 hover:bg-[var(--gray-100)] dark:border-[var(--gray-700)] dark:text-[var(--gray-400)] dark:hover:bg-[var(--gray-800)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Réinitialiser
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative w-full lg:w-56">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gray-400)]" />
                    <Input
                      type="search"
                      placeholder="Rechercher (réf., client…)"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--gray-200)] bg-[var(--background)] pl-9 dark:border-[var(--gray-700)]"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tri et affichage – hors du bloc filtres */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 items-center gap-2">
              <span className="text-sm text-[var(--gray-500)]">Vue</span>
              <div className="flex h-9 items-center rounded-lg border border-[var(--gray-200)] bg-[var(--background)] p-0.5 dark:border-[var(--gray-700)]">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${viewMode === "cards" ? "bg-[var(--primary)] text-white" : "text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}
                  title="Vue cartes"
                  aria-label="Vue cartes"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${viewMode === "table" ? "bg-[var(--primary)] text-white" : "text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--gray-800)]"}`}
                  title="Vue liste"
                  aria-label="Vue liste"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="devis-sort" className="shrink-0 text-sm text-[var(--gray-500)]">
                Trier
              </label>
              <select
                id="devis-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-10 min-w-[140px] rounded-lg border border-[var(--gray-200)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] dark:border-[var(--gray-700)]"
                aria-label="Trier par"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}

      {!listError && (loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Chargement des devis">
          {Array.from({ length: 6 }, (_, i) => (
            <DevisCardSkeleton key={i} />
          ))}
        </div>
      ) : totalItems === 0 ? (
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm transition-shadow">
          <CardContent className="flex flex-col items-center justify-center px-6 py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)]" aria-hidden>
              <Receipt className="h-10 w-10" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">
              {search.trim() || statusFilter !== "all" ? "Aucun résultat" : "Aucun devis pour le moment"}
            </h2>
            <p className="mt-2 max-w-md text-center text-sm text-[var(--muted-foreground)]">
              {search.trim() || statusFilter !== "all"
                ? "Modifiez la recherche ou les filtres, ou réinitialisez pour tout afficher."
                : "Créez votre premier devis en un clic pour l’envoyer à un client."}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {(search.trim() || statusFilter !== "all") ? (
                <Button onClick={clearFilters} variant="outline" size="lg" className="gap-2 rounded-xl">
                  <X className="h-4 w-4" />
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Link href="/dashboard/devis/new">
                  <Button size="lg" className="gap-2 rounded-xl">
                    <Plus className="h-4 w-4" />
                    Créer un devis
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ) : viewMode === "table" ? (
        <>
          {hasActiveFilters && (
            <p className="mb-2 text-sm text-[var(--gray-500)]" aria-live="polite" aria-atomic="true">
              {totalItems} résultat{totalItems !== 1 ? "s" : ""}
            </p>
          )}
        <Card className="overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--gray-200)] bg-[var(--gray-50)]/80 text-left text-[var(--gray-600)] dark:border-[var(--gray-700)] dark:bg-[var(--gray-800)]/50 dark:text-[var(--gray-400)]">
                  <th className="px-4 py-3 font-medium">Référence</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Objet</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Facture</th>
                  <th className="px-4 py-3 font-medium">Validité</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--gray-100)] transition-colors hover:bg-[var(--gray-50)]/50">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/devis/${d.id}`} className="font-mono text-xs font-medium text-[var(--primary)] hover:underline">
                        {d.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/devis/${d.id}`} className="font-medium text-[var(--foreground)] hover:underline">
                        {d.clientName}
                      </Link>
                      {d.clientCompany && (
                        <span className="block text-xs text-[var(--gray-500)]">{d.clientCompany}</span>
                      )}
                    </td>
                    <td className="hidden max-w-[200px] truncate px-4 py-3 text-[var(--gray-600)] sm:table-cell">
                      {d.subject || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--primary)]">
                      {formatDevisCurrency(d.totalCents, d.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${DEVIS_STATUS_STYLE[d.status] ?? "bg-[var(--gray-100)] text-[var(--gray-600)]"}`}>
                        {DEVIS_STATUS_LABELS[d.status] ?? d.status}
                        {d.validUntil && (d.status === "draft" || d.status === "sent") && isExpiringSoon(d.validUntil) && (
                          <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">Bientôt</span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {d.invoice?.id ? (
                        <Link href={`/dashboard/devis/invoices/${d.invoice.id}`} className="text-sm font-medium text-[var(--primary)] hover:underline">
                          {d.invoice.number}
                        </Link>
                      ) : (
                        <span className="text-[var(--gray-400)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">
                      {d.validUntil ? getValidUntilLabel(d.validUntil) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        {totalItems > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gray-100)] pt-4">
            <p className="text-sm text-[var(--gray-500)]">
              {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalItems)} sur {totalItems}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="gap-1 rounded-lg"
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page * PAGE_SIZE >= totalItems}
                className="gap-1 rounded-lg"
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        </>
      ) : (
        <>
          {hasActiveFilters && (
            <p className="mb-2 text-sm text-[var(--gray-500)]" aria-live="polite" aria-atomic="true">
              {totalItems} résultat{totalItems !== 1 ? "s" : ""}
            </p>
          )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => (
            <Card key={d.id} className="h-full overflow-hidden rounded-xl border-[var(--border)] bg-[var(--card)] shadow-sm transition-all duration-200 hover:border-[var(--primary)]/30 hover:shadow-md">
              <CardContent className="p-5">
                <Link
                  href={`/dashboard/devis/${d.id}`}
                  className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-lg -m-1 p-1 transition-colors hover:bg-[var(--gray-50)]/50 dark:hover:bg-[var(--gray-800)]/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--gray-500)]">
                        {d.reference}
                      </p>
                      <h3 className="mt-1 truncate text-base font-semibold text-[var(--foreground)]">
                        {d.clientName}
                      </h3>
                      {d.clientCompany && (
                        <p className="mt-0.5 truncate text-sm text-[var(--gray-500)]">
                          {d.clientCompany}
                        </p>
                      )}
                      {d.subject && (
                        <p className="mt-1 line-clamp-2 text-sm text-[var(--gray-600)]">
                          {d.subject}
                        </p>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${DEVIS_STATUS_STYLE[d.status] ?? "bg-[var(--gray-100)] text-[var(--gray-600)]"}`}>
                      {DEVIS_STATUS_LABELS[d.status] ?? d.status}
                      {d.validUntil && (d.status === "draft" || d.status === "sent") && isExpiringSoon(d.validUntil) && (
                        <span className="ml-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">Bientôt</span>
                      )}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--gray-100)] pt-4">
                    <span className="font-semibold text-[var(--primary)]">
                      {formatDevisCurrency(d.totalCents, d.currency)}
                    </span>
                    {d.validUntil ? (
                      <span className={`flex items-center gap-1 text-xs ${isExpiringSoon(d.validUntil) && (d.status === "draft" || d.status === "sent") ? "text-amber-600 font-medium" : "text-[var(--gray-500)]"}`}>
                        <Calendar className="h-3.5 w-3.5" />
                        {getValidUntilLabel(d.validUntil)}
                      </span>
                    ) : null}
                    <span className="text-xs text-[var(--gray-400)]">
                      Créé le {new Date(d.createdAt).toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                </Link>
                {d.invoice?.id && (
                  <div className="mt-3 border-t border-[var(--gray-100)] pt-3">
                    <Link
                      href={`/dashboard/devis/invoices/${d.invoice.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Facture {d.invoice.number}
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        {totalItems > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gray-100)] pt-4">
            <p className="text-sm text-[var(--gray-500)]">
              {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalItems)} sur {totalItems}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="gap-1 rounded-lg"
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page * PAGE_SIZE >= totalItems}
                className="gap-1 rounded-lg"
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        </>
      ) )}
    </div>
  );
}
