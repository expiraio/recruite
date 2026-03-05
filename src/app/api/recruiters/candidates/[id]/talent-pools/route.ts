import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/candidates/[id]/talent-pools
 * Returns the list of current recruiter's talent pools that contain this candidate.
 * Used by candidate profile "Add to vivier" to show which pools already have the candidate.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;
    const members = await prisma.talentPoolMember.findMany({
      where: {
        candidateId,
        pool: { recruiterId: profile.id },
      },
      include: { pool: { select: { id: true, name: true } } },
    });
    return NextResponse.json({
      poolIds: members.map((m) => m.pool.id),
      pools: members.map((m) => ({ id: m.pool.id, name: m.pool.name })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
