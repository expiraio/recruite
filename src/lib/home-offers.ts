import { prisma } from "@/lib/prisma";

const HOME_OFFERS_LIMIT = 6;

/**
 * Fetch recent published offers for homepage "Dernières offres" section.
 * Prefers scout offers, then by publishedAt desc.
 */
export async function getRecentOffersForHome() {
  const offers = await prisma.jobOffer.findMany({
    where: { status: "published" },
    orderBy: [{ scout: "desc" }, { publishedAt: "desc" }],
    take: HOME_OFFERS_LIMIT,
    select: {
      id: true,
      title: true,
      city: true,
      location: true,
      employmentType: true,
      publishedAt: true,
      scout: true,
      company: { select: { id: true, companyName: true } },
    },
  });
  return offers;
}
