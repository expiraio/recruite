import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  questionText: z.string().min(1).max(10000),
  criterionId: z.string().cuid().nullable().optional(),
  starHint: z.string().max(500).nullable().optional(),
  displayOrder: z.number().int().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/interview-guides/[guideId]/questions
 * List questions for this guide.
 */
export async function GET(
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
      include: {
        questions: {
          orderBy: { displayOrder: "asc" },
          include: { criterion: { select: { id: true, name: true } } },
        },
      },
    });
    if (!guide) return NextResponse.json({ error: "Guide d'entretien introuvable." }, { status: 404 });

    return NextResponse.json(
      guide.questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        criterionId: q.criterionId,
        criterionName: q.criterion?.name ?? null,
        starHint: q.starHint,
        displayOrder: q.displayOrder,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/interview-guides/[guideId]/questions
 * Add a question to the guide.
 */
export async function POST(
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
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const maxOrder = await prisma.interviewGuideQuestion
      .aggregate({
        where: { guideId },
        _max: { displayOrder: true },
      })
      .then((r) => r._max.displayOrder ?? -1);

    const question = await prisma.interviewGuideQuestion.create({
      data: {
        guideId,
        questionText: parsed.data.questionText.trim(),
        criterionId: parsed.data.criterionId || undefined,
        starHint: parsed.data.starHint?.trim() || undefined,
        displayOrder: parsed.data.displayOrder ?? maxOrder + 1,
      },
      include: { criterion: { select: { id: true, name: true } } },
    });

    return NextResponse.json({
      id: question.id,
      questionText: question.questionText,
      criterionId: question.criterionId,
      criterionName: question.criterion?.name ?? null,
      starHint: question.starHint,
      displayOrder: question.displayOrder,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
