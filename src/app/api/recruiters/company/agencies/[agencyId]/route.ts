import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  contactEmail: z.string().email().max(255).optional().nullable(),
  contactPhone: z.string().max(64).optional().nullable(),
});

/**
 * GET /api/recruiters/company/agencies/[agencyId]
 * Get one agency (must belong to current recruiter's company).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ agencyId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const { agencyId } = await params;
    const agency = await prisma.agency.findFirst({
      where: { id: agencyId, companyId: profile.companyId },
    });
    if (!agency) return NextResponse.json({ error: "Agence introuvable" }, { status: 404 });
    return NextResponse.json(agency);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'agence. Réessayez." }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/company/agencies/[agencyId]
 * Update an agency (must belong to current recruiter's company).
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ agencyId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const { agencyId } = await params;
    const agency = await prisma.agency.findFirst({
      where: { id: agencyId, companyId: profile.companyId },
    });
    if (!agency) return NextResponse.json({ error: "Agence introuvable" }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const updated = await prisma.agency.update({
      where: { id: agencyId },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.contactEmail !== undefined && { contactEmail: parsed.data.contactEmail }),
        ...(parsed.data.contactPhone !== undefined && { contactPhone: parsed.data.contactPhone }),
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour de l'agence. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/company/agencies/[agencyId]
 * Delete an agency (must belong to current recruiter's company). Applications keep agencyId but agency is removed (SetNull).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ agencyId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const { agencyId } = await params;
    const agency = await prisma.agency.findFirst({
      where: { id: agencyId, companyId: profile.companyId },
    });
    if (!agency) return NextResponse.json({ error: "Agence introuvable" }, { status: 404 });
    await prisma.agency.delete({ where: { id: agencyId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression de l'agence. Réessayez." }, { status: 500 });
  }
}
