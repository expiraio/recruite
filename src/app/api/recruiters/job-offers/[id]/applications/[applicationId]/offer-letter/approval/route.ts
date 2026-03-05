import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/approval
 * Get current approval request for this offer letter. Allowed for offer owner or any approver.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId },
      select: { id: true, recruiterId: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId, application: { jobOfferId } },
      include: {
        currentApproval: {
          include: {
            submittedBy: { select: { id: true, firstName: true, lastName: true } },
            steps: {
              orderBy: { stepOrder: "asc" },
              include: { approver: { select: { id: true, firstName: true, lastName: true } } },
            },
          },
        },
      },
    });
    if (!letter || !letter.currentApproval) {
      return NextResponse.json({ approval: null });
    }

    const approval = letter.currentApproval;
    const isApprover = approval.steps.some((s) => s.approver.id === profile.id);
    if (!isApprover) {
      const offerOwner = await prisma.jobOffer.findFirst({
        where: { id: jobOfferId },
        select: { recruiterId: true },
      });
      if (offerOwner?.recruiterId !== profile.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
