import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/analytics/salary-insights
 * Anonymized salary distribution from candidate expectedSalaryMin/Max (active profiles only).
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    if (role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const profiles = await prisma.candidateProfile.findMany({
      where: {
        status: "active",
        OR: [
          { expectedSalaryMin: { not: null } },
          { expectedSalaryMax: { not: null } },
        ],
      },
      select: { expectedSalaryMin: true, expectedSalaryMax: true },
    });

    const minSalaries = profiles.map((p) => p.expectedSalaryMin).filter((v): v is number => v != null);
    const maxSalaries = profiles.map((p) => p.expectedSalaryMax).filter((v): v is number => v != null);
    const allSalaries = [...minSalaries, ...maxSalaries].filter((v) => v > 0);

    const sorted = [...allSalaries].sort((a, b) => a - b);
    const count = sorted.length;
    const median = count > 0 ? sorted[Math.floor(count / 2)]! : null;
    const p25 = count > 0 ? sorted[Math.floor(count * 0.25)]! : null;
    const p75 = count > 0 ? sorted[Math.floor(count * 0.75)]! : null;
    const avg = count > 0 ? Math.round(sorted.reduce((a, b) => a + b, 0) / count) : null;

    const BUCKETS = [0, 30_000, 40_000, 50_000, 60_000, 75_000, 100_000, 150_000, 200_000];
    const distribution: { range: string; count: number }[] = [];
    for (let i = 0; i < BUCKETS.length - 1; i++) {
      const low = BUCKETS[i]!;
      const high = BUCKETS[i + 1]!;
      const n = allSalaries.filter((s) => s >= low && s < high).length;
      distribution.push({ range: `${low / 1000}k–${high / 1000}k €`, count: n });
    }
    const over = allSalaries.filter((s) => s >= BUCKETS[BUCKETS.length - 1]!).length;
    if (over > 0) distribution.push({ range: `≥ ${BUCKETS[BUCKETS.length - 1]! / 1000}k €`, count: over });

    return NextResponse.json({
      sampleSize: count,
      percentiles: { p25, median, p75 },
      average: avg,
      distribution,
    });
  } catch (e) {
    console.error("Salary insights error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
