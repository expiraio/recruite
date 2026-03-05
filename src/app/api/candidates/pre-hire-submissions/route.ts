import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/pre-hire-submissions
 * List all Pre-Hire submissions for the current candidate (for dashboard "Mes mini-missions").
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();

    const submissions = await prisma.preHireSubmission.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        paidAt: true,
        createdAt: true,
        recruiterFeedback: true,
        mission: {
          select: {
            id: true,
            title: true,
            rewardCents: true,
            deadline: true,
            jobOfferId: true,
            jobOffer: {
              select: { id: true, title: true },
            },
          },
        },
      },
    });

    const list = submissions.map((s) => ({
      id: s.id,
      status: s.status,
      paidAt: s.paidAt?.toISOString() ?? null,
      createdAt: s.createdAt.toISOString(),
      recruiterFeedback: s.recruiterFeedback,
      mission: {
        id: s.mission.id,
        title: s.mission.title,
        rewardCents: s.mission.rewardCents,
        deadline: s.mission.deadline.toISOString().slice(0, 10),
        jobOfferId: s.mission.jobOfferId,
      },
      jobOffer: s.mission.jobOffer,
    }));

    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
