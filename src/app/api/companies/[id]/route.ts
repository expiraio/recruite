import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/companies/[id]
 * Company detail with published job offers.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const company = await prisma.recruiterCompany.findFirst({
      where: { id },
      select: {
        id: true,
        companyName: true,
        companyWebsite: true,
        industry: true,
        companySize: true,
        headquarters: true,
        specializations: true,
        address: true,
        description: true,
        logoUrl: true,
        coverImageUrl: true,
        createdAt: true,
      },
    });
    if (!company) return NextResponse.json({ error: "Entreprise introuvable." }, { status: 404 });

    const offers = await prisma.jobOffer.findMany({
      where: { companyId: id, status: "published" },
      orderBy: { publishedAt: "desc" },
      select: {
        id: true,
        title: true,
        location: true,
        employmentType: true,
        seniority: true,
        publishedAt: true,
      },
    });

    return NextResponse.json({ ...company, offers });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'entreprise. Réessayez." }, { status: 500 });
  }
}
