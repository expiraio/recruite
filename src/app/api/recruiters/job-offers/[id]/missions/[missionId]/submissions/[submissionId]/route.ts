import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  recruiterFeedback: z.string().max(5000).nullable().optional(),
  status: z.enum(["submitted", "reviewed", "paid"]).optional(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/missions/[missionId]/submissions/[submissionId]
 * Update recruiter feedback or status on a pre-hire submission.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; missionId: string; submissionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, missionId, submissionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const mission = await prisma.preHireMission.findFirst({
      where: { id: missionId, jobOfferId },
    });
    if (!mission) return NextResponse.json({ error: "Mission introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues?.[0]?.message ?? "Données invalides." },
        { status: 400 }
      );
    }

    const submission = await prisma.preHireSubmission.findFirst({
      where: { id: submissionId, missionId },
    });
    if (!submission) return NextResponse.json({ error: "Rendu introuvable." }, { status: 404 });

    const data: { recruiterFeedback?: string | null; status?: string; paidAt?: Date | null } = {};
    if (parsed.data.recruiterFeedback !== undefined) data.recruiterFeedback = parsed.data.recruiterFeedback;
    if (parsed.data.status !== undefined) {
      data.status = parsed.data.status;
      if (parsed.data.status === "paid" && !submission.paidAt) {
        data.paidAt = new Date();
      }
    }

    const updated = await prisma.preHireSubmission.update({
      where: { id: submissionId },
      data,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour. Réessayez." }, { status: 500 });
  }
}
