import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { runPipelineAutomationsForStage } from "@/lib/pipeline-automations";
import { notifyRecruitersOnHire } from "@/lib/hire-notifications";
import { createAgencyFeeIfHired } from "@/lib/agency-fees";

const bodySchema = z.object({
  applicationIds: z.array(z.string().cuid()).min(1).max(500),
  pipelineStage: z.string().min(1).max(80),
});

export { bodySchema };

/**
 * POST /api/recruiters/job-offers/[id]/applications/bulk
 * Update pipeline stage for multiple applications. Sends candidate email per application.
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
      include: { company: { select: { companyName: true } } },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides : applicationIds (tableau, max 500) et pipelineStage requis." },
        { status: 400 }
      );
    }

    const { applicationIds, pipelineStage } = parsed.data;

    const applications = await prisma.jobApplication.findMany({
      where: { id: { in: applicationIds }, jobOfferId },
      select: { id: true, candidateId: true, pipelineStage: true, interestExpressedAt: true, hiredAt: true, agencyId: true },
    });

    const interestExpressedAt = ["shortlisted", "interview"].includes(pipelineStage) ? new Date() : undefined;

    await prisma.$transaction(async (tx) => {
      for (const app of applications) {
        const data: { pipelineStage: string; pipelineStageEnteredAt: Date; interestExpressedAt?: Date; hiredAt?: Date } = {
          pipelineStage,
          pipelineStageEnteredAt: new Date(),
        };
        if (interestExpressedAt && !app.interestExpressedAt) {
          data.interestExpressedAt = interestExpressedAt;
        }
        if (pipelineStage === "hired" && app.hiredAt == null) data.hiredAt = new Date();

        await tx.jobApplication.update({
          where: { id: app.id },
          data,
        });
      }
    });

    let updated = applications.length;

    for (const app of applications) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: app.candidateId },
        select: {
          firstName: true,
          lastName: true,
          phone: true,
          user: { select: { email: true } },
        },
      });
      if (candidate) {
        await runPipelineAutomationsForStage({
          jobOfferId,
          newStage: pipelineStage,
          offer: { title: offer.title, companyName: offer.company?.companyName },
          candidate: {
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            email: candidate.user?.email ?? null,
            phone: candidate.phone ?? null,
          },
        });
      }
      if (pipelineStage === "hired" && app.hiredAt == null) {
        const candidateName = [candidate?.firstName, candidate?.lastName].filter(Boolean).join(" ").trim() || "Le candidat";
        await notifyRecruitersOnHire({
          jobOfferId,
          applicationId: app.id,
          companyId: offer.companyId ?? null,
          offerOwnerRecruiterId: profile.id,
          candidateName,
          jobTitle: offer.title,
        });
        if (app.agencyId) {
          await createAgencyFeeIfHired({
            applicationId: app.id,
            agencyId: app.agencyId,
            jobOfferId,
            companyId: offer.companyId ?? null,
          });
        }
      }
    }

    return NextResponse.json({ updated });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour en masse. Réessayez ou sélectionnez moins de candidatures." },
      { status: 500 }
    );
  }
}
