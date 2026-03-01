import { prisma } from "@/lib/prisma";

export type SimilarOfferItem = {
  id: string;
  title: string;
  location: string | null;
  company: { id: string; companyName: string; logoUrl: string | null } | null;
};

/**
 * Returns up to `limit` published job offers similar to the given one:
 * - First: other offers from the same company (excluding current offer)
 * - Then: recent published offers from other companies to fill up to limit
 */
export async function getSimilarOffers(
  currentOfferId: string,
  companyId: string | null,
  limit: number = 4
): Promise<SimilarOfferItem[]> {
  const excludeIds = [currentOfferId];
  const result: SimilarOfferItem[] = [];

  if (companyId) {
    const sameCompany = await prisma.jobOffer.findMany({
      where: {
        id: { notIn: excludeIds },
        companyId,
        status: "published",
      },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        location: true,
        company: { select: { id: true, companyName: true, logoUrl: true } },
      },
    });
    for (const o of sameCompany) {
      result.push(o);
      excludeIds.push(o.id);
    }
  }

  if (result.length < limit) {
    const others = await prisma.jobOffer.findMany({
      where: {
        id: { notIn: excludeIds },
        status: "published",
      },
      orderBy: { publishedAt: "desc" },
      take: limit - result.length,
      select: {
        id: true,
        title: true,
        location: true,
        company: { select: { id: true, companyName: true, logoUrl: true } },
      },
    });
    result.push(...others);
  }

  return result;
}
