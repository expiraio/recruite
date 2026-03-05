import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/salaries/heatmap
 * Public. Returns aggregated salary ranges by jobTitle, location, seniority for the Salary Truth heatmap.
 * Query: jobTitle?, location?, seniority? (filters), limit (default 50).
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const jobTitle = url?.searchParams.get("jobTitle")?.trim() ?? null;
    const location = url?.searchParams.get("location")?.trim() ?? null;
    const seniority = url?.searchParams.get("seniority")?.trim() ?? null;
    const limit = Math.min(100, Math.max(1, parseInt(url?.searchParams.get("limit") ?? "50", 10) || 50));

    const where: { jobTitle?: string; location?: string; seniority?: string } = {};
    if (jobTitle) where.jobTitle = jobTitle;
    if (location) where.location = location;
    if (seniority) where.seniority = seniority;

    const rows = await prisma.salaryContribution.groupBy({
      by: ["jobTitle", "location", "seniority"],
      where: Object.keys(where).length ? where : undefined,
      _avg: { salaryMin: true, salaryMax: true },
      _min: { salaryMin: true },
      _max: { salaryMax: true },
      _count: { jobTitle: true },
      orderBy: { _count: { jobTitle: "desc" } },
      take: limit,
    });

    const buckets = rows.map((r) => ({
      jobTitle: r.jobTitle,
      location: r.location,
      seniority: r.seniority,
      avgMin: r._avg.salaryMin != null ? Math.round(r._avg.salaryMin) : null,
      avgMax: r._avg.salaryMax != null ? Math.round(r._avg.salaryMax) : null,
      min: r._min.salaryMin ?? null,
      max: r._max.salaryMax ?? null,
      count: r._count.jobTitle,
    }));

    return NextResponse.json({ buckets });
  } catch (e) {
    console.error("Salaries heatmap error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des données. Réessayez." }, { status: 500 });
  }
}
