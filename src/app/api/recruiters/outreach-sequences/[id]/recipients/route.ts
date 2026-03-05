import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  candidateId: z.string().cuid(),
});

/**
 * GET /api/recruiters/outreach-sequences/[id]/recipients
 * List recipients for the sequence with candidate summary and event counts.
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
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    const recipients = await prisma.outreachRecipient.findMany({
      where: { sequenceId },
      orderBy: { createdAt: "desc" },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        _count: { select: { events: true } },
      },
    });
    return NextResponse.json(
      recipients.map((r) => ({
        id: r.id,
        candidateId: r.candidateId,
        candidate: {
          id: r.candidate.id,
          firstName: r.candidate.firstName,
          lastName: r.candidate.lastName,
          email: r.candidate.user?.email ?? null,
        },
        status: r.status,
        currentStepIndex: r.currentStepIndex,
        nextStepAt: r.nextStepAt?.toISOString() ?? null,
        lastSentAt: r.lastSentAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        eventCount: r._count.events,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/outreach-sequences/[id]/recipients
 * Add a candidate to the sequence. Body: { candidateId }.
 * Sets nextStepAt to now (step 0) or now + first step's delayDays.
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
      include: { steps: { orderBy: { stepOrder: "asc" }, take: 1 } },
    });
    if (!seq) return NextResponse.json({ error: "Séquence d'outreach introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const candidateId = parsed.data.candidateId;
    const candidate = await prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      select: { id: true },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    const existing = await prisma.outreachRecipient.findUnique({
      where: { sequenceId_candidateId: { sequenceId, candidateId } },
    });
    if (existing) return NextResponse.json({ error: "Candidate already in this sequence" }, { status: 409 });
    const firstStep = seq.steps[0];
    const now = new Date();
    let nextStepAt: Date | null = now;
    if (firstStep && firstStep.delayDays > 0) {
      nextStepAt = new Date(now);
      nextStepAt.setDate(nextStepAt.getDate() + firstStep.delayDays);
    }
    const recipient = await prisma.outreachRecipient.create({
      data: {
        sequenceId,
        candidateId,
        status: "active",
        currentStepIndex: 0,
        nextStepAt,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        _count: { select: { events: true } },
      },
    });
    return NextResponse.json({
      id: recipient.id,
      candidateId: recipient.candidateId,
      candidate: {
        id: recipient.candidate.id,
        firstName: recipient.candidate.firstName,
        lastName: recipient.candidate.lastName,
        email: recipient.candidate.user?.email ?? null,
      },
      status: recipient.status,
      currentStepIndex: recipient.currentStepIndex,
      nextStepAt: recipient.nextStepAt?.toISOString() ?? null,
      lastSentAt: recipient.lastSentAt?.toISOString() ?? null,
      createdAt: recipient.createdAt.toISOString(),
      eventCount: recipient._count.events,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
