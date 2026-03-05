"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UserPlus, UserCheck, Briefcase, Bell, Mail, CheckCheck, RefreshCw, Inbox, Check } from "lucide-react";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

const TYPE_ICONS: Record<string, React.ReactNode> = {
  connection_request: <UserPlus className="h-4 w-4" />,
  connection_accepted: <UserCheck className="h-4 w-4" />,
  job_application: <Briefcase className="h-4 w-4" />,
  job_offer_new: <Bell className="h-4 w-4" />,
};

const TYPE_LABELS: Record<string, string> = {
  connection_request: "Demande de connexion",
  connection_accepted: "Connexion acceptée",
  job_application: "Candidature",
  job_offer_new: "Nouvelle offre",
};

function getIcon(type: string) {
  return TYPE_ICONS[type] ?? <Mail className="h-4 w-4" />;
}

function getTypeLabel(type: string) {
  return TYPE_LABELS[type] ?? "Notification";
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return "Hier à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function InboxBlock({ className = "" }: { className?: string }) {
  const [list, setList] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const url = tab === "unread" ? "/api/notifications?unread=true" : "/api/notifications";
    try {
      const r = await fetch(url);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        toast.error("Impossible de charger les notifications");
        return;
      }
      setList(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab]);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(() => {
    function onFocus() {
      load(false);
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  async function markRead(id: string) {
    const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    if (res.ok) {
      setList((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  }

  async function markAllRead() {
    const res = await fetch("/api/notifications/read-all", { method: "POST" });
    if (res.ok) {
      setList((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
      toast.success("Tout marqué comme lu");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
    }
  }

  if (loading && list.length === 0) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-10 w-56 animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="h-9 w-9 animate-pulse rounded-xl bg-[var(--muted)]" />
        </div>
        <div className="space-y-2" aria-busy="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-[var(--muted)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-0.5">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === "all" ? "bg-[var(--card)] shadow-sm text-[var(--foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Toutes
            </button>
            <button
              type="button"
              onClick={() => setTab("unread")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === "unread" ? "bg-[var(--card)] shadow-sm text-[var(--foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Non lues
              {unreadCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-semibold text-white" aria-live="polite" aria-atomic="true">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => load(true)}
            disabled={refreshing || loading}
            className="shrink-0 rounded-xl"
            aria-label="Actualiser"
            aria-busy={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
        {unreadCount > 0 && tab === "all" && (
          <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5 shrink-0 rounded-xl">
            <CheckCheck className="h-4 w-4" />
            Tout marquer comme lu
          </Button>
        )}
      </div>

      {refreshing && list.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2 text-sm text-[var(--muted-foreground)]" role="status" aria-live="polite">
          <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
          Mise à jour…
        </div>
      )}
      {(loading && list.length === 0) ? (
        <div className="space-y-2" aria-busy="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-[var(--muted)]" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-10 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--muted)]/50">
            <Inbox className="h-8 w-8 text-[var(--muted-foreground)]" />
          </div>
          <p className="mt-5 text-lg font-medium text-[var(--foreground)]">
            {tab === "unread" ? "Aucune notification non lue" : "Aucune notification"}
          </p>
          <p className="mt-2 max-w-sm mx-auto text-sm text-[var(--muted-foreground)]">
            {tab === "unread"
              ? "Vous êtes à jour."
              : "Les demandes de connexion et les réponses à vos candidatures apparaîtront ici."}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            Retour au tableau de bord
          </Link>
        </div>
      ) : (
        <ul className="space-y-2" aria-label="Liste des notifications" aria-live="polite" aria-atomic="false">
          {list.map((n) => (
            <li key={n.id}>
              <div
                className={`group relative rounded-2xl border bg-[var(--card)] p-4 shadow-[var(--shadow-sm)] transition-all hover:shadow-[var(--shadow)] ${
                  !n.readAt ? "border-l-4 border-l-[var(--primary)] border-[var(--border)]" : "border-[var(--border)]"
                }`}
              >
                <div className="flex gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                      n.readAt ? "bg-[var(--muted)] text-[var(--muted-foreground)]" : "bg-[var(--primary)]/10 text-[var(--primary)]"
                    }`}
                  >
                    {getIcon(n.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                      {getTypeLabel(n.type)}
                    </p>
                    {n.link ? (
                      <Link
                        href={n.link}
                        className="block hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2 focus:ring-offset-[var(--card)] rounded"
                        onClick={() => !n.readAt && void markRead(n.id)}
                      >
                        <h3 className={`font-medium ${!n.readAt ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                          {n.title}
                        </h3>
                        {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-[var(--muted-foreground)]">{n.body}</p>}
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatDate(n.createdAt)}</p>
                      </Link>
                    ) : (
                      <>
                        <h3 className={`font-medium ${!n.readAt ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                          {n.title}
                        </h3>
                        {n.body && <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{n.body}</p>}
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatDate(n.createdAt)}</p>
                        {!n.readAt && (
                          <Button variant="ghost" size="sm" className="mt-2 gap-1.5" onClick={() => void markRead(n.id)}>
                            <Check className="h-3.5 w-3.5" />
                            Marquer comme lu
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                  {n.link && !n.readAt && (
                    <div className="flex shrink-0 items-start">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 gap-1.5 transition-opacity"
                        onClick={(e) => { e.preventDefault(); void markRead(n.id); }}
                        aria-label="Marquer comme lu"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
