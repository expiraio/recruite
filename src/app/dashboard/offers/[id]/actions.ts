"use server";

import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

export async function getOfferForEdit(offerId: string) {
  const { profile } = await requireRecruiter();
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId },
    include: {
      company: { select: { companyName: true } },
      _count: { select: { applications: true } },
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
  if (!offer) return { offer: null, pendingApprovalStepId: null as string | null };
  const isOwner = offer.recruiterId === profile.id;
  const pendingStep = offer.currentApproval?.steps.find(
    (s) => s.approverRecruiterId === profile.id && s.status === "pending"
  );
  const isPendingApprover = !!pendingStep;
  if (!isOwner && !isPendingApprover) return { offer: null, pendingApprovalStepId: null };
  return {
    offer,
    pendingApprovalStepId: pendingStep?.id ?? null,
  };
}
