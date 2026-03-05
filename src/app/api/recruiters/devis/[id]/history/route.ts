import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/devis/[id]/history
 * Returns audit log entries for this devis.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const devis = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
      select: { id: true },
    });
    if (!devis) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
    const logs = await prisma.devisAuditLog.findMany({
      where: { devisId: id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json(logs);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}
