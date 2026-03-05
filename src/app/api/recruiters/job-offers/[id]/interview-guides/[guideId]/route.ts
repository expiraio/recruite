import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  displayOrder: z.number().int().optional(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/interview-guides/[guideId]
 * Update guide name or order.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; guideId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, guideId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const guide = await prisma.interviewGuide.findFirst({
      where: { id: guideId, jobOfferId },
    });
    if (!guide) return NextResponse.json({ error: "Guide d'entretien introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const updated = await prisma.interviewGuide.update({
      where: { id: guideId },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name.trim() }),
        ...(parsed.data.displayOrder !== undefined && { displayOrder: parsed.data.displayOrder }),
      },
    });

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      displayOrder: updated.displayOrder,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]/interview-guides/[guideId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; guideId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, guideId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const guide = await prisma.interviewGuide.findFirst({
      where: { id: guideId, jobOfferId },
    });
    if (!guide) return NextResponse.json({ error: "Guide d'entretien introuvable." }, { status: 404 });

    await prisma.interviewGuide.delete({ where: { id: guideId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
