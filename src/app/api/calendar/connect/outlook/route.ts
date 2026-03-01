import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { signCalendarState } from "@/lib/calendar-state";

const MS_AUTH = "https://login.microsoftonline.com/common/oauth2/v2.0/authorize";
const SCOPES = ["https://graph.microsoft.com/Calendars.ReadWrite", "offline_access"].join(" ");

export async function GET() {
  const clientId = process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!clientId || !baseUrl) {
    return NextResponse.json(
      { error: "calendar_not_configured", message: "Outlook Calendar n'est pas configuré." },
      { status: 503 }
    );
  }
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const state = signCalendarState(userId, "outlook");
    const redirectUri = `${baseUrl}/api/calendar/callback/outlook`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPES,
      state,
      response_mode: "query",
    });
    return NextResponse.redirect(`${MS_AUTH}?${params.toString()}`);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
