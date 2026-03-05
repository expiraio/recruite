import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  done: z.boolean().optional(),
  role: z.string().min(1).max(80).optional(),
  label: z.string().min(1).max(500).optional(),
});

/**
 * PATCH /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/checklist/[itemId]
 * Toggle done or update role/label.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string; itemId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId, itemId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
    });
    if (!letter) return NextResponse.json({ error: "No offer letter" }, { status: 404 });

    const item = await prisma.onboardingChecklistItem.findFirst({
      where: { id: itemId, offerLetterId: letter.id },
    });
    if (!item) return NextResponse.json({ error: "Élément de checklist introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const updated = await prisma.onboardingChecklistItem.update({
      where: { id: itemId },
      data: {
        ...(parsed.data.done !== undefined && { done: parsed.data.done }),
        ...(parsed.data.role !== undefined && { role: parsed.data.role.trim() }),
        ...(parsed.data.label !== undefined && { label: parsed.data.label.trim() }),
      },
    });

    return NextResponse.json({
      item: {
        id: updated.id,
        role: updated.role,
        label: updated.label,
        done: updated.done,
        displayOrder: updated.displayOrder,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/checklist/[itemId]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string; itemId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId, itemId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
    });
    if (!letter) return NextResponse.json({ error: "No offer letter" }, { status: 404 });

    const item = await prisma.onboardingChecklistItem.findFirst({
      where: { id: itemId, offerLetterId: letter.id },
    });
    if (!item) return NextResponse.json({ error: "Élément de checklist introuvable." }, { status: 404 });

    await prisma.onboardingChecklistItem.delete({ where: { id: itemId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
