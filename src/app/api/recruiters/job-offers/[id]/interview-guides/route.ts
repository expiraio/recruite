import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(200),
  displayOrder: z.number().int().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/interview-guides
 * List interview guides for this offer (with questions and optional criterion name).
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

    const guides = await prisma.interviewGuide.findMany({
      where: { jobOfferId },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      include: {
        questions: {
          orderBy: { displayOrder: "asc" },
          include: { criterion: { select: { id: true, name: true } } },
        },
      },
    });

    return NextResponse.json(
      guides.map((g) => ({
        id: g.id,
        name: g.name,
        displayOrder: g.displayOrder,
        createdAt: g.createdAt.toISOString(),
        questions: g.questions.map((q) => ({
          id: q.id,
          questionText: q.questionText,
          criterionId: q.criterionId,
          criterionName: q.criterion?.name ?? null,
          starHint: q.starHint,
          displayOrder: q.displayOrder,
        })),
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/interview-guides
 * Create an interview guide.
 */
export async function POST(
  request: Request,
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
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const guide = await prisma.interviewGuide.create({
      data: {
        jobOfferId,
        name: parsed.data.name.trim(),
        displayOrder: parsed.data.displayOrder ?? 0,
      },
    });

    return NextResponse.json({
      id: guide.id,
      name: guide.name,
      displayOrder: guide.displayOrder,
      createdAt: guide.createdAt.toISOString(),
      questions: [],
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
