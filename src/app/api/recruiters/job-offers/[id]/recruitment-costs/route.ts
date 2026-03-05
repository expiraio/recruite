import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  amountCents: z.number().int().min(1),
  type: z.enum(["board", "agency", "internal"]),
  source: z.string().max(200).optional(),
  note: z.string().max(2000).optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/recruitment-costs
 * List recruitment costs for this offer.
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

    const costs = await prisma.recruitmentCost.findMany({
      where: { jobOfferId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(costs);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/recruitment-costs
 * Add a recruitment cost (for cost-per-hire tracking).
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
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }

    const cost = await prisma.recruitmentCost.create({
      data: {
        jobOfferId,
        amountCents: parsed.data.amountCents,
        type: parsed.data.type,
        source: parsed.data.source?.trim() || undefined,
        note: parsed.data.note?.trim() || undefined,
      },
    });

    return NextResponse.json(cost);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
