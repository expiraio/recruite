import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const postSchema = z.object({
  slotId: z.string().min(1),
});

/**
 * POST /api/candidates/applications/[applicationId]/book-slot
 * Book an interview from an available slot. Creates Interview and links the slot.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { applicationId } = await params;

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "slotId requis", details: parsed.error.flatten() }, { status: 400 });
    }
    const { slotId } = parsed.data;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, candidateId: profile.id },
      include: { jobOffer: { select: { recruiterId: true, title: true } } },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable" }, { status: 404 });

    const slot = await prisma.interviewSlot.findFirst({
      where: {
        id: slotId,
        jobOfferId: app.jobOfferId,
        recruiterProfileId: app.jobOffer.recruiterId,
        interviewId: null,
        startAt: { gte: new Date() },
      },
    });
    if (!slot) {
      return NextResponse.json(
        { error: "Ce créneau n'est plus disponible. Choisissez-en un autre." },
        { status: 400 }
      );
    }

    const durationMinutes = Math.round((slot.endAt.getTime() - slot.startAt.getTime()) / (60 * 1000));

    const interview = await prisma.$transaction(async (tx) => {
      const created = await tx.interview.create({
        data: {
          applicationId: app.id,
          candidateProfileId: profile.id,
          recruiterProfileId: app.jobOffer.recruiterId,
          scheduledAt: slot.startAt,
          endAt: slot.endAt,
          durationMinutes,
          title: `Entretien — ${app.jobOffer.title}`,
          status: "scheduled",
        },
        select: {
          id: true,
          scheduledAt: true,
          endAt: true,
          durationMinutes: true,
          title: true,
          status: true,
        },
      });
      await tx.interviewSlot.update({
        where: { id: slotId },
        data: { interviewId: created.id },
      });
      return created;
    });

    return NextResponse.json({
      interview: {
        id: interview.id,
        scheduledAt: interview.scheduledAt.toISOString(),
        endAt: interview.endAt.toISOString(),
        durationMinutes: interview.durationMinutes,
        title: interview.title,
        status: interview.status,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la réservation du créneau. Réessayez." }, { status: 500 });
  }
}
