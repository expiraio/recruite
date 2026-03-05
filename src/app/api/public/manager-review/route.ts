import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  teamMemberId: z.string().min(1, "teamMemberId requis"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).nullable().optional(),
  isAnonymous: z.boolean().optional().default(true),
});

/**
 * POST /api/public/manager-review
 * Soumettre un avis sur un manager (ex. ancien collaborateur). Public, pas d'auth.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues?.[0]?.message ?? "Données invalides.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { teamMemberId, rating, comment, isAnonymous } = parsed.data;

    const teamMember = await prisma.teamMember.findFirst({
      where: { id: teamMemberId },
      include: { jobOffer: { select: { status: true } } },
    });
    if (!teamMember || teamMember.jobOffer.status !== "published") {
      return NextResponse.json({ error: "Manager ou offre introuvable." }, { status: 404 });
    }

    await prisma.managerReview.create({
      data: {
        teamMemberId,
        rating,
        comment: comment?.trim() || null,
        isAnonymous: !!isAnonymous,
      },
    });

    return NextResponse.json({ ok: true, message: "Avis enregistré. Merci !" });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement de l'avis. Réessayez." },
      { status: 500 }
    );
  }
}
