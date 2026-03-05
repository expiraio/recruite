"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export interface BackLinkProps {
  href?: string;
  label?: string;
  className?: string;
}

const DEFAULT_HREF = "/dashboard";
const DEFAULT_LABEL = "Retour au tableau de bord";

/**
 * Consistent back link for dashboard pages (arrow + label).
 * Use for "Retour aux devis", "Retour aux candidats", etc.
 */
export function BackLink({
  href = DEFAULT_HREF,
  label = DEFAULT_LABEL,
  className = "",
}: BackLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${className}`.trim()}
      aria-label={label}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
      {label}
    </Link>
  );
}
