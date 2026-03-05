import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/job-offers/[id]/automations/[automationId]
 * Delete a pipeline automation.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; automationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, automationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const automation = await prisma.pipelineAutomation.findFirst({
      where: { id: automationId, jobOfferId },
    });
    if (!automation) return NextResponse.json({ error: "Automatisation introuvable." }, { status: 404 });

    await prisma.pipelineAutomation.delete({
      where: { id: automationId },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
