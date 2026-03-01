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
      select: { status: true, requestedAt: true },
    });

    if (!conn) return NextResponse.json({ status: "none" });
    return NextResponse.json({ status: conn.status, requestedAt: conn.requestedAt });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
