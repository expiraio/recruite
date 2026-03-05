import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/job-offers/[id]/recruitment-costs/[costId]
 * Remove a recruitment cost (offer must belong to recruiter).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; costId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, costId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const cost = await prisma.recruitmentCost.findFirst({
      where: { id: costId, jobOfferId },
    });
    if (!cost) return NextResponse.json({ error: "Coût introuvable." }, { status: 404 });

    await prisma.recruitmentCost.delete({ where: { id: costId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
