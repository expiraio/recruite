import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { signCalendarState } from "@/lib/calendar-state";

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.freebusy",
  "https://www.googleapis.com/auth/calendar.events",
].join(" ");

export async function GET() {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!clientId || !baseUrl) {
    return NextResponse.json(
      { error: "calendar_not_configured", message: "Google Calendar n'est pas configuré." },
      { status: 503 }
    );
  }
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const state = signCalendarState(userId, "google");
    const redirectUri = `${baseUrl}/api/calendar/callback/google`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPES,
      state,
      access_type: "offline",
      prompt: "consent",
    });
    return NextResponse.redirect(`${GOOGLE_AUTH}?${params.toString()}`);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
