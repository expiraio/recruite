/**
 * Server-side salary benchmark for Salary Truth.
 * Used on the offer detail page to show "X % sous le marché".
 */
import { prisma } from "@/lib/prisma";

export type SalaryBenchmark = {
  avgMin: number;
  avgMax: number;
  count: number;
};

const MIN_CONTRIBUTIONS = 2;

/**
 * Returns the aggregated market salary for a given jobTitle, location, seniority.
 * Normalizes inputs (trim, fallback seniority). Returns null if no data or too few contributions.
 */
export async function getSalaryBenchmark(
  jobTitle: string | null,
  location: string | null,
  seniority: string | null
): Promise<SalaryBenchmark | null> {
  const title = jobTitle?.trim();
  const loc = location?.trim();
  const sen = seniority?.trim() || "mid_senior";
  if (!title) return null;

  const where: { jobTitle: string; location?: string; seniority?: string } = { jobTitle: title };
  if (loc) where.location = loc;
  where.seniority = sen;

  const rows = await prisma.salaryContribution.groupBy({
    by: ["jobTitle", "location", "seniority"],
    where,
    _avg: { salaryMin: true, salaryMax: true },
    _count: { jobTitle: true },
    take: 1,
  });

  const r = rows[0];
  if (!r || r._count.jobTitle < MIN_CONTRIBUTIONS) return null;
  const avgMin = r._avg.salaryMin != null ? Math.round(r._avg.salaryMin) : null;
  const avgMax = r._avg.salaryMax != null ? Math.round(r._avg.salaryMax) : null;
  if (avgMin == null || avgMax == null) return null;

  return { avgMin, avgMax, count: r._count.jobTitle };
}

/**
 * Computes how the offer salary compares to the market (percentage).
 * offerMid = (salaryMin + salaryMax) / 2, marketMid = (avgMin + avgMax) / 2.
 * Returns: negative = under market, positive = above market, ~0 = in range.
 */
export function getSalaryVsMarketPct(
  offerSalaryMin: number,
  offerSalaryMax: number,
  marketAvgMin: number,
  marketAvgMax: number
): number {
  const offerMid = (offerSalaryMin + offerSalaryMax) / 2;
  const marketMid = (marketAvgMin + marketAvgMax) / 2;
  if (marketMid <= 0) return 0;
  return Math.round(((offerMid - marketMid) / marketMid) * 100);
}
