import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/missions/[missionId]/submissions
 * List all submissions for a pre-hire mission (recruiter only).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; missionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, missionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const mission = await prisma.preHireMission.findFirst({
      where: { id: missionId, jobOfferId },
      select: { id: true, title: true, rewardCents: true },
    });
    if (!mission) return NextResponse.json({ error: "Mission not found" }, { status: 404 });

    const submissions = await prisma.preHireSubmission.findMany({
      where: { missionId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        content: true,
        status: true,
        recruiterFeedback: true,
        paidAt: true,
        createdAt: true,
        candidate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
          },
        },
      },
    });

    return NextResponse.json({
      mission: { id: mission.id, title: mission.title, rewardCents: mission.rewardCents },
      submissions: submissions.map((s) => ({
        id: s.id,
        content: s.content,
        status: s.status,
        recruiterFeedback: s.recruiterFeedback,
        paidAt: s.paidAt,
        createdAt: s.createdAt,
        candidate: s.candidate,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
