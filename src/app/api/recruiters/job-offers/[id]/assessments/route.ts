import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(["technical", "case_study", "personality"]),
  displayOrder: z.number().int().min(0).optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/assessments
 * List assessments for this offer.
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

    const list = await prisma.assessment.findMany({
      where: { jobOfferId },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    });

    return NextResponse.json(
      list.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        displayOrder: a.displayOrder,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/assessments
 * Create an assessment.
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

    const assessment = await prisma.assessment.create({
      data: {
        jobOfferId,
        name: parsed.data.name.trim(),
        type: parsed.data.type,
        displayOrder: parsed.data.displayOrder ?? 0,
      },
    });

    return NextResponse.json({
      id: assessment.id,
      name: assessment.name,
      type: assessment.type,
      displayOrder: assessment.displayOrder,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
