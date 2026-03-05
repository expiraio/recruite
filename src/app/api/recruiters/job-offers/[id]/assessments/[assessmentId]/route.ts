import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  type: z.enum(["technical", "case_study", "personality"]).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/assessments/[assessmentId]
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; assessmentId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, assessmentId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const assessment = await prisma.assessment.findFirst({
      where: { id: assessmentId, jobOfferId },
    });
    if (!assessment) return NextResponse.json({ error: "Test introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const updated = await prisma.assessment.update({
      where: { id: assessmentId },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name.trim() }),
        ...(parsed.data.type !== undefined && { type: parsed.data.type }),
        ...(parsed.data.displayOrder !== undefined && { displayOrder: parsed.data.displayOrder }),
      },
    });

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      type: updated.type,
      displayOrder: updated.displayOrder,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]/assessments/[assessmentId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; assessmentId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, assessmentId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const assessment = await prisma.assessment.findFirst({
      where: { id: assessmentId, jobOfferId },
    });
    if (!assessment) return NextResponse.json({ error: "Test introuvable." }, { status: 404 });

    await prisma.assessment.delete({ where: { id: assessmentId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
