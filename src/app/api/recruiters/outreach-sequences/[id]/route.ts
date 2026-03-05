import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  jobOfferId: z.string().cuid().optional().nullable(),
});

/**
 * GET /api/recruiters/outreach-sequences/[id]
 * Get one sequence with steps and recipient count.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id, recruiterId: profile.id },
      include: {
        steps: { orderBy: { stepOrder: "asc" } },
        _count: { select: { recipients: true } },
        jobOffer: { select: { id: true, title: true, company: { select: { companyName: true } } } },
      },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    return NextResponse.json({
      id: seq.id,
      name: seq.name,
      jobOfferId: seq.jobOfferId,
      jobOffer: seq.jobOffer
        ? { id: seq.jobOffer.id, title: seq.jobOffer.title, companyName: seq.jobOffer.company?.companyName ?? null }
        : null,
      createdAt: seq.createdAt.toISOString(),
      updatedAt: seq.updatedAt.toISOString(),
      steps: seq.steps.map((st) => ({
        id: st.id,
        stepOrder: st.stepOrder,
        delayDays: st.delayDays,
        subject: st.subject,
        body: st.body,
      })),
      recipientCount: seq._count.recipients,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/outreach-sequences/[id]
 * Update sequence name or jobOfferId.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    if (parsed.data.jobOfferId !== undefined && parsed.data.jobOfferId) {
      const offer = await prisma.jobOffer.findFirst({
        where: { id: parsed.data.jobOfferId, recruiterId: profile.id },
      });
      if (!offer) return NextResponse.json({ error: "Job offer not found" }, { status: 404 });
    }
    const data: { name?: string; jobOfferId?: string | null } = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
    if (parsed.data.jobOfferId !== undefined) data.jobOfferId = parsed.data.jobOfferId;
    const updated = await prisma.outreachSequence.update({
      where: { id },
      data,
      include: { _count: { select: { recipients: true, steps: true } }, jobOffer: { select: { id: true, title: true, company: { select: { companyName: true } } } } },
    });
    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      jobOfferId: updated.jobOfferId,
      jobOffer: updated.jobOffer
        ? { id: updated.jobOffer.id, title: updated.jobOffer.title, companyName: updated.jobOffer.company?.companyName ?? null }
        : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      stepCount: updated._count.steps,
      recipientCount: updated._count.recipients,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/outreach-sequences/[id]
 * Delete sequence, steps, recipients, and events.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    await prisma.outreachSequence.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
