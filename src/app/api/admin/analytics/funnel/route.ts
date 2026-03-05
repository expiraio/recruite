import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

/**
 * GET /api/admin/analytics/funnel?days=30
 * Conversion funnel: searches → profile views → contacts (favorites).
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

    const since = new Date();
    since.setDate(since.getDate() - days);

    const [searchesCount, viewsCount, favoritesCount] = await Promise.all([
      prisma.recruiterSearchLog.count({ where: { searchedAt: { gte: since } } }),
      prisma.profileView.count({ where: { viewedAt: { gte: since } } }),
      prisma.recruiterFavorite.count({ where: { createdAt: { gte: since } } }),
    ]);

    return NextResponse.json({
      periodDays: days,
      funnel: {
        searches: searchesCount,
        profileViews: viewsCount,
        contacts: favoritesCount,
      },
    });
  } catch (e) {
    console.error("Funnel analytics error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
