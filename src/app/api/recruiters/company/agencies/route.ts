import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(255),
  contactEmail: z.string().email().max(255).optional().nullable(),
  contactPhone: z.string().max(64).optional().nullable(),
});

/**
 * GET /api/recruiters/company/agencies
 * List agencies for the current recruiter's company.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ agencies: [] });
    }
    const agencies = await prisma.agency.findMany({
      where: { companyId: profile.companyId },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ agencies });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des agences. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/company/agencies
 * Create an agency for the company.
 */
export async function POST(request: NextRequest) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const agency = await prisma.agency.create({
      data: {
        companyId: profile.companyId,
        name: parsed.data.name,
        contactEmail: parsed.data.contactEmail ?? null,
        contactPhone: parsed.data.contactPhone ?? null,
      },
    });
    return NextResponse.json(agency);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création de l'agence. Réessayez." }, { status: 500 });
  }
}
