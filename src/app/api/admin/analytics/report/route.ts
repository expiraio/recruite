import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const REPORT_DAYS = 30;

/**
 * GET /api/admin/analytics/report?format=json&days=30
 * Tech / platform report: overview, funnel, top skills, time-to-contact, salary summary (JSON).
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    if (role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") ?? "json";
    const days = Math.max(1, parseInt(searchParams.get("days") ?? String(REPORT_DAYS), 10) || REPORT_DAYS);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [
      totals,
      inPeriod,
      funnel,
      searchLogs,
      salaryProfiles,
    ] = await Promise.all([
      Promise.all([
        prisma.user.count({ where: { deletedAt: null } }),
        prisma.candidateProfile.count({ where: { status: "active" } }),
        prisma.recruiterProfile.count(),
        prisma.profileView.count(),
        prisma.recruiterSearchLog.count(),
        prisma.recruiterFavorite.count(),
      ]).then(([u, c, r, v, s, f]) => ({ users: u, candidates: c, recruiters: r, profileViews: v, searches: s, favorites: f })),
      Promise.all([
        prisma.profileView.count({ where: { viewedAt: { gte: since } } }),
        prisma.recruiterSearchLog.count({ where: { searchedAt: { gte: since } } }),
        prisma.recruiterFavorite.count({ where: { createdAt: { gte: since } } }),
      ]).then(([v, s, f]) => ({ profileViews: v, searches: s, favorites: f })),
      Promise.all([
        prisma.recruiterSearchLog.count({ where: { searchedAt: { gte: since } } }),
        prisma.profileView.count({ where: { viewedAt: { gte: since } } }),
        prisma.recruiterFavorite.count({ where: { createdAt: { gte: since } } }),
      ]).then(([s, v, f]) => ({ searches: s, profileViews: v, contacts: f })),
      prisma.recruiterSearchLog.findMany({
        where: { searchedAt: { gte: since } },
        select: { filters: true },
      }),
      prisma.candidateProfile.findMany({
        where: { status: "active" },
        select: { expectedSalaryMin: true, expectedSalaryMax: true },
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
    const topSkills = [...skillCounts.entries()]
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    const allSalaries = salaryProfiles.flatMap((p) => [p.expectedSalaryMin, p.expectedSalaryMax].filter((v): v is number => v != null && v > 0));
    const sorted = [...allSalaries].sort((a, b) => a - b);
    const salarySummary =
      sorted.length > 0
        ? {
            sampleSize: sorted.length,
            median: sorted[Math.floor(sorted.length / 2)]!,
            p25: sorted[Math.floor(sorted.length * 0.25)]!,
            p75: sorted[Math.floor(sorted.length * 0.75)]!,
          }
        : null;

    const report = {
      generatedAt: new Date().toISOString(),
      periodDays: days,
      overview: totals,
      inPeriod,
      funnel,
      topSkills,
      salarySummary,
    };

    if (format === "json") {
      return NextResponse.json(report);
    }
    if (format === "html") {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Rapport plateforme</title></head><body><pre>${JSON.stringify(report, null, 2)}</pre></body></html>`;
      return new NextResponse(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    return NextResponse.json(report);
  } catch (e) {
    console.error("Report generation error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement du rapport. Réessayez." }, { status: 500 });
  }
}
