import { prisma } from "@/lib/prisma";
import type { CalendarProvider } from "@prisma/client";

export type BusySlot = { start: string; end: string }; // ISO

async function refreshGoogleToken(account: { id: string; refreshToken: string | null; accessToken: string; expiresAt: Date | null }) {
  if (!account.refreshToken) return account.accessToken;
  const expiresAt = account.expiresAt?.getTime() ?? 0;
  if (expiresAt > Date.now() + 60_000) return account.accessToken;
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  if (!clientId || !clientSecret) return account.accessToken;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: account.refreshToken,
      grant_type: "refresh_token",
    }).toString(),
  });
  if (!res.ok) return account.accessToken;
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (data.access_token && data.expires_in) {
    const expiresAtNew = new Date(Date.now() + data.expires_in * 1000);
    await prisma.calendarAccount.update({
      where: { id: account.id },
      data: { accessToken: data.access_token, expiresAt: expiresAtNew },
    });
    return data.access_token;
  }
  return account.accessToken;
}

async function refreshOutlookToken(
  userId: string,
  account: { refreshToken: string | null; accessToken: string; expiresAt: Date | null }
) {
  if (!account.refreshToken) return account.accessToken;
  const expiresAt = account.expiresAt?.getTime() ?? 0;
  if (expiresAt > Date.now() + 60_000) return account.accessToken;
  const clientId = process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CALENDAR_CLIENT_SECRET;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!clientId || !clientSecret || !baseUrl) return account.accessToken;
  const redirectUri = `${baseUrl}/api/calendar/callback/outlook`;
  const res = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: account.refreshToken,
      grant_type: "refresh_token",
      redirect_uri: redirectUri,
    }).toString(),
  });
  if (!res.ok) return account.accessToken;
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (data.access_token && data.expires_in) {
    const expiresAtNew = new Date(Date.now() + data.expires_in * 1000);
    await prisma.calendarAccount.updateMany({
      where: { userId, provider: "outlook" },
      data: { accessToken: data.access_token, expiresAt: expiresAtNew },
    });
    return data.access_token;
  }
  return account.accessToken;
}

export async function getCalendarAccount(userId: string, provider?: CalendarProvider) {
  const where = provider
    ? { userId, provider }
    : { userId };
  return prisma.calendarAccount.findFirst({ where });
}

export async function getAccessToken(userId: string, provider: CalendarProvider): Promise<string | null> {
  const account = await getCalendarAccount(userId, provider);
  if (!account) return null;
  if (provider === "google") {
    return refreshGoogleToken(account);
  }
  return refreshOutlookToken(userId, account);
}

export async function fetchGoogleFreeBusy(
  accessToken: string,
  calendarId: string,
  timeMin: string,
  timeMax: string
): Promise<BusySlot[]> {
  const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      timeMin,
      timeMax,
      items: [{ id: calendarId }],
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    calendars?: Record<string, { busy?: { start: string; end: string }[] }>;
  };
  const cal = data.calendars?.[calendarId];
  return (cal?.busy ?? []).map((b) => ({ start: b.start, end: b.end }));
}

export async function fetchOutlookFreeBusy(
  accessToken: string,
  userEmail: string,
  timeMin: string,
  timeMax: string
): Promise<BusySlot[]> {
  const res = await fetch("https://graph.microsoft.com/v1.0/me/calendar/getSchedule", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      schedules: [userEmail],
      startTime: { dateTime: timeMin, timeZone: "UTC" },
      endTime: { dateTime: timeMax, timeZone: "UTC" },
      availabilityViewInterval: 30,
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    value?: { scheduleItems?: { start?: { dateTime: string }; end?: { dateTime: string } }[] }[];
  };
  const first = data.value?.[0];
  const items = first?.scheduleItems ?? [];
  return items
    .filter((i) => i.start?.dateTime && i.end?.dateTime)
    .map((i) => ({ start: i.start!.dateTime!, end: i.end!.dateTime! }));
}

/** Get busy slots for the given user's calendar (first linked account if provider not specified). */
export async function getAvailability(
  userId: string,
  userEmail: string,
  from: Date,
  to: Date,
  provider?: CalendarProvider
): Promise<BusySlot[]> {
  const account = await getCalendarAccount(userId, provider ?? undefined);
  if (!account) return [];
  const token =
    account.provider === "google"
      ? await refreshGoogleToken(account)
      : await refreshOutlookToken(userId, account);
  const timeMin = from.toISOString();
  const timeMax = to.toISOString();
  if (account.provider === "google") {
    return fetchGoogleFreeBusy(
      token,
      account.primaryCalendarId ?? "primary",
      timeMin,
      timeMax
    );
  }
  return fetchOutlookFreeBusy(token, userEmail, timeMin, timeMax);
}

/** Suggest free slots of given duration (minutes) within [from, to], splitting by slotDurationMinutes. */
export function suggestSlots(
  busy: BusySlot[],
  from: Date,
  to: Date,
  durationMinutes: number,
  slotStepMinutes: number = 30
): { start: string; end: string }[] {
  const slots: { start: string; end: string }[] = [];
  const fromTime = from.getTime();
  const toTime = to.getTime();
  const step = slotStepMinutes * 60 * 1000;
  const duration = durationMinutes * 60 * 1000;
  const busyRanges = busy.map((b) => ({ s: new Date(b.start).getTime(), e: new Date(b.end).getTime() }));

  for (let t = fromTime; t + duration <= toTime; t += step) {
    const slotEnd = t + duration;
    const overlaps = busyRanges.some(
      (r) => (t >= r.s && t < r.e) || (slotEnd > r.s && slotEnd <= r.e) || (t <= r.s && slotEnd >= r.e)
    );
    if (!overlaps) {
      slots.push({
        start: new Date(t).toISOString(),
        end: new Date(slotEnd).toISOString(),
      });
    }
  }
  return slots;
}

/** Create a calendar event and return the external event id (for storing in Interview.externalEventId). */
export async function createCalendarEvent(
  userId: string,
  provider: CalendarProvider,
  title: string,
  start: Date,
  end: Date,
  attendeeEmail?: string
): Promise<string | null> {
  const account = await getCalendarAccount(userId, provider);
  if (!account) return null;
  const token =
    account.provider === "google"
      ? await refreshGoogleToken(account)
      : await refreshOutlookToken(userId, account);
  const startISO = start.toISOString();
  const endISO = end.toISOString();
  if (account.provider === "google") {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(account.primaryCalendarId ?? "primary")}/events`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          summary: title,
          start: { dateTime: startISO, timeZone: "UTC" },
          end: { dateTime: endISO, timeZone: "UTC" },
          ...(attendeeEmail && { attendees: [{ email: attendeeEmail }] }),
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string };
    return data.id ?? null;
  }
  const res = await fetch("https://graph.microsoft.com/v1.0/me/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      subject: title,
      start: { dateTime: startISO, timeZone: "UTC" },
      end: { dateTime: endISO, timeZone: "UTC" },
      ...(attendeeEmail && { attendees: [{ emailAddress: { address: attendeeEmail } }] }),
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { id?: string };
  return data.id ?? null;
}

/** Cancel/delete a calendar event by id. */
export async function cancelCalendarEvent(
  userId: string,
  provider: CalendarProvider,
  eventId: string
): Promise<boolean> {
  const account = await getCalendarAccount(userId, provider);
  if (!account) return false;
  const token =
    account.provider === "google"
      ? await refreshGoogleToken(account)
      : await refreshOutlookToken(userId, account);
  if (account.provider === "google") {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(account.primaryCalendarId ?? "primary")}/events/${encodeURIComponent(eventId)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
    );
    return res.ok || res.status === 404;
  }
  const res = await fetch(`https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok || res.status === 404;
}
