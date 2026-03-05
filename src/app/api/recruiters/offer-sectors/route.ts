import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/offer-sectors
 * Returns sectors (company industry) with offer counts for the current recruiter.
 * Used to display "Offres par secteur" and refine candidate search by sector.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();

    const offers = await prisma.jobOffer.findMany({
      where: { recruiterId: profile.id },
      select: { companyId: true, company: { select: { industry: true } } },
    });

    const byIndustry: Record<string, number> = {};
    for (const o of offers) {
      const industry = o.company?.industry?.trim() || "Sans secteur";
      byIndustry[industry] = (byIndustry[industry] ?? 0) + 1;
    }

    const sectors = Object.entries(byIndustry)
      .map(([industry, count]) => ({ industry, count }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({ sectors });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des secteurs. Réessayez." }, { status: 500 });
  }
}
