import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/stats
 * Returns global counts for the platform: published job offers and active candidates.
 * Public endpoint for dashboard / home stats.
 */
export async function GET() {
  try {
    const [offersCount, candidatesCount] = await Promise.all([
      prisma.jobOffer.count({ where: { status: "published" } }),
      prisma.candidateProfile.count({ where: { status: "active" } }),
    ]);

    return NextResponse.json({
      offersCount,
      candidatesCount,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des statistiques. Réessayez." }, { status: 500 });
  }
}
