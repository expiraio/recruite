import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/application-stats
 * Returns counts for recruiter dashboard: total, by status, by pipeline stage, revealed count.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const [total, applied, saved, revealedCount, byStageRows] = await Promise.all([
      prisma.jobApplication.count({ where: { jobOfferId } }),
      prisma.jobApplication.count({ where: { jobOfferId, status: "applied" } }),
      prisma.jobApplication.count({ where: { jobOfferId, status: "saved" } }),
      prisma.jobApplication.count({
        where: { jobOfferId, identityRevealedAt: { not: null } },
      }),
      prisma.jobApplication.groupBy({
        by: ["pipelineStage"],
        where: { jobOfferId, status: "applied" },
        _count: true,
      }),
    ]);

    const byStage: Record<string, number> = {
      viewed: 0,
      shortlisted: 0,
      interview: 0,
      offer: 0,
      hired: 0,
      rejected: 0,
    };
    for (const row of byStageRows) {
      const stage = row.pipelineStage ?? "viewed";
      if (stage in byStage) byStage[stage] = row._count;
      else byStage.viewed += row._count;
    }
    const withStage = byStageRows.reduce((s: number, r: { _count: number }) => s + r._count, 0);
    if (applied > withStage) byStage.viewed += applied - withStage;

    return NextResponse.json({
      total,
      applied,
      saved,
      revealedCount,
      byStage,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des statistiques. Réessayez." }, { status: 500 });
  }
}
