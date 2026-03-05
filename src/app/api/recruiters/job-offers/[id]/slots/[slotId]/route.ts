import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/job-offers/[id]/slots/[slotId]
 * Delete an interview slot. Only if not yet booked (interviewId is null).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; slotId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, slotId } = await params;

    const slot = await prisma.interviewSlot.findFirst({
      where: {
        id: slotId,
        jobOfferId,
        recruiterProfileId: profile.id,
      },
    });
    if (!slot) return NextResponse.json({ error: "Créneau introuvable." }, { status: 404 });
    if (slot.interviewId) {
      return NextResponse.json(
        { error: "Ce créneau est déjà réservé, impossible de le supprimer." },
        { status: 400 }
      );
    }

    await prisma.interviewSlot.delete({ where: { id: slotId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression du créneau. Réessayez." }, { status: 500 });
  }
}
