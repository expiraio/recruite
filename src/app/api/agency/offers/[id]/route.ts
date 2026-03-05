import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAgency } from "@/lib/auth-utils";

/**
 * GET /api/agency/offers/[id]
 * Get one job offer brief (for agency to view and submit candidates). Only offers open to agency's company.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { agency } = await requireAgency();
    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: {
        id,
        companyId: agency.companyId,
        status: "published",
        openToAgencies: true,
      },
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        city: true,
        employmentType: true,
        workMode: true,
        seniority: true,
        skillsKeywords: true,
        company: { select: { companyName: true } },
        screeningQuestions: true,
        agencyBrief: true,
        agencyBriefDeadline: true,
      },
    });

    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const screeningQuestions = Array.isArray(offer.screeningQuestions)
      ? (offer.screeningQuestions as Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }>)
      : null;

    return NextResponse.json({
      id: offer.id,
      title: offer.title,
      description: offer.description,
      location: offer.location ?? offer.city,
      employmentType: offer.employmentType,
      workMode: offer.workMode,
      seniority: offer.seniority,
      skillsKeywords: offer.skillsKeywords,
      companyName: offer.company?.companyName ?? null,
      screeningQuestions,
      agencyBrief: offer.agencyBrief ?? null,
      agencyBriefDeadline: offer.agencyBriefDeadline ? offer.agencyBriefDeadline.toISOString().slice(0, 10) : null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'offre. Réessayez." }, { status: 500 });
  }
}
