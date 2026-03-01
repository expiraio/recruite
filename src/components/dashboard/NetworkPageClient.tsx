"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  MessageSquare,
  Search,
  UserPlus,
  ChevronRight,
  RefreshCw,
  UserCheck,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

type ConnectionItem = {
  id: string;
  status: string;
  message: string | null;
  requestedAt: string;
  candidate: {
    id: string;
    userId?: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    seniority: string | null;
    profilePhotoUrl?: string | null;
  };
};

const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

const BANNER_GRADIENTS = [
  "from-[#667eea] to-[#764ba2]",
  "from-[#f093fb] to-[#f5576c]",
  "from-[#4facfe] to-[#00f2fe]",
  "from-[#43e97b] to-[#38f9d7]",
  "from-[#fa709a] to-[#fee140]",
  "from-[#a18cd1] to-[#fbc2eb]",
  "from-[#ffecd2] to-[#fcb69f]",
  "from-[#a1c4fd] to-[#c2e9fb]",
];

function getInitials(firstName: string, lastName: string): string {
  return [firstName?.slice(0, 1), lastName?.slice(0, 1)].filter(Boolean).join("").toUpperCase() || "?";
}

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `${diffDays}j`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}sem`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function NetworkPageClient({ className = "" }: { className?: string }) {
  const [accepted, setAccepted] = useState<ConnectionItem[]>([]);
  const [pending, setPending] = useState<ConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hash, setHash] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [connectionsSort, setConnectionsSort] = useState<"dateDesc" | "dateAsc" | "name">("dateDesc");

  const fetchConnections = useCallback(() => {
    setRefreshing(true);
    fetch("/api/recruiters/connections")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Erreur réseau"))))
      .then((data) => {
        setAccepted(data.accepted ?? []);
        setPending(data.pending ?? []);
      })
      .catch(() => {
        toast.error("Impossible de charger le réseau. Réessayez.");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/recruiters/connections")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Erreur réseau"))))
      .then((data) => {
        if (!cancelled) {
          setAccepted(data.accepted ?? []);
          setPending(data.pending ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error("Impossible de charger le réseau. Réessayez.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onHashChange = () => setHash(typeof window !== "undefined" ? window.location.hash.slice(1) : "");
    if (typeof window !== "undefined") {
      queueMicrotask(() => onHashChange());
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }
  }, []);

  const filteredAccepted = useMemo(() => {
    let list = [...accepted];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          `${c.candidate.firstName ?? ""} ${c.candidate.lastName ?? ""}`.toLowerCase().includes(q) ||
          (c.candidate.currentTitle ?? "").toLowerCase().includes(q) ||
          (c.candidate.location ?? "").toLowerCase().includes(q)
      );
    }
    if (connectionsSort === "name") {
      list.sort((a, b) =>
        `${a.candidate.lastName} ${a.candidate.firstName}`.toLowerCase().localeCompare(
          `${b.candidate.lastName} ${b.candidate.firstName}`.toLowerCase()
        )
      );
    } else if (connectionsSort === "dateAsc") {
      list.sort((a, b) => new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime());
    } else {
      list.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    }
    return list;
  }, [accepted, searchQuery, connectionsSort]);

  if (loading) {
    return (
      <div className={className}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="h-9 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="grid min-w-0 gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="h-64 animate-pulse rounded-xl border border-[var(--border)]" />
          <div className="space-y-6">
            <div className="h-48 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--card)]" />
            <div className="h-64 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--card)]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-w-0 space-y-4 ${className}`}>
      {/* Stats + refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
            <UserCheck className="h-4 w-4 text-[var(--primary)]" />
            <strong>{accepted.length}</strong> connexion{accepted.length !== 1 ? "s" : ""}
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
            <Clock className="h-4 w-4 text-[var(--muted-foreground)]" />
            <strong>{pending.length}</strong> en attente
          </span>
          {searchQuery.trim() && (
            <span className="text-sm text-[var(--muted-foreground)]">
              → {filteredAccepted.length} connexion{filteredAccepted.length !== 1 ? "s" : ""} affichée{filteredAccepted.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 rounded-lg"
          onClick={() => fetchConnections()}
          disabled={refreshing}
          aria-label="Actualiser le réseau"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Actualisation…" : "Actualiser"}
        </Button>
      </div>

    <div className="grid min-w-0 gap-6 lg:grid-cols-[280px_1fr]">
      {/* ─── LEFT SIDEBAR ─── */}
      <aside className="dashboard-left-column space-y-2">
        <Card className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="border-b border-[var(--border)] px-4 py-4">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Gérer mon réseau</h2>
          </div>
          <nav className="py-1">
            <Link
              href="/dashboard/connections#invitations"
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                (hash === "invitations" || hash === "") ? "border-l-2 border-l-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)]" : "border-l-2 border-l-transparent text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
              }`}
            >
              <Users className="h-5 w-5 shrink-0" />
              Invitations envoyées
              {pending.length > 0 && (
                <span className="ml-auto rounded-full bg-[var(--primary)] px-2 py-0.5 text-xs font-semibold text-white">
                  {pending.length}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/connections#connexions"
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                hash === "connexions" ? "border-l-2 border-l-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)]" : "border-l-2 border-l-transparent text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
              }`}
            >
              <UserPlus className="h-5 w-5 shrink-0" />
              Connexions
              {accepted.length > 0 && (
                <span className="ml-auto rounded-full bg-[var(--muted-foreground)]/20 px-2 py-0.5 text-xs font-semibold text-[var(--muted-foreground)]">
                  {accepted.length}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/search"
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
            >
              <Search className="h-5 w-5 shrink-0" />
              Rechercher des candidats
            </Link>
          </nav>
        </Card>
        <div className="flex flex-wrap gap-2 px-1 text-xs text-[var(--muted-foreground)]">
          <Link href="/dashboard/search" className="hover:underline">Recherche</Link>
          <span>·</span>
          <Link href="/dashboard/favorites" className="hover:underline">Favoris</Link>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <main className="min-w-0 space-y-6">
        {/* SECTION 1: Invitations en attente */}
        <Card id="invitations" className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 pt-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Invitations en attente de réponse {pending.length > 0 && `(${pending.length})`}
            </h3>
            <Link
              href="/dashboard/search"
              className="text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
            >
              Rechercher →
            </Link>
          </div>
          {pending.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
                <UserPlus className="h-7 w-7 text-[var(--muted-foreground)]" />
              </div>
              <p className="mt-4 font-medium text-[var(--foreground)]">Aucune invitation en attente</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
                Envoyez des demandes de connexion depuis les fiches candidats pour élargir votre réseau.
              </p>
              <Button asChild size="sm" className="mt-4 rounded-full" variant="outline">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[var(--border)]">
                {pending.slice(0, 5).map((c, i) => (
                  <li key={c.id}>
                    <Link
                      href={`/dashboard/candidates/${c.candidate.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[var(--muted)]/20"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--card)] bg-gradient-to-br ${BANNER_GRADIENTS[i % BANNER_GRADIENTS.length]} text-lg font-bold text-white`}
                      >
                        {c.candidate.profilePhotoUrl ? (
                          <Image
                            src={c.candidate.profilePhotoUrl}
                            alt=""
                            width={48}
                            height={48}
                            className="h-full w-full object-cover"
                            unoptimized={c.candidate.profilePhotoUrl.startsWith("/uploads/")}
                          />
                        ) : (
                          getInitials(c.candidate.firstName, c.candidate.lastName)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--foreground)]">
                          {c.candidate.firstName} {c.candidate.lastName}
                        </p>
                        <p className="truncate text-sm text-[var(--muted-foreground)]">
                          {c.candidate.currentTitle ?? "Candidat"}
                          {c.candidate.location && ` · ${c.candidate.location}`}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {formatRelativeDate(c.requestedAt)}
                        </span>
                        <span className="text-xs font-medium text-[var(--primary)]">Voir le profil</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              {pending.length > 5 && (
                <div className="border-t border-[var(--border)] py-3 text-center">
                  <Button variant="ghost" size="sm" className="text-[var(--muted-foreground)]" asChild>
                    <Link href="/dashboard/connections">
                      Voir les {pending.length - 5} autres invitations
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>

        {/* SECTION 2: Candidats à contacter (horizontal scroll CTA) */}
        <Card className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 pt-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Candidats à contacter
            </h3>
            <Link
              href="/dashboard/search"
              className="text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
            >
              Tout voir →
            </Link>
          </div>
          <div
            className="flex gap-3 overflow-x-auto px-4 py-4 [&::-webkit-scrollbar]:hidden [scrollbar-width:none] [-ms-overflow-style:none]"
          >
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex w-[180px] shrink-0 flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] transition-all hover:border-[var(--border)]/80 hover:shadow-md"
              >
                <Link href="/dashboard/search" className="flex flex-col flex-1">
                  <div className={`h-14 bg-gradient-to-br ${BANNER_GRADIENTS[i % BANNER_GRADIENTS.length]}`} />
                  <div className="flex flex-col items-center px-3 pb-3 pt-0">
                    <div className={`-mt-7 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[var(--card)] bg-gradient-to-br ${BANNER_GRADIENTS[(i + 2) % BANNER_GRADIENTS.length]} text-xl font-bold text-white`}>
                      ?
                    </div>
                    <p className="mt-2 text-center text-sm font-semibold text-[var(--foreground)]">
                      Découvrir des profils
                    </p>
                    <p className="mt-0.5 text-center text-xs text-[var(--muted-foreground)]">
                      Recherche avancée
                    </p>
                  </div>
                </Link>
                <div className="px-3 pb-3">
                  <Link href="/dashboard/search" className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-[var(--primary)] bg-transparent px-3 py-2 text-sm font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/10">
                    <Search className="h-3.5 w-3.5" />
                    Rechercher
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* SECTION 3: Vos connexions */}
        <Card id="connexions" className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]">
          <div className={`flex flex-col gap-3 border-b border-[var(--border)] px-4 pt-4 ${accepted.length > 0 ? "sm:flex-row sm:items-center sm:justify-between" : ""}`}>
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Vos connexions {accepted.length > 0 && `(${accepted.length})`}
            </h3>
            {accepted.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1 sm:max-w-[220px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="search"
                  placeholder="Rechercher par nom, poste…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-8 pr-3 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  aria-label="Rechercher dans les connexions"
                />
              </div>
              <select
                value={connectionsSort}
                onChange={(e) => setConnectionsSort(e.target.value as "dateDesc" | "dateAsc" | "name")}
                className="h-9 min-w-[140px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                aria-label="Trier les connexions"
              >
                <option value="dateDesc">Plus récentes</option>
                <option value="dateAsc">Plus anciennes</option>
                <option value="name">Nom A–Z</option>
              </select>
              <Link
                href="/dashboard/search"
                className="text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
              >
                Rechercher →
              </Link>
            </div>
            )}
          </div>
          {accepted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
                <MessageSquare className="h-7 w-7 text-[var(--muted-foreground)]" />
              </div>
              <p className="mt-4 font-medium text-[var(--foreground)]">Aucune connexion pour le moment</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
                Utilisez « Demander à se connecter » sur une fiche candidat pour élargir votre réseau.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
            </div>
          ) : (
            <>
              {filteredAccepted.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <p className="font-medium text-[var(--foreground)]">Aucun résultat pour cette recherche</p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    Modifiez les critères ou effacez la recherche pour voir toutes vos connexions.
                  </p>
                  <Button variant="outline" size="sm" className="mt-4 rounded-lg" onClick={() => setSearchQuery("")}>
                    Effacer la recherche
                  </Button>
                </div>
              ) : (
              <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredAccepted.map((c, i) => (
                  <div
                    key={c.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] transition-all hover:border-[var(--border)]/80 hover:shadow-md"
                  >
                    <div className={`h-14 bg-gradient-to-br ${BANNER_GRADIENTS[i % BANNER_GRADIENTS.length]}`} />
                    <div className="flex flex-col items-center px-3 pb-3 pt-0">
                      <div className={`-mt-7 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--card)] bg-gradient-to-br ${BANNER_GRADIENTS[(i + 1) % BANNER_GRADIENTS.length]} text-xl font-bold text-white`}>
                        {c.candidate.profilePhotoUrl ? (
                          <Image
                            src={c.candidate.profilePhotoUrl}
                            alt=""
                            width={56}
                            height={56}
                            className="h-full w-full object-cover"
                            unoptimized={c.candidate.profilePhotoUrl.startsWith("/uploads/")}
                          />
                        ) : (
                          getInitials(c.candidate.firstName, c.candidate.lastName)
                        )}
                      </div>
                      <Link
                        href={`/dashboard/candidates/${c.candidate.id}`}
                        className="mt-2 line-clamp-2 text-center text-sm font-semibold text-[var(--foreground)] hover:underline"
                      >
                        {c.candidate.firstName} {c.candidate.lastName}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-center text-xs text-[var(--muted-foreground)]">
                        {c.candidate.currentTitle ?? "Candidat"}
                        {c.candidate.location && ` · ${c.candidate.location}`}
                      </p>
                      {c.candidate.seniority && (
                        <span className="mt-1 inline-flex rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                          {SENIORITY_LABELS[c.candidate.seniority] ?? c.candidate.seniority}
                        </span>
                      )}
                      <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2">
                        <Button size="sm" variant="outline" className="rounded-full gap-1" asChild>
                          <Link href={`/dashboard/candidates/${c.candidate.id}`}>Voir le profil</Link>
                        </Button>
                        {c.candidate.userId && (
                          <Button size="sm" className="rounded-full gap-1" asChild>
                            <Link href={`/dashboard/messages?with=${encodeURIComponent(c.candidate.userId)}`}>
                              <MessageSquare className="h-3.5 w-3.5" />
                              Message
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
              <div className="border-t border-[var(--border)] py-3 text-center">
                <Button variant="ghost" size="sm" className="text-[var(--muted-foreground)]" asChild>
                  <Link href="/dashboard/search">
                    Rechercher d&apos;autres candidats
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </>
          )}
        </Card>
      </main>
    </div>
    </div>
  );
}
