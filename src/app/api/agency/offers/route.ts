import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAgency } from "@/lib/auth-utils";

/**
 * GET /api/agency/offers
 * List job offers open to agencies for the logged-in agency's company (published, openToAgencies = true).
 */
export async function GET() {
  try {
    const { agency } = await requireAgency();

    const offers = await prisma.jobOffer.findMany({
      where: {
        companyId: agency.companyId,
        status: "published",
        openToAgencies: true,
      },
      orderBy: { publishedAt: "desc" },
      select: {
        id: true,
        title: true,
        location: true,
        employmentType: true,
        workMode: true,
        city: true,
        publishedAt: true,
        company: { select: { companyName: true } },
      },
    });

    return NextResponse.json({
      offers: offers.map((o) => ({
        id: o.id,
        title: o.title,
        location: o.location ?? o.city,
        employmentType: o.employmentType,
        workMode: o.workMode,
        publishedAt: o.publishedAt?.toISOString() ?? null,
        companyName: o.company?.companyName ?? null,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des offres. Réessayez." }, { status: 500 });
  }
}
