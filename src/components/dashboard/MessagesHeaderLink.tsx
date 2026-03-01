"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";

const headerLinkClass =
  "relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2";

const talenteoTabClass =
  "talenteo-nav-tab relative flex flex-col items-center justify-center";

const badgeClass =
  "absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white";

const badgeTalenteoClass =
  "absolute right-2 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold text-white";

export function MessagesHeaderLink({ showLabelAlways = false, variant }: { showLabelAlways?: boolean; variant?: "talenteo" }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/messages/unread-count")
      .then((r) => r.json())
      .then((data) => setUnreadCount(data.unreadCount ?? 0))
      .catch(() => {});
  }, []);

  if (variant === "talenteo") {
    return (
      <Link
        href="/dashboard/messages"
        className={talenteoTabClass}
        aria-label={unreadCount > 0 ? `${unreadCount} message(s) non lu(s)` : "Messages"}
        title="Messages"
      >
        <MessageSquare className="h-6 w-6 shrink-0" />
        Messages
        {unreadCount > 0 && (
          <span className={badgeTalenteoClass}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link
      href="/dashboard/messages"
      className={headerLinkClass}
      aria-label={unreadCount > 0 ? `${unreadCount} message(s) non lu(s)` : "Messages"}
      title="Messages"
    >
      <MessageSquare className="h-5 w-5 shrink-0" />
      <span className={showLabelAlways ? "" : "hidden sm:inline"}>Messages</span>
      {unreadCount > 0 && (
        <span className={badgeClass}>
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
