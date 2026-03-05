import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/scorecard-criteria
 * List scorecard criteria for this offer.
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

    const criteria = await prisma.scorecardCriterion.findMany({
      where: { jobOfferId },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json(criteria);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/scorecard-criteria
 * Add a scorecard criterion.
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
    if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

    const maxOrder = await prisma.scorecardCriterion.aggregate({
      where: { jobOfferId },
      _max: { displayOrder: true },
    });
    const displayOrder = parsed.data.displayOrder ?? (maxOrder._max.displayOrder ?? 0) + 1;

    const criterion = await prisma.scorecardCriterion.create({
      data: {
        jobOfferId,
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() ?? null,
        displayOrder,
      },
    });
    return NextResponse.json(criterion);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
