import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/talent-pools/[id]/members/[candidateId]
 * Remove a candidate from the pool.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; candidateId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: poolId, candidateId } = await params;
    const pool = await prisma.talentPool.findFirst({
      where: { id: poolId, recruiterId: profile.id },
    });
    if (!pool) return NextResponse.json({ error: "Vivier introuvable." }, { status: 404 });
    const member = await prisma.talentPoolMember.findUnique({
      where: { poolId_candidateId: { poolId, candidateId } },
    });
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });
    await prisma.talentPoolMember.delete({
      where: { id: member.id },
    });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
