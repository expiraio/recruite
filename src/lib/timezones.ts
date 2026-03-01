/**
 * Common IANA timezones for the preferences selector.
 * Grouped by region with French labels. Europe/Paris first for default French users.
 */
export const TIMEZONE_OPTIONS: { value: string; label: string; group: string }[] = [
  { value: "Europe/Paris", label: "Paris (France)", group: "Europe" },
  { value: "Europe/London", label: "Londres (Royaume-Uni)", group: "Europe" },
  { value: "Europe/Berlin", label: "Berlin (Allemagne)", group: "Europe" },
  { value: "Europe/Madrid", label: "Madrid (Espagne)", group: "Europe" },
  { value: "Europe/Brussels", label: "Bruxelles (Belgique)", group: "Europe" },
  { value: "Europe/Zurich", label: "Zurich (Suisse)", group: "Europe" },
  { value: "Europe/Amsterdam", label: "Amsterdam (Pays-Bas)", group: "Europe" },
  { value: "Europe/Rome", label: "Rome (Italie)", group: "Europe" },
  { value: "Europe/Lisbon", label: "Lisbonne (Portugal)", group: "Europe" },
  { value: "Europe/Vienna", label: "Vienne (Autriche)", group: "Europe" },
  { value: "Europe/Warsaw", label: "Varsovie (Pologne)", group: "Europe" },
  { value: "Europe/Prague", label: "Prague (Rép. tchèque)", group: "Europe" },
  { value: "Europe/Stockholm", label: "Stockholm (Suède)", group: "Europe" },
  { value: "Europe/Helsinki", label: "Helsinki (Finlande)", group: "Europe" },
  { value: "Europe/Athens", label: "Athènes (Grèce)", group: "Europe" },
  { value: "Europe/Bucharest", label: "Bucarest (Roumanie)", group: "Europe" },
  { value: "Europe/Moscow", label: "Moscou (Russie)", group: "Europe" },
  { value: "Europe/Istanbul", label: "Istanbul (Turquie)", group: "Europe" },
  { value: "Africa/Casablanca", label: "Casablanca (Maroc)", group: "Afrique" },
  { value: "Africa/Algiers", label: "Alger (Algérie)", group: "Afrique" },
  { value: "Africa/Tunis", label: "Tunis (Tunisie)", group: "Afrique" },
  { value: "Africa/Douala", label: "Douala (Cameroun)", group: "Afrique" },
  { value: "Africa/Abidjan", label: "Abidjan (Côte d'Ivoire)", group: "Afrique" },
  { value: "America/Montreal", label: "Montréal (Canada)", group: "Amériques" },
  { value: "America/Toronto", label: "Toronto (Canada)", group: "Amériques" },
  { value: "America/New_York", label: "New York (États-Unis)", group: "Amériques" },
  { value: "America/Chicago", label: "Chicago (États-Unis)", group: "Amériques" },
  { value: "America/Denver", label: "Denver (États-Unis)", group: "Amériques" },
  { value: "America/Los_Angeles", label: "Los Angeles (États-Unis)", group: "Amériques" },
  { value: "America/Sao_Paulo", label: "São Paulo (Brésil)", group: "Amériques" },
  { value: "America/Buenos_Aires", label: "Buenos Aires (Argentine)", group: "Amériques" },
  { value: "Asia/Dubai", label: "Dubaï (Émirats)", group: "Asie" },
  { value: "Asia/Shanghai", label: "Shanghai (Chine)", group: "Asie" },
  { value: "Asia/Hong_Kong", label: "Hong Kong", group: "Asie" },
  { value: "Asia/Tokyo", label: "Tokyo (Japon)", group: "Asie" },
  { value: "Asia/Seoul", label: "Séoul (Corée du Sud)", group: "Asie" },
  { value: "Asia/Singapore", label: "Singapour", group: "Asie" },
  { value: "Asia/Kolkata", label: "Mumbai / Inde", group: "Asie" },
  { value: "Pacific/Auckland", label: "Auckland (Nouvelle-Zélande)", group: "Pacifique" },
  { value: "Pacific/Sydney", label: "Sydney (Australie)", group: "Pacifique" },
  { value: "UTC", label: "UTC", group: "UTC" },
];

const DEFAULT_TIMEZONE = "Europe/Paris";

/** Returns the default timezone (Europe/Paris). */
export function getDefaultTimezone(): string {
  return DEFAULT_TIMEZONE;
}

/** Returns a short offset label for a timezone (e.g. "UTC+1") if available. */
export function getTimezoneOffsetLabel(tz: string): string {
  try {
    const formatter = new Intl.DateTimeFormat("fr", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    });
    const parts = formatter.formatToParts(new Date());
    const part = parts.find((p) => p.type === "timeZoneName");
    return part?.value ?? tz;
  } catch {
    return tz;
  }
}

/** Check if a string is a valid IANA timezone (best-effort). */
export function isValidTimezone(tz: string): boolean {
  if (!tz || tz.length > 50) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Options grouped by region for display. */
export function getTimezoneGroups(): Map<string, { value: string; label: string }[]> {
  const map = new Map<string, { value: string; label: string }[]>();
  for (const opt of TIMEZONE_OPTIONS) {
    if (!map.has(opt.group)) map.set(opt.group, []);
    map.get(opt.group)!.push({ value: opt.value, label: opt.label });
  }
  return map;
}
