import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const updateSchema = z.object({
  companyName: z.string().min(1).max(255).optional(),
  companyWebsite: z.string().max(500).nullable().optional(),
  industry: z.string().max(255).nullable().optional(),
  companySize: z.string().max(100).nullable().optional(),
  headquarters: z.string().max(500).nullable().optional(),
  specializations: z.string().max(2000).nullable().optional(),
  address: z.string().max(500).nullable().optional(),
  description: z.string().max(10000).nullable().optional(),
  coverImageUrl: z.string().max(2000).nullable().optional(),
  glassdoorUrl: z
    .union([z.string().url().max(2000), z.literal("")])
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  reviewsWidgetUrl: z
    .union([z.string().url().max(2000), z.literal("")])
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
});

/**
 * GET /api/recruiters/company
 * Returns the current recruiter's company.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 404 });
    }
    const company = await prisma.recruiterCompany.findFirst({
      where: { id: profile.companyId },
      include: {
        jobOffers: {
          select: {
            id: true,
            title: true,
            location: true,
            employmentType: true,
            seniority: true,
            publishedAt: true,
            status: true,
          },
          orderBy: { publishedAt: "desc" },
        },
      },
    });
    if (!company) return NextResponse.json({ error: "Entreprise introuvable" }, { status: 404 });
    return NextResponse.json(company);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/company
 * Update the current recruiter's company.
 */
export async function PATCH(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const company = await prisma.recruiterCompany.findFirst({
      where: { id: profile.companyId },
    });
    if (!company) return NextResponse.json({ error: "Entreprise introuvable" }, { status: 404 });

    const updated = await prisma.recruiterCompany.update({
      where: { id: profile.companyId },
      data: {
        ...(parsed.data.companyName != null && { companyName: parsed.data.companyName }),
        ...(parsed.data.companyWebsite !== undefined && { companyWebsite: parsed.data.companyWebsite }),
        ...(parsed.data.industry !== undefined && { industry: parsed.data.industry }),
        ...(parsed.data.companySize !== undefined && { companySize: parsed.data.companySize }),
        ...(parsed.data.headquarters !== undefined && { headquarters: parsed.data.headquarters }),
        ...(parsed.data.specializations !== undefined && { specializations: parsed.data.specializations }),
        ...(parsed.data.address !== undefined && { address: parsed.data.address }),
        ...(parsed.data.description !== undefined && { description: parsed.data.description }),
        ...(parsed.data.coverImageUrl !== undefined && { coverImageUrl: parsed.data.coverImageUrl }),
        ...(parsed.data.glassdoorUrl !== undefined && { glassdoorUrl: parsed.data.glassdoorUrl }),
        ...(parsed.data.reviewsWidgetUrl !== undefined && { reviewsWidgetUrl: parsed.data.reviewsWidgetUrl }),
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
