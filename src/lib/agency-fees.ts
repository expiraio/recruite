import { prisma } from "@/lib/prisma";

/**
 * Find the applicable agency contract: first for (agencyId, jobOfferId), else for (agencyId, companyId) with jobOfferId null.
 * Compute fee amount: percentage of salary (from offer) or fixed amountCents.
 * Creates AgencyFee when application is hired and has agencyId.
 */
export async function createAgencyFeeIfHired(params: {
  applicationId: string;
  agencyId: string;
  jobOfferId: string;
  companyId: string | null;
}): Promise<{ created: boolean; feeId?: string }> {
  const { applicationId, agencyId, jobOfferId, companyId } = params;
  if (!companyId) return { created: false };

  const existing = await prisma.agencyFee.findUnique({
    where: { applicationId },
  });
  if (existing) return { created: false };

  const contract = await prisma.agencyContract.findFirst({
    where: {
      agencyId,
      companyId,
      OR: [{ jobOfferId }, { jobOfferId: null }],
    },
    orderBy: { jobOfferId: "desc" }, // prefer offer-specific over default (null last in asc, first in desc)
  });
  if (!contract) return { created: false };

  const offer = await prisma.jobOffer.findUnique({
    where: { id: jobOfferId },
    select: { salaryMin: true, salaryMax: true },
  });
  let amountCents: number;
  if (contract.feeType === "fixed" && contract.amountCents != null) {
    amountCents = contract.amountCents;
  } else if (contract.feeType === "percentage" && contract.percentageValue != null && offer) {
    const salaryK = (offer.salaryMin != null && offer.salaryMax != null)
      ? (offer.salaryMin + offer.salaryMax) / 2
      : offer.salaryMin ?? offer.salaryMax ?? 35;
    const salaryEuros = salaryK * 1000;
    amountCents = Math.round(salaryEuros * contract.percentageValue); // 20% of 50k€ = 10k€ = 1_000_000 cents
  } else {
    return { created: false };
  }

  const fee = await prisma.agencyFee.create({
    data: {
      applicationId,
      agencyId,
      amountCents,
      status: "pending",
    },
  });
  return { created: true, feeId: fee.id };
}
