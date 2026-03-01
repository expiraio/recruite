"use server";

import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

export async function getOfferForEdit(offerId: string) {
  const { profile } = await requireRecruiter();
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, recruiterId: profile.id },
    include: {
      company: { select: { companyName: true } },
      _count: { select: { applications: true } },
    },
  });
  return offer;
}
