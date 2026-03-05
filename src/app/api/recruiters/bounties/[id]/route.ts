import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/bounties/[id]
 * Get one bounty (recruiter's own).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const bounty = await prisma.bounty.findFirst({
      where: { id, recruiterId: profile.id },
      include: {
        jobOffer: { select: { id: true, title: true, status: true, location: true } },
        talentReferrals: {
          include: {
            candidate: { select: { id: true, firstName: true, lastName: true, currentTitle: true } },
          },
        },
      },
    });
    if (!bounty) return NextResponse.json({ error: "Prime introuvable." }, { status: 404 });
    return NextResponse.json(bounty);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
