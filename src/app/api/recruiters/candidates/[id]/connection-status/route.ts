import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/candidates/[id]/connection-status
 * Returns connection status with this candidate: none | pending | accepted | declined
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;

    const conn = await prisma.recruiterConnection.findUnique({
      where: {
        recruiterId_candidateId: { recruiterId: profile.id, candidateId },
      },
      select: { status: true, requestedAt: true, candidate: { select: { userId: true } } },
    });

    if (!conn) return NextResponse.json({ status: "none" });
    const payload: { status: string; requestedAt?: Date; candidateUserId?: string } = {
      status: conn.status,
      requestedAt: conn.requestedAt ?? undefined,
    };
    if (conn.status === "accepted" && conn.candidate?.userId) {
      payload.candidateUserId = conn.candidate.userId;
    }
    return NextResponse.json(payload);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du statut. Réessayez." }, { status: 500 });
  }
}
