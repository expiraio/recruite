import { NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { signLinkedInState } from "@/lib/linkedin-state";

const LINKEDIN_AUTH = "https://www.linkedin.com/oauth/v2/authorization";
const SCOPE = "openid profile email";

export async function GET() {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!clientId || !baseUrl) {
    return NextResponse.json(
      { error: "linkedin_not_configured", message: "LinkedIn n'est pas configuré." },
      { status: 503 }
    );
  }
  try {
    const { session } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const state = signLinkedInState(userId);
    const redirectUri = `${baseUrl}/api/candidates/sync/linkedin/callback`;
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      scope: SCOPE,
    });
    return NextResponse.redirect(`${LINKEDIN_AUTH}?${params.toString()}`);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
