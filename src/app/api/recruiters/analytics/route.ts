import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;
const TOP_SKILLS_LIMIT = 20;

/**
 * GET /api/recruiters/analytics?days=30
 * Recruiter dashboard: search count, top skills (from own searches), funnel (own searches → views → favorites).
 */
export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireRecruiter();

    const { searchParams } = new URL(request.url);
    const days = Math.min(
      MAX_DAYS,
      Math.max(1, parseInt(searchParams.get("days") ?? String(DEFAULT_DAYS), 10) || DEFAULT_DAYS)
    );

    const since = new Date();
    since.setDate(since.getDate() - days);

    const [searchLogs, viewsCount, favoritesCount, recruiterProfile] = await Promise.all([
      prisma.recruiterSearchLog.findMany({
        where: {
          recruiterProfileId: profile.id,
          searchedAt: { gte: since },
        },
        select: { filters: true },
      }),
      prisma.profileView.count({
        where: {
          recruiterProfileId: profile.id,
          viewedAt: { gte: since },
        },
      }),
      prisma.recruiterFavorite.count({
        where: {
          recruiterId: profile.id,
          createdAt: { gte: since },
        },
      }),
      prisma.recruiterProfile.findUnique({
        where: { id: profile.id },
        select: { contactsUsedThisMonth: true, monthlyContactLimit: true },
      }),
    ]);

    const skillCounts = new Map<string, number>();
    for (const log of searchLogs) {
      const filters = log.filters as { skills?: string[] };
      const skills = Array.isArray(filters?.skills) ? filters.skills : [];
      for (const s of skills) {
        const name = String(s).trim();
        if (name) skillCounts.set(name, (skillCounts.get(name) ?? 0) + 1);
      }
    }
    const topSkillsSearched = [...skillCounts.entries()]
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, TOP_SKILLS_LIMIT);

    return NextResponse.json({
      periodDays: days,
      searchesCount: searchLogs.length,
      profileViewsCount: viewsCount,
      favoritesCount,
      topSkillsSearched,
      creditsUsage:
        recruiterProfile != null
          ? {
              used: recruiterProfile.contactsUsedThisMonth,
              limit: recruiterProfile.monthlyContactLimit,
            }
          : null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Recruiter analytics error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des statistiques. Réessayez." }, { status: 500 });
  }
}
