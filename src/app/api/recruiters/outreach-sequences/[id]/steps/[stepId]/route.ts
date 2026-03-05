import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/outreach-sequences/[id]/steps/[stepId]
 * Delete a step (only if sequence belongs to recruiter).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; stepId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: sequenceId, stepId } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id: sequenceId, recruiterId: profile.id },
      include: { steps: { where: { id: stepId }, select: { id: true } } },
    });
    if (!seq || seq.steps.length === 0) return NextResponse.json({ error: "Séquence ou étape introuvable." }, { status: 404 });
    await prisma.outreachStep.delete({ where: { id: stepId } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
