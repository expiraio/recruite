import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  questionText: z.string().min(1).max(2000).optional(),
  displayOrder: z.number().int().min(0).optional(),
  maxDurationSeconds: z.number().int().min(30).max(600).nullable().optional(),
});

export { patchSchema };

/**
 * PATCH /api/recruiters/job-offers/[id]/async-video-questions/[questionId]
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, questionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const question = await prisma.asyncVideoQuestion.findFirst({
      where: { id: questionId, jobOfferId },
    });
    if (!question) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await prisma.asyncVideoQuestion.update({
      where: { id: questionId },
      data: {
        ...(parsed.data.questionText != null && { questionText: parsed.data.questionText.trim() }),
        ...(parsed.data.displayOrder !== undefined && { displayOrder: parsed.data.displayOrder }),
        ...(parsed.data.maxDurationSeconds !== undefined && { maxDurationSeconds: parsed.data.maxDurationSeconds }),
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]/async-video-questions/[questionId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, questionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const question = await prisma.asyncVideoQuestion.findFirst({
      where: { id: questionId, jobOfferId },
    });
    if (!question) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });

    await prisma.asyncVideoQuestion.delete({ where: { id: questionId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression. Réessayez." }, { status: 500 });
  }
}
