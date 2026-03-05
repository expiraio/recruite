/** Format amount in cents to display string (e.g. 123456 -> "1 234,56 €") */
export function formatDevisCurrency(cents: number, currency = "EUR"): string {
  const value = cents / 100;
  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return currency === "EUR" ? `${formatted} €` : `${formatted} ${currency}`;
}

export const DEVIS_STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyé",
  seen: "Vu",
  accepted: "Accepté",
  rejected: "Refusé",
  expired: "Expiré",
  revised: "Révisé",
  cancelled: "Annulé",
};

export const DEVIS_STATUS_STYLE: Record<string, string> = {
  draft: "bg-[var(--gray-200)] text-[var(--gray-700)]",
  sent: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  seen: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300",
  accepted: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  expired: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  revised: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  cancelled: "bg-[var(--gray-200)] text-[var(--gray-600)]",
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
};

export const INVOICE_STATUS_STYLE: Record<string, string> = {
  draft: "bg-[var(--gray-200)] text-[var(--gray-700)]",
  sent: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
};

/** Return validUntil date string (YYYY-MM-DD) for +days from today */
export function defaultValidUntil(days = 30): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Human-readable validity label: "Valide jusqu'au …", "Expire dans X jours", "Expiré depuis X jours" */
export function getValidUntilLabel(validUntil: string | Date | null): string | null {
  if (!validUntil) return null;
  const date = typeof validUntil === "string" ? new Date(validUntil) : validUntil;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const valid = new Date(date);
  valid.setHours(0, 0, 0, 0);
  const diffDays = Math.round((valid.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  const formatted = date.toLocaleDateString("fr-FR");
  if (diffDays > 7) return `Valide jusqu'au ${formatted}`;
  if (diffDays > 0) return `Expire dans ${diffDays} jour${diffDays !== 1 ? "s" : ""}`;
  if (diffDays === 0) return "Expire aujourd'hui";
  const since = Math.abs(diffDays);
  return `Expiré depuis ${since} jour${since !== 1 ? "s" : ""}`;
}

/** True if validUntil is within the next days (for "expire soon" badge) */
export function isExpiringSoon(validUntil: string | Date | null, withinDays = 7): boolean {
  if (!validUntil) return false;
  const date = typeof validUntil === "string" ? new Date(validUntil) : validUntil;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const valid = new Date(date);
  valid.setHours(0, 0, 0, 0);
  const diffDays = (valid.getTime() - today.getTime()) / (24 * 60 * 60 * 1000);
  return diffDays >= 0 && diffDays <= withinDays;
}
