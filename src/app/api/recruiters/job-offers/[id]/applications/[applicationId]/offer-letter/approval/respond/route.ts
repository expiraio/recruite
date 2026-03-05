import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { sendOfferLetterToCandidate } from "@/lib/offer-letter-send";

const bodySchema = z.object({
  stepId: z.string().cuid(),
  approved: z.boolean(),
  comment: z.string().max(2000).optional(),
});

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/approval/respond
 * Approve or reject the current step. On last approve: send letter to candidate and notify submitter.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "stepId et approved requis" }, { status: 400 });
    }
    const { stepId, approved, comment } = parsed.data;

    const step = await prisma.offerLetterApprovalStep.findFirst({
      where: { id: stepId, approverRecruiterId: profile.id },
      include: {
        approval: {
          include: {
            offerLetter: {
              select: { id: true, applicationId: true, bodyHtml: true },
              include: {
                application: {
                  include: {
                    jobOffer: { select: { id: true, title: true } },
                    candidate: { select: { firstName: true, lastName: true } },
                  },
                },
              },
            },
            submittedBy: { select: { userId: true, firstName: true, lastName: true } },
            steps: { orderBy: { stepOrder: "asc" }, include: { approver: { select: { userId: true } } } },
          },
        },
      },
    });
    if (!step || step.approval.offerLetter.applicationId !== applicationId) {
      return NextResponse.json({ error: "Étape d'approbation ou lettre d'offre introuvable." }, { status: 404 });
    }
    const letter = step.approval.offerLetter;
    const app = letter.application;
    if (app.jobOffer.id !== jobOfferId) {
      return NextResponse.json({ error: "Étape d'approbation ou lettre d'offre introuvable." }, { status: 404 });
    }
    if (step.status !== "pending") {
      return NextResponse.json({ error: "Cette étape a déjà été traitée" }, { status: 400 });
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.offerLetterApprovalStep.update({
        where: { id: stepId },
        data: { status: approved ? "approved" : "rejected", commentedAt: now, comment: comment ?? null },
      });

      if (approved) {
        const nextStep = step.approval.steps.find((s) => s.stepOrder === step.stepOrder + 1);
        if (nextStep) {
          await tx.notification.create({
            data: {
              userId: nextStep.approver.userId,
              type: "offer_letter_approval_request",
              title: "Demande d'approbation de lettre d'offre",
              body: `Une lettre d'offre pour le poste « ${app.jobOffer.title} » vous attend pour approbation (étape ${nextStep.stepOrder + 1}).`,
              link: `/dashboard/offers/${jobOfferId}`,
              relatedId: applicationId,
            },
          });
        } else {
          await tx.offerLetterApproval.update({
            where: { id: step.approval.id },
            data: { status: "approved" },
          });
          await tx.offerLetter.update({
            where: { id: letter.id },
            data: { currentApprovalId: null },
          });
          // Send letter (token, email) is done below after transaction
        }
      } else {
        await tx.offerLetterApproval.update({
          where: { id: step.approval.id },
          data: { status: "rejected" },
        });
        await tx.offerLetter.update({
          where: { id: letter.id },
          data: { status: "draft", currentApprovalId: null },
        });
        await tx.notification.create({
          data: {
            userId: step.approval.submittedBy.userId,
            type: "offer_letter_approval_rejected",
            title: "Lettre d'offre refusée",
            body: `La lettre d'offre pour le poste « ${app.jobOffer.title} » a été refusée lors de l'approbation.${comment ? ` Commentaire : ${comment}` : ""}`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: applicationId,
          },
        });
      }
    });

    if (approved) {
      const isLastStep = step.stepOrder === step.approval.steps.length - 1;
      if (isLastStep) {
        const baseUrl =
          process.env.NEXT_PUBLIC_APP_URL ||
          (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
          (typeof request.url === "string" ? new URL(request.url).origin : "");
        await sendOfferLetterToCandidate(letter.id, baseUrl, { bodyHtml: letter.bodyHtml });
        await prisma.notification.create({
          data: {
            userId: step.approval.submittedBy.userId,
            type: "offer_letter_sent",
            title: "Lettre d'offre envoyée",
            body: `La lettre d'offre pour ${app.candidate.firstName} ${app.candidate.lastName} (poste « ${app.jobOffer.title} ») a été approuvée et envoyée au candidat.`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: applicationId,
          },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
