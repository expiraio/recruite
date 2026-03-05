import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  approverRecruiterIds: z.array(z.string().cuid()).min(1).max(20),
  bodyHtml: z.string().min(1).optional(),
});

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/submit-for-approval
 * Submit the offer letter for approval. Letter must be draft. Creates approval steps and notifies first approver.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      include: { company: { select: { id: true } } },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });
    if (!offer.companyId) {
      return NextResponse.json(
        { error: "L'offre doit être rattachée à une entreprise pour demander une approbation" },
        { status: 400 }
      );
    }

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
    });
    if (!letter) return NextResponse.json({ error: "Aucune lettre d'offre" }, { status: 404 });
    if (letter.status !== "draft") {
      return NextResponse.json(
        { error: "Seules les lettres en brouillon peuvent être soumises pour approbation" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "approverRecruiterIds requis (liste non vide)" }, { status: 400 });
    }
    const { approverRecruiterIds, bodyHtml } = parsed.data;
    if (approverRecruiterIds.includes(profile.id)) {
      return NextResponse.json({ error: "Vous ne pouvez pas vous ajouter comme approbateur" }, { status: 400 });
    }

    const companyRecruiters = await prisma.recruiterProfile.findMany({
      where: { id: { in: approverRecruiterIds }, companyId: offer.companyId },
      select: { id: true },
    });
    if (companyRecruiters.length !== approverRecruiterIds.length) {
      return NextResponse.json({ error: "Tous les approbateurs doivent appartenir à votre entreprise" }, { status: 400 });
    }

    const approval = await prisma.$transaction(async (tx) => {
      const a = await tx.offerLetterApproval.create({
        data: {
          offerLetterId: letter.id,
          status: "pending_approval",
          submittedByRecruiterId: profile.id,
          steps: {
            create: approverRecruiterIds.map((recruiterId, index) => ({
              stepOrder: index,
              approverRecruiterId: recruiterId,
              status: "pending",
            })),
          },
        },
        include: {
          submittedBy: { select: { id: true, firstName: true, lastName: true } },
          steps: {
            orderBy: { stepOrder: "asc" },
            include: { approver: { select: { id: true, firstName: true, lastName: true } } },
          },
        },
      });
      await tx.offerLetter.update({
        where: { id: letter.id },
        data: {
          status: "pending_approval",
          currentApprovalId: a.id,
          ...(bodyHtml != null && { bodyHtml }),
        },
      });
      return a;
    });

    const firstStep = approval.steps[0];
    if (firstStep) {
      const approverProfile = await prisma.recruiterProfile.findUnique({
        where: { id: firstStep.approver.id },
        select: { userId: true },
      });
      if (approverProfile?.userId) {
        const app = await prisma.jobApplication.findUnique({
          where: { id: applicationId },
          include: { jobOffer: { select: { title: true } } },
        });
        await prisma.notification.create({
          data: {
            userId: approverProfile.userId,
            type: "offer_letter_approval_request",
            title: "Demande d'approbation de lettre d'offre",
            body: `${profile.firstName} ${profile.lastName} a soumis une lettre d'offre pour le poste « ${app?.jobOffer?.title ?? "Offre" } » pour approbation.`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: applicationId,
          },
        });
      }
    }

    return NextResponse.json({
      approval: {
        id: approval.id,
        status: approval.status,
        submittedAt: approval.submittedAt,
        submittedBy: approval.submittedBy,
        steps: approval.steps.map((s) => ({
          id: s.id,
          stepOrder: s.stepOrder,
          approver: s.approver,
          status: s.status,
          commentedAt: s.commentedAt,
          comment: s.comment,
        })),
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
