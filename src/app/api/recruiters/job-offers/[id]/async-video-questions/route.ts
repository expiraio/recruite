import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  questionText: z.string().min(1).max(2000),
  displayOrder: z.number().int().min(0).optional(),
  maxDurationSeconds: z.number().int().min(30).max(600).nullable().optional(),
});

export { postSchema };

/**
 * GET /api/recruiters/job-offers/[id]/async-video-questions
 * List async video questions for this offer.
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

    const questions = await prisma.asyncVideoQuestion.findMany({
      where: { jobOfferId },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json({ questions });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/async-video-questions
 * Create an async video question.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Texte de la question requis.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const count = await prisma.asyncVideoQuestion.count({ where: { jobOfferId } });
    const displayOrder = parsed.data.displayOrder ?? count;

    const question = await prisma.asyncVideoQuestion.create({
      data: {
        jobOfferId,
        questionText: parsed.data.questionText.trim(),
        displayOrder,
        maxDurationSeconds: parsed.data.maxDurationSeconds ?? null,
      },
    });
    return NextResponse.json(question);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création. Réessayez." }, { status: 500 });
  }
}
