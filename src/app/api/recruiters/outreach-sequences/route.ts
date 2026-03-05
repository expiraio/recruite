import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(200),
  jobOfferId: z.string().cuid().optional().nullable(),
});

/**
 * GET /api/recruiters/outreach-sequences
 * List outreach sequences for the current recruiter.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const sequences = await prisma.outreachSequence.findMany({
      where: { recruiterId: profile.id },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { recipients: true, steps: true } },
        jobOffer: { select: { id: true, title: true, company: { select: { companyName: true } } } },
      },
    });
    return NextResponse.json(
      sequences.map((s) => ({
        id: s.id,
        name: s.name,
        jobOfferId: s.jobOfferId,
        jobOffer: s.jobOffer
          ? { id: s.jobOffer.id, title: s.jobOffer.title, companyName: s.jobOffer.company?.companyName ?? null }
          : null,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
        stepCount: s._count.steps,
        recipientCount: s._count.recipients,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/outreach-sequences
 * Create an outreach sequence. Body: { name, jobOfferId? }.
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const { name, jobOfferId } = parsed.data;
    if (jobOfferId) {
      const offer = await prisma.jobOffer.findFirst({
        where: { id: jobOfferId, recruiterId: profile.id },
      });
      if (!offer) return NextResponse.json({ error: "Job offer not found" }, { status: 404 });
    }
    const seq = await prisma.outreachSequence.create({
      data: {
        recruiterId: profile.id,
        name: name.trim(),
        jobOfferId: jobOfferId ?? undefined,
      },
      include: { _count: { select: { recipients: true, steps: true } }, jobOffer: { select: { id: true, title: true, company: { select: { companyName: true } } } } },
    });
    return NextResponse.json({
      id: seq.id,
      name: seq.name,
      jobOfferId: seq.jobOfferId,
      jobOffer: seq.jobOffer
        ? { id: seq.jobOffer.id, title: seq.jobOffer.title, companyName: seq.jobOffer.company?.companyName ?? null }
        : null,
      createdAt: seq.createdAt.toISOString(),
      updatedAt: seq.updatedAt.toISOString(),
      stepCount: seq._count.steps,
      recipientCount: seq._count.recipients,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
