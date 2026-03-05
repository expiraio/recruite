"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  UserPlus,
  Building2,
  MessageSquare,
  ChevronRight,
  UserCheck,
  FileText,
  RefreshCw,
  Clock,
} from "lucide-react";

type ConnectionItem = {
  id: string;
  recruiterUserId: string;
  recruiterName: string;
  companyName: string | null;
};

type RequestItem = {
  id: string;
  message: string | null;
  requestedAt: string;
  recruiterName: string;
  companyName: string | null;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts[0]?.length) return parts[0].slice(0, 2).toUpperCase();
  return "?";
}

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `${diffDays}j`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} sem`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function ConnectionRequestsPageClient({ className = "" }: { className?: string }) {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [hash, setHash] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/candidates/connection-requests").then((r) => (r.ok ? r.json() : { requests: [] })),
      fetch("/api/candidates/connections").then((r) => (r.ok ? r.json() : { connections: [] })),
    ])
      .then(([reqData, connData]) => {
        if (!cancelled) {
          setRequests(reqData.requests ?? []);
          setConnections(connData.connections ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Impossible de charger les demandes.");
        }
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

  function load() {
    setRefreshing(true);
    Promise.all([
      fetch("/api/candidates/connection-requests").then((r) => (r.ok ? r.json() : { requests: [] })),
      fetch("/api/candidates/connections").then((r) => (r.ok ? r.json() : { connections: [] })),
    ])
      .then(([reqData, connData]) => {
        setRequests(reqData.requests ?? []);
        setConnections(connData.connections ?? []);
      })
      .catch(() => {
        toast.error("Impossible de charger les demandes.");
      })
      .finally(() => setRefreshing(false));
  }

  async function respond(id: string, action: "accept" | "decline") {
    setRespondingId(id);
    try {
      const res = await fetch(`/api/candidates/connection-requests/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRequests((prev) => prev.filter((r) => r.id !== id));
        if (action === "accept") load();
        toast.success(action === "accept" ? "Connexion acceptée" : "Demande refusée");
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setRespondingId(null);
    }
  }

  if (loading) {
    return (
      <div className={className}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="h-9 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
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
    <div className={`space-y-4 ${className}`}>
      {/* Stats + refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
            <Clock className="h-4 w-4 text-[var(--primary)]" />
            <strong>{requests.length}</strong> demande{requests.length !== 1 ? "s" : ""} en attente
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)]">
            <UserCheck className="h-4 w-4 text-[var(--muted-foreground)]" />
            <strong>{connections.length}</strong> connexion{connections.length !== 1 ? "s" : ""}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 rounded-lg"
          onClick={() => load()}
          disabled={refreshing}
          aria-label="Actualiser"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Actualisation…" : "Actualiser"}
        </Button>
      </div>

    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* ─── LEFT SIDEBAR ─── */}
      <aside className="dashboard-left-column space-y-2">
        <Card className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]">
          <div className="border-b border-[var(--border)] px-4 py-4">
            <h2 className="text-base font-semibold text-[var(--foreground)]">Gérer mon réseau</h2>
          </div>
          <nav className="py-1">
            <Link
              href="/dashboard/connection-requests#demandes"
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                (hash === "demandes" || hash === "") ? "border-l-2 border-l-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)]" : "border-l-2 border-l-transparent text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
              }`}
            >
              <UserPlus className="h-5 w-5 shrink-0" />
              Demandes en attente
              {requests.length > 0 && (
                <span className="ml-auto rounded-full bg-[var(--primary)] px-2 py-0.5 text-xs font-semibold text-white">
                  {requests.length}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/connection-requests#connexions"
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                hash === "connexions" ? "border-l-2 border-l-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)]" : "border-l-2 border-l-transparent text-[var(--muted-foreground)] hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
              }`}
            >
              <UserCheck className="h-5 w-5 shrink-0" />
              Vos connexions
              {connections.length > 0 && (
                <span className="ml-auto rounded-full bg-[var(--muted-foreground)]/20 px-2 py-0.5 text-xs font-semibold text-[var(--muted-foreground)]">
                  {connections.length}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/profile"
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/30 hover:text-[var(--foreground)]"
            >
              <FileText className="h-5 w-5 shrink-0" />
              Compléter mon profil
            </Link>
          </nav>
        </Card>
        <p className="px-1 text-xs text-[var(--muted-foreground)]">
          Les recruteurs vous envoient des demandes depuis votre fiche. Acceptez pour pouvoir échanger en message.
        </p>
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <main className="min-w-0 space-y-6">
        {/* SECTION 1: Demandes en attente */}
        <Card
          id="demandes"
          className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 pt-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Demandes en attente {requests.length > 0 && `(${requests.length})`}
            </h3>
          </div>
          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
                <UserPlus className="h-7 w-7 text-[var(--muted-foreground)]" />
              </div>
              <p className="mt-4 font-medium text-[var(--foreground)]">Aucune demande en attente</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
                Les recruteurs peuvent vous envoyer une demande depuis votre profil. Vous pourrez accepter ou refuser ici.
              </p>
              <Button asChild size="sm" className="mt-4 rounded-full" variant="outline">
                <Link href="/dashboard/profile">Compléter mon profil</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {requests.map((r, i) => (
                <li key={r.id}>
                  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${BANNER_GRADIENTS[i % BANNER_GRADIENTS.length]} text-lg font-bold text-white`}
                    >
                      {getInitials(r.recruiterName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--foreground)]">{r.recruiterName}</p>
                      {r.companyName && (
                        <p className="mt-0.5 flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                          <Building2 className="h-3.5 w-3.5 shrink-0" />
                          {r.companyName}
                        </p>
                      )}
                      {r.message && (
                        <p className="mt-2 text-sm italic text-[var(--muted-foreground)]">&quot;{r.message}&quot;</p>
                      )}
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatRelativeDate(r.requestedAt)}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        className="rounded-full"
                        onClick={() => respond(r.id, "accept")}
                        disabled={respondingId === r.id}
                      >
                        {respondingId === r.id ? "…" : "Accepter"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => respond(r.id, "decline")}
                        disabled={respondingId === r.id}
                      >
                        Refuser
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* SECTION 2: Vos connexions */}
        <Card
          id="connexions"
          className="overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 pt-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Vos connexions {connections.length > 0 && `(${connections.length})`}
            </h3>
            <Link
              href="/dashboard/profile"
              className="text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
            >
              Mon profil →
            </Link>
          </div>
          {connections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--muted)]">
                <MessageSquare className="h-7 w-7 text-[var(--muted-foreground)]" />
              </div>
              <p className="mt-4 font-medium text-[var(--foreground)]">Aucune connexion pour le moment</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
                Acceptez les demandes des recruteurs pour échanger en message et recevoir des offres ciblées.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
                <Link href="/dashboard/profile">Compléter mon profil</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {connections.map((c, i) => (
                  <div
                    key={c.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] transition-all hover:border-[var(--border)]/80 hover:shadow-md"
                  >
                    <div className={`h-14 bg-gradient-to-br ${BANNER_GRADIENTS[i % BANNER_GRADIENTS.length]}`} />
                    <div className="flex flex-col items-center px-3 pb-3 pt-0">
                      <div
                        className={`-mt-7 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[var(--card)] bg-gradient-to-br ${BANNER_GRADIENTS[(i + 1) % BANNER_GRADIENTS.length]} text-xl font-bold text-white`}
                      >
                        {getInitials(c.recruiterName)}
                      </div>
                      <p className="mt-2 line-clamp-2 text-center text-sm font-semibold text-[var(--foreground)]">
                        {c.recruiterName}
                      </p>
                      {c.companyName && (
                        <p className="mt-0.5 flex items-center gap-1 text-center text-xs text-[var(--muted-foreground)]">
                          <Building2 className="h-3.5 w-3.5 shrink-0" />
                          {c.companyName}
                        </p>
                      )}
                      <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2">
                        <Button size="sm" className="rounded-full gap-1" asChild>
                          <Link href={`/dashboard/messages?with=${encodeURIComponent(c.recruiterUserId)}`}>
                            <MessageSquare className="h-3.5 w-3.5" />
                            Message
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-[var(--border)] py-3 text-center">
                <Button variant="ghost" size="sm" className="text-[var(--muted-foreground)]" asChild>
                  <Link href="/dashboard">
                    Retour au tableau de bord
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
