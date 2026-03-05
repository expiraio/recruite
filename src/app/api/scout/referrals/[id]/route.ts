import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

/**
 * GET /api/scout/referrals/[id]
 * Get one referral (only if current user is the scout).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const referral = await prisma.talentReferral.findFirst({
      where: { id, scoutId: userId },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, currentTitle: true, profileCompleteness: true } },
        jobOffer: { select: { id: true, title: true, status: true, location: true } },
        bounty: { select: { id: true, title: true, rewardCents: true, escrowStatus: true, deadline: true } },
      },
    });
    if (!referral) return NextResponse.json({ error: "Recommandation introuvable." }, { status: 404 });
    return NextResponse.json(referral);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
