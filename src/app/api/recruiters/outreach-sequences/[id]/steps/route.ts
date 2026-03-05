import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  stepOrder: z.number().int().min(0),
  delayDays: z.number().int().min(0),
  subject: z.string().min(1).max(500),
  body: z.string().min(1).max(50000),
});

/**
 * GET /api/recruiters/outreach-sequences/[id]/steps
 * List steps for the sequence (ordered by stepOrder).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: sequenceId } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id: sequenceId, recruiterId: profile.id },
      include: { steps: { orderBy: { stepOrder: "asc" } } },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    return NextResponse.json(
      seq.steps.map((st) => ({
        id: st.id,
        stepOrder: st.stepOrder,
        delayDays: st.delayDays,
        subject: st.subject,
        body: st.body,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/outreach-sequences/[id]/steps
 * Add a step. Body: { stepOrder, delayDays, subject, body }.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: sequenceId } = await params;
    const seq = await prisma.outreachSequence.findFirst({
      where: { id: sequenceId, recruiterId: profile.id },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const step = await prisma.outreachStep.create({
      data: {
        sequenceId,
        stepOrder: parsed.data.stepOrder,
        delayDays: parsed.data.delayDays,
        subject: parsed.data.subject.trim(),
        body: parsed.data.body.trim(),
      },
    });
    return NextResponse.json({
      id: step.id,
      stepOrder: step.stepOrder,
      delayDays: step.delayDays,
      subject: step.subject,
      body: step.body,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
