import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  stepId: z.string().cuid(),
  approved: z.boolean(),
  comment: z.string().max(2000).optional(),
});

/**
 * POST /api/recruiters/job-offers/[id]/approval/respond
 * Approve or reject the current step. Callable by the step's approver only.
 * On approve: notify next approver or set approval approved and notify submitter.
 * On reject: set approval rejected and notify submitter.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "stepId et approved requis" }, { status: 400 });
    }
    const { stepId, approved, comment } = parsed.data;

    const step = await prisma.jobOfferApprovalStep.findFirst({
      where: { id: stepId, approverRecruiterId: profile.id },
      include: {
        approval: {
          include: {
            jobOffer: { select: { id: true, title: true, recruiterId: true } },
            submittedBy: { select: { userId: true, firstName: true, lastName: true } },
            steps: { orderBy: { stepOrder: "asc" }, include: { approver: { select: { userId: true } } } },
          },
        },
      },
    });
    if (!step || step.approval.jobOffer.id !== jobOfferId) {
      return NextResponse.json({ error: "Demande d'approbation ou étape introuvable." }, { status: 404 });
    }
    if (step.status !== "pending") {
      return NextResponse.json({ error: "Cette étape a déjà été traitée" }, { status: 400 });
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.jobOfferApprovalStep.update({
        where: { id: stepId },
        data: { status: approved ? "approved" : "rejected", commentedAt: now, comment: comment ?? null },
      });

      if (approved) {
        const nextStep = step.approval.steps.find((s) => s.stepOrder === step.stepOrder + 1);
        if (nextStep) {
          await tx.notification.create({
            data: {
              userId: nextStep.approver.userId,
              type: "offer_approval_request",
              title: "Demande d'approbation d'offre",
              body: `L'offre « ${step.approval.jobOffer.title} » vous attend pour approbation (étape ${nextStep.stepOrder + 1}).`,
              link: `/dashboard/offers/${jobOfferId}`,
              relatedId: jobOfferId,
            },
          });
        } else {
          await tx.jobOfferApproval.update({
            where: { id: step.approval.id },
            data: { status: "approved" },
          });
          await tx.notification.create({
            data: {
              userId: step.approval.submittedBy.userId,
              type: "offer_approval_approved",
              title: "Offre approuvée",
              body: `L'offre « ${step.approval.jobOffer.title} » a été approuvée par tous les validateurs. Vous pouvez la publier.`,
              link: `/dashboard/offers/${jobOfferId}`,
              relatedId: jobOfferId,
            },
          });
        }
      } else {
        await tx.jobOfferApproval.update({
          where: { id: step.approval.id },
          data: { status: "rejected" },
        });
        await tx.jobOffer.update({
          where: { id: jobOfferId },
          data: { currentApprovalId: null },
        });
        await tx.notification.create({
          data: {
            userId: step.approval.submittedBy.userId,
            type: "offer_approval_rejected",
            title: "Offre refusée",
            body: `L'offre « ${step.approval.jobOffer.title} » a été refusée lors de l'approbation.${comment ? ` Commentaire : ${comment}` : ""}`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: jobOfferId,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
