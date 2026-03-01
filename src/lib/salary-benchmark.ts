import { prisma } from "@/lib/prisma";

export type SalaryBenchmark = {
  avgMin: number;
  avgMax: number;
  count: number;
  /** When offer salary is below market midpoint, approximate % below (rounded). */
  belowMarketPercent?: number;
  /** When offer salary is above market, approximate % above (optional). */
  aboveMarketPercent?: number;
};

/**
 * Get salary benchmark for a job title + location + seniority from SalaryContribution aggregates.
 * Returns null if no data. Optionally computes belowMarketPercent when offerSalaryMid is provided.
 */
export async function getSalaryBenchmark(
  jobTitle: string,
  location: string | null,
  seniority: string | null,
  offerSalaryMid?: number | null
): Promise<SalaryBenchmark | null> {
  if (!jobTitle?.trim()) return null;
  const where: { jobTitle: string; location?: string; seniority?: string } = {
    jobTitle: jobTitle.trim(),
  };
  if (location?.trim()) where.location = location.trim();
  if (seniority?.trim()) where.seniority = seniority.trim();

  const rows = await prisma.salaryContribution.groupBy({
    by: ["jobTitle", "location", "seniority"],
    where,
    _avg: { salaryMin: true, salaryMax: true },
    _count: { jobTitle: true },
  });

  const r = rows[0];
  if (!r || r._count.jobTitle < 2) return null; // need at least 2 contributions for a signal
  const avgMin = r._avg.salaryMin != null ? Math.round(r._avg.salaryMin) : null;
  const avgMax = r._avg.salaryMax != null ? Math.round(r._avg.salaryMax) : null;
  if (avgMin == null || avgMax == null) return null;

  const benchmark: SalaryBenchmark = {
    avgMin,
    avgMax,
    count: r._count.jobTitle,
  };

  if (offerSalaryMid != null && offerSalaryMid > 0) {
    const marketMid = (avgMin + avgMax) / 2;
    const diff = marketMid - offerSalaryMid;
    if (diff > 0) {
      benchmark.belowMarketPercent = Math.round((diff / marketMid) * 100);
    } else if (diff < 0) {
      benchmark.aboveMarketPercent = Math.round(((-diff) / marketMid) * 100);
    }
  }

  return benchmark;
}
