import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

/**
 * GET /api/scout/dashboard
 * Scout dashboard: profile stats, recent referrals, open bounties.
 */
export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [scoutProfile, referrals, openBounties, earnedThisMonthResult] = await Promise.all([
      prisma.scoutProfile.findUnique({
        where: { userId },
      }),
      prisma.talentReferral.findMany({
        where: { scoutId: userId },
        orderBy: { createdAt: "desc" },
        take: 15,
        include: {
          candidate: { select: { firstName: true, lastName: true, currentTitle: true } },
          jobOffer: { select: { title: true } },
          bounty: { select: { title: true, rewardCents: true } },
        },
      }),
      prisma.bounty.findMany({
        where: { escrowStatus: "locked" },
        orderBy: { deadline: "asc" },
        take: 20,
        include: {
          jobOffer: { select: { title: true, location: true } },
          recruiter: { select: { user: { select: { email: true } } } },
        },
      }),
      // Gains ce mois : somme des micro-gains des références mises à jour ce mois
      (async () => {
        const now = new Date();
        const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const refs = await prisma.talentReferral.findMany({
          where: { scoutId: userId, updatedAt: { gte: startOfMonth } },
          select: {
            microSubmittedCents: true,
            microInterviewCents: true,
            microFinalCents: true,
          },
        });
        return refs.reduce(
          (sum, r) => sum + r.microSubmittedCents + r.microInterviewCents + r.microFinalCents,
          0
        );
      })(),
    ]);

    const level = scoutProfile?.level ?? "debutant";
    const successfulPlacements = scoutProfile?.successfulPlacements ?? 0;
    const totalEarnedCents = scoutProfile?.totalEarnedCents ?? 0;
    const networkEarnedCents = scoutProfile?.networkEarnedCents ?? 0;

    return NextResponse.json({
      scout: {
        level,
        successfulPlacements,
        totalEarnedCents,
        networkEarnedCents,
        earnedThisMonthCents: earnedThisMonthResult,
      },
      referrals,
      openBounties,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du tableau de bord. Réessayez." }, { status: 500 });
  }
}
