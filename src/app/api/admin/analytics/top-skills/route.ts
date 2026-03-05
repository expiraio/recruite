import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 90;
const MAX_DAYS = 365;
const DEFAULT_LIMIT = 30;

/**
 * GET /api/admin/analytics/top-skills?days=90&limit=30&trend=1
 * Returns top skills searched by recruiters. If trend=1, compares to previous period (skill demand tracking).
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    if (role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = Math.min(
      MAX_DAYS,
      Math.max(1, parseInt(searchParams.get("days") ?? String(DEFAULT_DAYS), 10) || DEFAULT_DAYS)
    );
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") ?? String(DEFAULT_LIMIT), 10) || DEFAULT_LIMIT)
    );
    const withTrend = searchParams.get("trend") === "1" || searchParams.get("trend") === "true";

    const since = new Date();
    since.setDate(since.getDate() - days);
    const previousSince = new Date();
    previousSince.setDate(previousSince.getDate() - days * 2);

    const [logs, previousLogs] = await Promise.all([
      prisma.recruiterSearchLog.findMany({
        where: { searchedAt: { gte: since } },
        select: { filters: true },
      }),
      withTrend
        ? prisma.recruiterSearchLog.findMany({
            where: {
              searchedAt: { gte: previousSince, lt: since },
            },
            select: { filters: true },
          })
        : Promise.resolve([]),
    ]);

    const skillCounts = new Map<string, number>();
    for (const log of logs) {
      const filters = log.filters as { skills?: string[] };
      const skills = Array.isArray(filters?.skills) ? filters.skills : [];
      for (const s of skills) {
        const name = String(s).trim();
        if (name) skillCounts.set(name, (skillCounts.get(name) ?? 0) + 1);
      }
    }

    const previousCounts = new Map<string, number>();
    for (const log of previousLogs) {
      const filters = log.filters as { skills?: string[] };
      const skills = Array.isArray(filters?.skills) ? filters.skills : [];
      for (const s of skills) {
        const name = String(s).trim();
        if (name) previousCounts.set(name, (previousCounts.get(name) ?? 0) + 1);
      }
    }

    const topSkills = [...skillCounts.entries()]
      .map(([skill, count]) => ({
        skill,
        count,
        previousCount: withTrend ? (previousCounts.get(skill) ?? 0) : undefined,
        trend: withTrend
          ? (previousCounts.get(skill) ?? 0) === 0
            ? "new"
            : (count - (previousCounts.get(skill) ?? 0)) > 0
              ? "up"
              : (count - (previousCounts.get(skill) ?? 0)) < 0
                ? "down"
                : "stable"
          : undefined,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);

    return NextResponse.json({
      periodDays: days,
      topSkills,
      trendComparison: withTrend ? { previousPeriodDays: days } : undefined,
    });
  } catch (e) {
    console.error("Top skills analytics error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
