import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  recruiterFeedbackToCandidate: z.string().max(10000).nullable(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/applications/[applicationId]/interviews/[interviewId]
 * Update interview (e.g. recruiter feedback to candidate text).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string; interviewId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId, interviewId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const interview = await prisma.interview.findFirst({
      where: {
        id: interviewId,
        applicationId,
        application: { jobOfferId },
      },
    });
    if (!interview) return NextResponse.json({ error: "Interview not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        recruiterFeedbackToCandidate: parsed.data.recruiterFeedbackToCandidate ?? undefined,
      },
    });

    return NextResponse.json({
      id: updated.id,
      recruiterFeedbackToCandidate: updated.recruiterFeedbackToCandidate,
      candidateFeedbackSentAt: updated.candidateFeedbackSentAt?.toISOString() ?? null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour de l'entretien. Réessayez." }, { status: 500 });
  }
}
