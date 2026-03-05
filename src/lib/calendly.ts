/**
 * Calendly API helpers — fetch available times for a scheduling link.
 * Requires CALENDLY_ACCESS_TOKEN (personal or OAuth). The token must be for the same
 * Calendly account that owns the scheduling link.
 * Spec: 05 §1 Sync Calendly (optionnel).
 */

const CALENDLY_API = "https://api.calendly.com";

export type CalendlySlot = { startAt: string; endAt: string };

/**
 * Parse a Calendly scheduling URL to get the path slug (e.g. "30min" from .../username/30min).
 * Exported for tests.
 */
export function parseCalendlySlug(url: string): string | null {
  try {
    const u = new URL(url.trim());
    if (!u.hostname.toLowerCase().includes("calendly.com")) return null;
    const path = u.pathname.replace(/^\/+|\/+$/g, "").split("/");
    return path.length >= 2 ? path[path.length - 1]! : null;
  } catch {
    return null;
  }
}

/**
 * Fetch available time slots from Calendly for the given scheduling link.
 * Returns slots in the next `days` days (max 14). Calendly API allows max 7 days per request, so we chunk.
 */
export async function getCalendlyAvailableSlots(
  schedulingLinkUrl: string,
  from: Date,
  days: number
): Promise<CalendlySlot[]> {
  const token = process.env.CALENDLY_ACCESS_TOKEN?.trim();
  if (!token) return [];

  const slug = parseCalendlySlug(schedulingLinkUrl);
  if (!slug) return [];

  const end = new Date(from.getTime() + Math.min(14, days) * 24 * 60 * 60 * 1000);
  const allSlots: CalendlySlot[] = [];

  try {
    const meRes = await fetch(`${CALENDLY_API}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!meRes.ok) return [];
    const meData = (await meRes.json()) as { resource?: { uri?: string } };
    const userUri = meData.resource?.uri;
    if (!userUri) return [];

    const etRes = await fetch(
      `${CALENDLY_API}/event_types?user=${encodeURIComponent(userUri)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!etRes.ok) return [];
    const etData = (await etRes.json()) as {
      collection?: Array<{ uri?: string; slug?: string }>;
    };
    const eventType = etData.collection?.find(
      (e) => e.slug === slug || e.uri?.toLowerCase().endsWith(`/${slug}`)
    );
    if (!eventType?.uri) return [];

    let chunkStart = new Date(from);
    while (chunkStart < end) {
      const chunkEnd = new Date(chunkStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      const rangeEnd = chunkEnd > end ? end : chunkEnd;
      const timesRes = await fetch(
        `${CALENDLY_API}/event_type_available_times?` +
          `event_type=${encodeURIComponent(eventType.uri)}` +
          `&start_time=${chunkStart.toISOString()}` +
          `&end_time=${rangeEnd.toISOString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!timesRes.ok) break;
      const timesData = (await timesRes.json()) as {
        collection?: Array<{ start_time?: string; end_time?: string }>;
      };
      const items = timesData.collection ?? [];
      for (const item of items) {
        if (item.start_time && item.end_time) {
          allSlots.push({ startAt: item.start_time, endAt: item.end_time });
        }
      }
      chunkStart = rangeEnd;
      if (items.length === 0) break;
    }

  } catch {
    return [];
  }

  return allSlots;
}
