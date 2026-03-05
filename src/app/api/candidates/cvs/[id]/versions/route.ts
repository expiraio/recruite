import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/** GET /api/candidates/cvs/[id]/versions — List version snapshots for a CV document. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const doc = await prisma.cvDocument.findFirst({
      where: { id, candidateId: profile.id },
      select: { id: true },
    });
    if (!doc) return NextResponse.json({ error: "CV introuvable." }, { status: 404 });

    const versions = await prisma.cvVersion.findMany({
      where: { cvDocumentId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, createdAt: true, snapshot: true },
    });

    return NextResponse.json(versions);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Get CV versions error:", e);
    return NextResponse.json({ error: "Impossible de charger l'historique." }, { status: 500 });
  }
}
