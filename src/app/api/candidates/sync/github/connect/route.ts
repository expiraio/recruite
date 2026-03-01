import { NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { signGitHubState } from "@/lib/github-state";

const GITHUB_AUTH = "https://github.com/login/oauth/authorize";
const SCOPE = "read:user user:email repo"; // repo for private repos + languages

export async function GET() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!clientId || !baseUrl) {
    return NextResponse.json(
      { error: "github_not_configured", message: "GitHub n'est pas configuré." },
      { status: 503 }
    );
  }
  try {
    const { session } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const state = signGitHubState(userId);
    const redirectUri = `${baseUrl}/api/candidates/sync/github/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: SCOPE,
      state,
    });
    return NextResponse.redirect(`${GITHUB_AUTH}?${params.toString()}`);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
