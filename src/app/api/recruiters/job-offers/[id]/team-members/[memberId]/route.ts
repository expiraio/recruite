import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * PATCH /api/recruiters/job-offers/[id]/team-members/[memberId]
 * UPDATE / DELETE team member (recruiter's offer only).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, memberId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const member = await prisma.teamMember.findFirst({
      where: { id: memberId, jobOfferId },
    });
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const data: { name?: string; role?: string; bio?: string | null; photoUrl?: string | null; isManager?: boolean; displayOrder?: number } = {};
    if (typeof body.name === "string") data.name = body.name.trim();
    if (typeof body.role === "string") data.role = body.role.trim();
    if ("bio" in body) data.bio = body.bio?.trim() || null;
    if ("photoUrl" in body) data.photoUrl = body.photoUrl?.trim() || null;
    if (typeof body.isManager === "boolean") data.isManager = body.isManager;
    if (typeof body.displayOrder === "number") data.displayOrder = body.displayOrder;

    const updated = await prisma.teamMember.update({
      where: { id: memberId },
      data,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, memberId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    await prisma.teamMember.deleteMany({
      where: { id: memberId, jobOfferId },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
