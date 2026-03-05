import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * DELETE /api/recruiters/outreach-sequences/[id]/recipients/[recipientId]
 * Remove a recipient from the sequence (stops further steps from being sent).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; recipientId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: sequenceId, recipientId } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id: sequenceId, recruiterId: profile.id },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    const recipient = await prisma.outreachRecipient.findFirst({
      where: { id: recipientId, sequenceId },
    });
    if (!recipient) return NextResponse.json({ error: "Destinataire introuvable." }, { status: 404 });
    await prisma.outreachRecipient.delete({ where: { id: recipientId } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
