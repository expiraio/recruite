"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Euro, RotateCcw, User, Briefcase, LogIn } from "lucide-react";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { Spinner } from "@/components/ui/spinner";
import { WORK_MODE_LABELS } from "@/lib/offer-labels";

type FreelancerItem = {
  id: string;
  currentTitle: string | null;
  location: string | null;
  dailyRateMin: number | null;
  dailyRateMax: number | null;
  workMode: string | null;
  preferredCurrency: string | null;
  openToMissionsNote: string | null;
  yearsOfExperience: number | null;
  profilePhotoUrl: string | null;
  skills: string[];
};

function buildParams(
  page: number,
  pageSize: number,
  filters: { keywords: string; location: string; workMode: string; dailyRateMin: string; dailyRateMax: string; skills: string }
): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (filters.keywords.trim()) params.set("keywords", filters.keywords.trim());
  if (filters.location.trim()) params.set("location", filters.location.trim());
  if (filters.workMode) params.set("workMode", filters.workMode);
  if (filters.dailyRateMin.trim()) params.set("dailyRateMin", filters.dailyRateMin.trim());
  if (filters.dailyRateMax.trim()) params.set("dailyRateMax", filters.dailyRateMax.trim());
  if (filters.skills.trim()) params.set("skills", filters.skills.trim());
  return params;
}

function FreelancerCardSkeleton() {
  return (
    <Card className="card-exsit overflow-hidden animate-pulse">
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 shrink-0 rounded-full bg-[var(--muted)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-5 w-2/3 rounded bg-[var(--muted)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
            <div className="h-4 w-1/3 rounded bg-[var(--muted)]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PublicFreelancersList() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [freelancers, setFreelancers] = useState<FreelancerItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1));
  const [loading, setLoading] = useState(true);
  const [keywords, setKeywords] = useState(() => searchParams.get("keywords") ?? "");
  const [location, setLocation] = useState(() => searchParams.get("location") ?? "");
  const [workMode, setWorkMode] = useState(() => searchParams.get("workMode") ?? "");
  const [dailyRateMin, setDailyRateMin] = useState(() => searchParams.get("dailyRateMin") ?? "");
  const [dailyRateMax, setDailyRateMax] = useState(() => searchParams.get("dailyRateMax") ?? "");
  const [skills, setSkills] = useState(() => searchParams.get("skills") ?? "");
  const [pageSize] = useState(() => Math.min(24, Math.max(6, parseInt(searchParams.get("limit") ?? "12", 10) || 12)));
  const totalPages = Math.ceil(total / pageSize) || 1;

  const filterState = useMemo(
    () => ({ keywords, location, workMode, dailyRateMin, dailyRateMax, skills }),
    [keywords, location, workMode, dailyRateMin, dailyRateMax, skills]
  );

  function loadFreelancers(override?: { page?: number }) {
    const p = override?.page ?? page;
    const params = buildParams(p, pageSize, filterState);
    setLoading(true);
    fetch(`/api/freelancers?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setFreelancers(data.freelancers ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? p);
      })
      .catch(() => {
        setFreelancers([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }

  function updateUrl(override?: { page?: number }) {
    const p = override?.page ?? page;
    const params = buildParams(p, pageSize, filterState);
    const q = params.toString();
    router.replace(q ? `/freelances?${q}` : "/freelances", { scroll: false });
  }

  useEffect(() => {
    const p = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const kw = searchParams.get("keywords") ?? "";
    const loc = searchParams.get("location") ?? "";
    const wm = searchParams.get("workMode") ?? "";
    const dMin = searchParams.get("dailyRateMin") ?? "";
    const dMax = searchParams.get("dailyRateMax") ?? "";
    const sk = searchParams.get("skills") ?? "";
    setPage(p);
    setKeywords(kw);
    setLocation(loc);
    setWorkMode(wm);
    setDailyRateMin(dMin);
    setDailyRateMax(dMax);
    setSkills(sk);
    const params = buildParams(p, pageSize, { keywords: kw, location: loc, workMode: wm, dailyRateMin: dMin, dailyRateMax: dMax, skills: sk });
    setLoading(true);
    fetch(`/api/freelancers?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setFreelancers(data.freelancers ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? p);
      })
      .catch(() => {
        setFreelancers([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- searchParams source of truth
  }, [searchParams]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    updateUrl({ page: 1 });
  }

  function resetFilters() {
    setKeywords("");
    setLocation("");
    setWorkMode("");
    setDailyRateMin("");
    setDailyRateMax("");
    setSkills("");
    setPage(1);
    updateUrl({ page: 1 });
  }

  const hasActiveFilters = !!(
    keywords.trim() ||
    location.trim() ||
    workMode ||
    dailyRateMin.trim() ||
    dailyRateMax.trim() ||
    skills.trim()
  );

  const tjmLabel = (f: FreelancerItem) => {
    if (f.dailyRateMin != null && f.dailyRateMax != null) return `${f.dailyRateMin} – ${f.dailyRateMax} €/j`;
    if (f.dailyRateMin != null) return `≥ ${f.dailyRateMin} €/j`;
    if (f.dailyRateMax != null) return `≤ ${f.dailyRateMax} €/j`;
    return null;
  };

  return (
    <div className="space-y-6">
      <Card className="card-exsit overflow-hidden">
        <CardContent className="p-4">
          <form onSubmit={handleSearch} className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="min-w-0 flex-1 sm:min-w-[200px]">
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Mots-clés / Compétences</label>
              <Input
                type="text"
                placeholder="Ex. React, Product Manager"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="h-10 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="min-w-0 flex-1 sm:min-w-[160px]">
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Lieu</label>
              <Input
                type="text"
                placeholder="Ex. Paris, remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-10 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="min-w-0 flex-1 sm:min-w-[140px]">
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">TJM min (€/j)</label>
              <Input
                type="number"
                min={0}
                placeholder="Ex. 400"
                value={dailyRateMin}
                onChange={(e) => setDailyRateMin(e.target.value)}
                className="h-10 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="min-w-0 flex-1 sm:min-w-[140px]">
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">TJM max (€/j)</label>
              <Input
                type="number"
                min={0}
                placeholder="Ex. 800"
                value={dailyRateMax}
                onChange={(e) => setDailyRateMax(e.target.value)}
                className="h-10 rounded-xl border-[var(--input)]"
              />
            </div>
            <div className="min-w-0 flex-1 sm:min-w-[140px]">
              <label className="mb-1 block text-sm font-medium text-[var(--muted-foreground)]">Mode de travail</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                <option value="">Tous</option>
                {Object.entries(WORK_MODE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" className="h-10 gap-1.5 rounded-xl" disabled={loading} aria-busy={loading}>
                {loading ? <Spinner size="sm" /> : <Search className="h-4 w-4" />}
                Rechercher
              </Button>
              {hasActiveFilters && (
                <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5 rounded-xl" onClick={resetFilters}>
                  <RotateCcw className="h-4 w-4" />
                  Réinitialiser
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {total > 0 && (
        <p className="text-sm text-[var(--muted-foreground)]">
          <strong className="font-semibold text-[var(--foreground)]">{total}</strong> freelance{total !== 1 ? "s" : ""} ouvert{total !== 1 ? "s" : ""} aux missions
        </p>
      )}

      {loading && freelancers.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <FreelancerCardSkeleton key={i} />
          ))}
        </div>
      ) : freelancers.length > 0 ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {freelancers.map((f) => (
              <li key={f.id}>
                <Link
                  href={`/p/${f.id}`}
                  className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded-2xl transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <Card className="card-exsit h-full overflow-hidden transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)]">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="flex h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--muted)]">
                          {f.profilePhotoUrl ? (
                            f.profilePhotoUrl.startsWith("/") ? (
                              <Image src={f.profilePhotoUrl} alt="" width={56} height={56} className="h-full w-full object-cover" />
                            ) : (
                              <Image src={f.profilePhotoUrl} alt="" width={56} height={56} className="h-full w-full object-cover" unoptimized />
                            )
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-xl font-semibold text-[var(--muted-foreground)]">
                              <User className="h-7 w-7" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-semibold text-[var(--foreground)]">{f.currentTitle || "Profil freelance"}</h2>
                          {f.location && (
                            <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {f.location}
                            </p>
                          )}
                          {f.yearsOfExperience != null && (
                            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                              {f.yearsOfExperience} an{f.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
                            </p>
                          )}
                          {tjmLabel(f) && (
                            <p className="mt-1 flex items-center gap-1 text-sm font-medium text-[var(--primary)]">
                              <Euro className="h-3.5 w-3.5" />
                              {tjmLabel(f)}
                            </p>
                          )}
                          {f.workMode && (
                            <span className="mt-1 inline-block rounded-full bg-[var(--secondary)] px-2 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]">
                              {WORK_MODE_LABELS[f.workMode] ?? f.workMode}
                            </span>
                          )}
                          {f.openToMissionsNote && (
                            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{f.openToMissionsNote}</p>
                          )}
                          {f.skills.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {f.skills.slice(0, 5).map((s) => (
                                <span key={s} className="rounded-full bg-[var(--muted)]/80 px-2 py-0.5 text-xs text-[var(--muted-foreground)]">
                                  {s}
                                </span>
                              ))}
                              {f.skills.length > 5 && (
                                <span className="text-xs text-[var(--muted-foreground)]">+{f.skills.length - 5}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <PaginationBar
              page={page}
              totalPages={totalPages}
              onPageChange={(p) => {
                setPage(p);
                updateUrl({ page: p });
              }}
              total={total}
              pageSize={pageSize}
              pageSizeOptions={[12, 24, 48]}
              onPageSizeChange={() => {}}
              label="freelances"
            />
          )}
        </>
      ) : (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <Briefcase className="h-12 w-12 text-[var(--muted-foreground)]" aria-hidden />
            <h3 className="mt-4 text-lg font-semibold text-[var(--foreground)]">
              {hasActiveFilters ? "Aucun freelance ne correspond à vos critères" : "Aucun freelance ouvert aux missions pour le moment"}
            </h3>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              {hasActiveFilters
                ? "Élargissez les filtres (lieu, TJM, compétences) ou réinitialisez pour voir tous les profils."
                : "Les candidats peuvent indiquer « Ouvert aux missions » dans leur profil. Revenez plus tard ou consultez les missions."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasActiveFilters ? (
                <Button variant="outline" className="rounded-full gap-1.5" onClick={resetFilters}>
                  <RotateCcw className="h-4 w-4" />
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Button asChild variant="outline" className="rounded-full gap-1.5">
                  <Link href="/missions">Voir les missions</Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="card-exsit overflow-hidden border-[var(--primary)]/20">
        <CardContent className="p-6">
          <p className="text-sm text-[var(--muted-foreground)]">
            Pour contacter un freelance ou publier une mission,{" "}
            <Link href="/register?role=recruiter" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              créez un compte recruteur
            </Link>
            , ou{" "}
            <Link href="/login" className="font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              connectez-vous
            </Link>
            . Vous pourrez révéler les coordonnées des profils selon votre offre.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="sm" className="gap-1.5 rounded-xl bg-[var(--primary)]">
              <Link href="/register?role=recruiter">
                <LogIn className="h-4 w-4" />
                S&apos;inscrire (recruteur)
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-xl">
              <Link href="/missions">Voir les missions</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
