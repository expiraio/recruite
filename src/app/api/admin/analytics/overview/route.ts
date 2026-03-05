import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 30;

/**
 * GET /api/admin/analytics/overview?days=30
 * Platform-wide metrics: users, candidates, recruiters, views, searches, favorites.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    if (role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = Math.max(1, parseInt(searchParams.get("days") ?? String(DEFAULT_DAYS), 10) || DEFAULT_DAYS);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [
      totalUsers,
      totalCandidates,
      totalRecruiters,
      totalProfileViews,
      totalSearches,
      totalFavorites,
      newCandidatesInPeriod,
      newRecruitersInPeriod,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.candidateProfile.count({ where: { status: "active" } }),
      prisma.recruiterProfile.count(),
      prisma.profileView.count(),
      prisma.recruiterSearchLog.count(),
      prisma.recruiterFavorite.count(),
      prisma.candidateProfile.count({
        where: { status: "active", createdAt: { gte: since } },
      }),
      prisma.recruiterProfile.count({
        where: { createdAt: { gte: since } },
      }),
    ]);

    const viewsInPeriod = await prisma.profileView.count({
      where: { viewedAt: { gte: since } },
    });
    const searchesInPeriod = await prisma.recruiterSearchLog.count({
      where: { searchedAt: { gte: since } },
    });
    const favoritesInPeriod = await prisma.recruiterFavorite.count({
      where: { createdAt: { gte: since } },
    });

    return NextResponse.json({
      periodDays: days,
      totals: {
        users: totalUsers,
        candidates: totalCandidates,
        recruiters: totalRecruiters,
        profileViews: totalProfileViews,
        searches: totalSearches,
        favorites: totalFavorites,
      },
      inPeriod: {
        newCandidates: newCandidatesInPeriod,
        newRecruiters: newRecruitersInPeriod,
        profileViews: viewsInPeriod,
        searches: searchesInPeriod,
        favorites: favoritesInPeriod,
      },
    });
  } catch (e) {
    console.error("Analytics overview error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
