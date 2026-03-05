import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/job-offers/[id]
 * Get a single published job offer (public/candidate view).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id, status: "published" },
      include: {
        company: { select: { id: true, companyName: true, companyWebsite: true, description: true, logoUrl: true } },
        recruiter: { select: { firstName: true, lastName: true } },
        teamMembers: { orderBy: { displayOrder: "asc" } },
        preHireMissions: { where: { status: "open" }, orderBy: { deadline: "asc" } },
      },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });
    return NextResponse.json(offer);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'offre. Réessayez." }, { status: 500 });
  }
}
