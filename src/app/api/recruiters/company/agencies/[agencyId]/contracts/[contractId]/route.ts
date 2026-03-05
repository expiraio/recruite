import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/company/agencies/[agencyId]/contracts/[contractId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ agencyId: string; contractId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { agencyId, contractId } = await params;
    if (!profile.companyId) return NextResponse.json({ error: "Aucune entreprise associée." }, { status: 400 });

    const contract = await prisma.agencyContract.findFirst({
      where: { id: contractId, agencyId, companyId: profile.companyId },
    });
    if (!contract) return NextResponse.json({ error: "Contrat introuvable." }, { status: 404 });

    await prisma.agencyContract.delete({ where: { id: contractId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression. Réessayez." }, { status: 500 });
  }
}
