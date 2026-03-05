import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/job-offers/[id]/scorecard-criteria/[criterionId]
 * Remove a scorecard criterion (and its evaluations).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; criterionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, criterionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const criterion = await prisma.scorecardCriterion.findFirst({
      where: { id: criterionId, jobOfferId },
    });
    if (!criterion) return NextResponse.json({ error: "Critère introuvable." }, { status: 404 });

    await prisma.scorecardCriterion.delete({ where: { id: criterionId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
