import { NextRequest, NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { fetchGitHubStats } from "@/lib/github-api";

/**
 * GET ?username=xxx - GitHub stats: repos count, total stars/forks, languages, activity level, score (0-100).
 */
export async function GET(request: NextRequest) {
  try {
    const { session, profile } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    let username: string | null = request.nextUrl.searchParams.get("username")?.trim() ?? null;
    if (!username) {
      const account = await prisma.gitHubAccount.findUnique({
        where: { userId },
      });
      if (account) username = account.login;
      if (!username && profile.githubUrl) {
        const m = profile.githubUrl.trim().match(/github\.com\/([^/?#]+)/i);
        username = m ? m[1]! : null;
      }
    }
    if (!username) {
      return NextResponse.json(
        { error: "username_required", message: "Indiquez un nom d'utilisateur GitHub ou connectez votre compte." },
        { status: 400 }
      );
    }
    const login = username;
    const stats = await fetchGitHubStats(userId ?? "", login);
    return NextResponse.json(stats);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
