import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  questionText: z.string().min(1).max(10000).optional(),
  criterionId: z.string().cuid().nullable().optional(),
  starHint: z.string().max(500).nullable().optional(),
  displayOrder: z.number().int().optional(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/interview-guides/[guideId]/questions/[questionId]
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; guideId: string; questionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, guideId, questionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const guide = await prisma.interviewGuide.findFirst({
      where: { id: guideId, jobOfferId },
    });
    if (!guide) return NextResponse.json({ error: "Guide d'entretien introuvable." }, { status: 404 });

    const question = await prisma.interviewGuideQuestion.findFirst({
      where: { id: questionId, guideId },
    });
    if (!question) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const updated = await prisma.interviewGuideQuestion.update({
      where: { id: questionId },
      data: {
        ...(parsed.data.questionText !== undefined && { questionText: parsed.data.questionText.trim() }),
        ...(parsed.data.criterionId !== undefined && { criterionId: parsed.data.criterionId }),
        ...(parsed.data.starHint !== undefined && { starHint: parsed.data.starHint?.trim() || null }),
        ...(parsed.data.displayOrder !== undefined && { displayOrder: parsed.data.displayOrder }),
      },
      include: { criterion: { select: { id: true, name: true } } },
    });

    return NextResponse.json({
      id: updated.id,
      questionText: updated.questionText,
      criterionId: updated.criterionId,
      criterionName: updated.criterion?.name ?? null,
      starHint: updated.starHint,
      displayOrder: updated.displayOrder,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]/interview-guides/[guideId]/questions/[questionId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; guideId: string; questionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, guideId, questionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const guide = await prisma.interviewGuide.findFirst({
      where: { id: guideId, jobOfferId },
    });
    if (!guide) return NextResponse.json({ error: "Guide d'entretien introuvable." }, { status: 404 });

    const question = await prisma.interviewGuideQuestion.findFirst({
      where: { id: questionId, guideId },
    });
    if (!question) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });

    await prisma.interviewGuideQuestion.delete({ where: { id: questionId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
