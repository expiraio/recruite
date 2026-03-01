"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { Bell, UserPlus, UserCheck, Briefcase, Mail, Inbox, ChevronRight } from "lucide-react";

const headerLinkClass =
  "relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2";

const talenteoTabClass =
  "talenteo-nav-tab relative flex flex-col items-center justify-center";

const badgeClass =
  "absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white";

const badgeTalenteoClass =
  "absolute right-2 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white";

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
  connection_request: <UserPlus className="h-4 w-4 shrink-0" />,
  connection_accepted: <UserCheck className="h-4 w-4 shrink-0" />,
  job_application: <Briefcase className="h-4 w-4 shrink-0" />,
  job_offer_new: <Bell className="h-4 w-4 shrink-0" />,
};

const TYPE_LABELS: Record<string, string> = {
  connection_request: "Demande de connexion",
  connection_accepted: "Connexion acceptée",
  job_application: "Candidature",
  job_offer_new: "Nouvelle offre",
};

function getIcon(type: string) {
  return TYPE_ICONS[type] ?? <Mail className="h-4 w-4 shrink-0" />;
}

function getTypeLabel(type: string) {
  return TYPE_LABELS[type] ?? "Notification";
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} j.`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function NotificationHeaderLink({ showLabelAlways = false, variant }: { showLabelAlways?: boolean; variant?: "talenteo" }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/notifications?limit=1")
      .then((r) => r.json())
      .then((data) => setUnreadCount(data.unreadCount ?? 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/notifications?limit=10")
      .then((r) => r.json())
      .then((data) => {
        setList(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const triggerContent =
    variant === "talenteo" ? (
      <>
        <Bell className="h-6 w-6 shrink-0" />
        Notifications
        {unreadCount > 0 && (
          <span className={badgeTalenteoClass}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </>
    ) : (
      <>
        <Bell className="h-5 w-5 shrink-0" />
        <span className={showLabelAlways ? "" : "hidden sm:inline"}>Notifications</span>
        {unreadCount > 0 && (
          <span className={badgeClass}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </>
    );

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={variant === "talenteo" ? talenteoTabClass : headerLinkClass}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unreadCount > 0 ? `${unreadCount} notification(s) non lue(s)` : "Notifications"}
        title="Notifications"
      >
        {triggerContent}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--card)] shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-label="Liste des notifications"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Notifications</h2>
            <Link
              href="/dashboard/inbox"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[var(--primary)] hover:underline"
            >
              Voir tout
            </Link>
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {loading && list.length === 0 ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-[var(--muted)]" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <Inbox className="h-10 w-10 text-[var(--muted-foreground)]/50" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Aucune notification</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Les demandes de connexion et réponses à vos candidatures apparaîtront ici.
                </p>
                <Link
                  href="/dashboard/inbox"
                  onClick={() => setOpen(false)}
                  className="mt-3 text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Ouvrir la boîte de réception
                </Link>
              </div>
            ) : (
              <ul className="py-2">
                {list.map((n) => (
                  <li key={n.id}>
                    {n.link ? (
                      <Link
                        href={n.link}
                        onClick={() => setOpen(false)}
                        className={`flex gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--secondary)] ${
                          !n.readAt ? "bg-[var(--primary)]/5" : ""
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            n.readAt ? "bg-[var(--muted)] text-[var(--muted-foreground)]" : "bg-[var(--primary)]/10 text-[var(--primary)]"
                          }`}
                        >
                          {getIcon(n.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                            {getTypeLabel(n.type)}
                          </p>
                          <p className={`mt-0.5 line-clamp-2 text-sm ${!n.readAt ? "font-medium text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                            {n.title}
                          </p>
                          {n.body && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted-foreground)]">{n.body}</p>
                          )}
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatDate(n.createdAt)}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                      </Link>
                    ) : (
                      <div
                        className={`flex gap-3 px-4 py-3 ${!n.readAt ? "bg-[var(--primary)]/5" : ""}`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            n.readAt ? "bg-[var(--muted)] text-[var(--muted-foreground)]" : "bg-[var(--primary)]/10 text-[var(--primary)]"
                          }`}
                        >
                          {getIcon(n.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                            {getTypeLabel(n.type)}
                          </p>
                          <p className={`mt-0.5 line-clamp-2 text-sm ${!n.readAt ? "font-medium text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                            {n.title}
                          </p>
                          {n.body && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted-foreground)]">{n.body}</p>
                          )}
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatDate(n.createdAt)}</p>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
