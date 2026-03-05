import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/company/dei-goals/[id]
 * Delete a DEI goal (must belong to current recruiter's company).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const { id } = await params;
    const goal = await prisma.dEIGoal.findFirst({
      where: { id, companyId: profile.companyId },
    });
    if (!goal) return NextResponse.json({ error: "Objectif introuvable" }, { status: 404 });
    await prisma.dEIGoal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
