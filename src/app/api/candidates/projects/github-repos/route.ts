import { NextRequest, NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { fetchRepos } from "@/lib/github-api";

export type GithubRepoItem = {
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazersCount: number;
  updatedAt: string;
};

/**
 * GET ?username=xxx - Fetch repos for a GitHub user.
 * Uses stored token when available (linked/sign-in with GitHub) for higher rate limit and private repos.
 */
export async function GET(req: NextRequest) {
  try {
    const { session } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    const username = req.nextUrl.searchParams.get("username")?.trim();
    if (!username) {
      return NextResponse.json({ error: "username required" }, { status: 400 });
    }
    const repos = await fetchRepos(userId ?? "", username);
    const out: GithubRepoItem[] = repos.map((r) => ({
      name: r.name,
      description: r.description,
      htmlUrl: r.htmlUrl,
      language: r.language,
      stargazersCount: r.stargazersCount,
      updatedAt: r.updatedAt,
    }));
    const res = { repos: out };
    return NextResponse.json(res);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("GitHub repos fetch error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des dépôts. Réessayez." }, { status: 500 });
  }
}
