/**
 * GitHub API helpers: repos, languages, activity, stats, score.
 * Uses stored token when available (GitHubAccount) for higher rate limit and private repos.
 */

import { prisma } from "@/lib/prisma";

const GITHUB_API = "https://api.github.com";

export type RepoItem = {
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  updatedAt: string;
  pushedAt: string | null;
};

export type LanguageStat = { name: string; bytes: number };

export type GitHubStats = {
  reposCount: number;
  totalStars: number;
  totalForks: number;
  languages: LanguageStat[];
  activityLevel: "high" | "moderate" | "low";
  lastActivityAt: string | null;
  score: number; // 0-100
};

async function getToken(userId: string): Promise<string | null> {
  const account = await prisma.gitHubAccount.findUnique({
    where: { userId },
  });
  return account?.accessToken ?? null;
}

function headers(token: string | null): HeadersInit {
  const h: HeadersInit = { Accept: "application/vnd.github.v3+json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

/** List repos for a user (username or from token's user). */
export async function fetchRepos(
  userId: string,
  username: string
): Promise<RepoItem[]> {
  const token = await getToken(userId);
  const res = await fetch(
    `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    { headers: headers(token), next: { revalidate: 60 } }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as Array<{
    name: string;
    description: string | null;
    html_url: string;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
    updated_at: string;
    pushed_at: string | null;
  }>;
  return data.map((r) => ({
    name: r.name,
    description: r.description ?? null,
    htmlUrl: r.html_url,
    language: r.language ?? null,
    stargazersCount: r.stargazers_count ?? 0,
    forksCount: r.forks_count ?? 0,
    updatedAt: r.updated_at,
    pushedAt: r.pushed_at ?? null,
  }));
}

/** Fetch languages for a repo (owner/repo). */
export async function fetchRepoLanguages(
  userId: string,
  owner: string,
  repo: string
): Promise<Record<string, number>> {
  const token = await getToken(userId);
  const res = await fetch(
    `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`,
    { headers: headers(token), next: { revalidate: 300 } }
  );
  if (!res.ok) return {};
  return (await res.json()) as Record<string, number>;
}

/** Aggregate languages across repos. */
export async function aggregateLanguages(
  userId: string,
  username: string,
  repos: RepoItem[],
  maxRepos: number = 30
): Promise<LanguageStat[]> {
  const agg: Record<string, number> = {};
  const slice = repos.slice(0, maxRepos);
  for (const r of slice) {
    const parts = r.htmlUrl.replace(/^https?:\/\/[^/]+\//, "").split("/");
    const owner = parts[0] ?? username;
    const repo = parts[1] ?? r.name;
    const lang = await fetchRepoLanguages(userId, owner, repo);
    for (const [name, bytes] of Object.entries(lang)) {
      agg[name] = (agg[name] ?? 0) + bytes;
    }
  }
  return Object.entries(agg)
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);
}

/** Compute activity level from repos' pushed_at / updated_at. */
export function computeActivityLevel(repos: RepoItem[]): {
  activityLevel: "high" | "moderate" | "low";
  lastActivityAt: string | null;
} {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const dates = repos
    .map((r) => r.pushedAt ?? r.updatedAt)
    .filter(Boolean) as string[];
  if (dates.length === 0)
    return { activityLevel: "low", lastActivityAt: null };
  const sorted = dates.map((d) => new Date(d).getTime()).sort((a, b) => b - a);
  const lastActivityAt = new Date(sorted[0]!).toISOString();
  const daysSince = (now - sorted[0]!) / day;
  let activityLevel: "high" | "moderate" | "low" = "low";
  if (daysSince <= 30) activityLevel = "high";
  else if (daysSince <= 90) activityLevel = "moderate";
  return { activityLevel, lastActivityAt };
}

/** Compute a 0-100 GitHub score from stats. */
export function computeGitHubScore(
  reposCount: number,
  totalStars: number,
  languagesCount: number,
  activityLevel: "high" | "moderate" | "low"
): number {
  const repoScore = Math.min(reposCount * 2, 30); // max 30
  const starScore = Math.min(Math.log10(totalStars + 1) * 15, 25); // max 25
  const langScore = Math.min(languagesCount * 5, 25); // max 25
  const activityScore =
    activityLevel === "high" ? 20 : activityLevel === "moderate" ? 10 : 0;
  return Math.round(Math.min(repoScore + starScore + langScore + activityScore, 100));
}

/** Full stats: repos, languages, activity, score. */
export async function fetchGitHubStats(
  userId: string,
  username: string
): Promise<GitHubStats> {
  const repos = await fetchRepos(userId, username);
  const totalStars = repos.reduce((s, r) => s + r.stargazersCount, 0);
  const totalForks = repos.reduce((s, r) => s + r.forksCount, 0);
  const { activityLevel, lastActivityAt } = computeActivityLevel(repos);
  const languages = await aggregateLanguages(userId, username, repos);
  const score = computeGitHubScore(
    repos.length,
    totalStars,
    languages.length,
    activityLevel
  );
  return {
    reposCount: repos.length,
    totalStars,
    totalForks,
    languages,
    activityLevel,
    lastActivityAt,
    score,
  };
}
