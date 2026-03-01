"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UserPlus, UserCheck, Briefcase, Bell, Mail, CheckCheck, RefreshCw, Inbox } from "lucide-react";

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
    } else toast.error("Erreur");
  }

  if (loading && list.length === 0) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
        ))}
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
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-semibold text-white">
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
            className="shrink-0"
            aria-label="Actualiser"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
        {unreadCount > 0 && tab === "all" && (
          <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5 shrink-0">
            <CheckCheck className="h-4 w-4" />
            Tout marquer comme lu
          </Button>
        )}
      </div>

      {loading && list.length === 0 ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-[var(--muted)]" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="card-linkedin rounded-xl border border-[var(--border)] bg-[var(--card)] p-8 text-center">
          <Inbox className="mx-auto h-14 w-14 text-[var(--muted-foreground)]/50" />
          <p className="mt-4 font-medium text-[var(--foreground)]">
            {tab === "unread" ? "Aucune notification non lue" : "Aucune notification"}
          </p>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {tab === "unread"
              ? "Vous êtes à jour."
              : "Les demandes de connexion et les réponses à vos candidatures apparaîtront ici."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((n) => (
            <li key={n.id}>
              <div
                className={`card-linkedin rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition-shadow hover:shadow-md ${
                  !n.readAt ? "border-l-4 border-l-[var(--primary)]" : ""
                }`}
              >
                <div className="flex gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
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
                        className="block hover:opacity-95"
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
                          <Button variant="ghost" size="sm" className="mt-2" onClick={() => void markRead(n.id)}>
                            Marquer comme lu
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
