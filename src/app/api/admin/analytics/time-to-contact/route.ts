import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 90;
const MAX_DAYS = 365;

/**
 * GET /api/admin/analytics/time-to-contact?days=90
 * Time to contact: average time between first profile view and first favorite (recruiter→candidate).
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

    const favorites = await prisma.recruiterFavorite.findMany({
      where: { createdAt: { gte: since } },
      select: { recruiterId: true, candidateId: true, createdAt: true },
    });

    let totalMs = 0;
    let count = 0;
    for (const fav of favorites) {
      const firstView = await prisma.profileView.findFirst({
        where: {
          recruiterProfileId: fav.recruiterId,
          candidateProfileId: fav.candidateId,
          viewedAt: { lte: fav.createdAt },
        },
        select: { viewedAt: true },
        orderBy: { viewedAt: "asc" },
      });
      if (firstView) {
        totalMs += fav.createdAt.getTime() - firstView.viewedAt.getTime();
        count++;
      }
    }

    const avgTimeToContactHours =
      count > 0 ? totalMs / count / (1000 * 60 * 60) : null;
    const avgTimeToContactDays = avgTimeToContactHours != null ? avgTimeToContactHours / 24 : null;

    return NextResponse.json({
      periodDays: days,
      pairsWithViewAndFavorite: count,
      avgTimeToContactHours: avgTimeToContactHours != null ? Math.round(avgTimeToContactHours * 100) / 100 : null,
      avgTimeToContactDays: avgTimeToContactDays != null ? Math.round(avgTimeToContactDays * 100) / 100 : null,
    });
  } catch (e) {
    console.error("Time to contact analytics error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
