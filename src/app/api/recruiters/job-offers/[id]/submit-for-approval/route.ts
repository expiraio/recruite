import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  approverRecruiterIds: z.array(z.string().cuid()).min(1).max(20),
});

/**
 * POST /api/recruiters/job-offers/[id]/submit-for-approval
 * Submit the offer for approval. Creates an approval request and notifies the first approver.
 * Offer must be draft and belong to the recruiter.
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
    if (offer.status !== "draft") {
      return NextResponse.json({ error: "Seules les offres en brouillon peuvent être soumises pour approbation" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "approverRecruiterIds requis (liste non vide)" }, { status: 400 });
    }

    const { approverRecruiterIds } = parsed.data;
    if (approverRecruiterIds.includes(profile.id)) {
      return NextResponse.json({ error: "Vous ne pouvez pas vous ajouter comme approbateur" }, { status: 400 });
    }

    const companyRecruiters = await prisma.recruiterProfile.findMany({
      where: { id: { in: approverRecruiterIds }, companyId: offer.companyId ?? undefined },
      select: { id: true },
    });
    if (companyRecruiters.length !== approverRecruiterIds.length) {
      return NextResponse.json({ error: "Tous les approbateurs doivent appartenir à votre entreprise" }, { status: 400 });
    }

    const approval = await prisma.$transaction(async (tx) => {
      const a = await tx.jobOfferApproval.create({
        data: {
          jobOfferId,
          status: "pending_approval",
          submittedByRecruiterId: profile.id,
          steps: {
            create: approverRecruiterIds.map((recruiterId, index) => ({
              stepOrder: index,
              approverRecruiterId: recruiterId,
              status: index === 0 ? "pending" : "pending",
            })),
          },
        },
        include: {
          submittedBy: { select: { id: true, firstName: true, lastName: true } },
          steps: {
            orderBy: { stepOrder: "asc" },
            include: {
              approver: { select: { id: true, firstName: true, lastName: true } },
            },
          },
        },
      });
      await tx.jobOffer.update({
        where: { id: jobOfferId },
        data: { currentApprovalId: a.id },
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
        await prisma.notification.create({
          data: {
            userId: approverProfile.userId,
            type: "offer_approval_request",
            title: "Demande d'approbation d'offre",
            body: `${profile.firstName} ${profile.lastName} a soumis l'offre « ${offer.title} » pour approbation.`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: jobOfferId,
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
