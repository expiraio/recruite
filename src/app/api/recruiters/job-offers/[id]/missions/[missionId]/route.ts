import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * PATCH /api/recruiters/job-offers/[id]/missions/[missionId]
 * Update status (open/closed). DELETE to remove (draft only or force).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; missionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, missionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const mission = await prisma.preHireMission.findFirst({
      where: { id: missionId, jobOfferId },
    });
    if (!mission) return NextResponse.json({ error: "Mission not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const status = body.status === "closed" || body.status === "open" ? body.status : undefined;
    if (!status) return NextResponse.json({ error: "status required (open|closed)" }, { status: 400 });

    const updated = await prisma.preHireMission.update({
      where: { id: missionId },
      data: { status },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; missionId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, missionId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    await prisma.preHireMission.deleteMany({
      where: { id: missionId, jobOfferId },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
