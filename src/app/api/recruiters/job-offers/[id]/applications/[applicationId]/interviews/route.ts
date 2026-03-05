import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  scheduledAt: z.string().min(1),
  durationMinutes: z.number().int().min(5).max(480).default(45),
  title: z.string().min(1).max(200).default("Entretien"),
  meetingUrl: z.union([z.string().url().max(2000), z.literal("")]).optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/interviews
 * List interviews linked to this application (or same candidate+recruiter for this offer).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobOfferId },
      select: { id: true, candidateId: true },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const interviews = await prisma.interview.findMany({
      where: {
        OR: [
          { applicationId },
          {
            candidateProfileId: app.candidateId,
            recruiterProfileId: profile.id,
            applicationId: null,
          },
        ],
      },
      orderBy: { scheduledAt: "asc" },
      select: {
        id: true,
        applicationId: true,
        scheduledAt: true,
        endAt: true,
        durationMinutes: true,
        title: true,
        meetingUrl: true,
        status: true,
        createdAt: true,
        recruiterFeedbackToCandidate: true,
        candidateFeedbackSentAt: true,
      },
    });

    return NextResponse.json(
      interviews.map((i) => ({
        ...i,
        scheduledAt: i.scheduledAt.toISOString(),
        endAt: i.endAt.toISOString(),
        createdAt: i.createdAt.toISOString(),
        candidateFeedbackSentAt: i.candidateFeedbackSentAt?.toISOString() ?? null,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la planification de l'entretien. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/interviews
 * Schedule an interview for this application.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const userId = (profile as { userId?: string }).userId;
    const { id: jobOfferId, applicationId } = await params;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobOfferId },
      include: { jobOffer: { select: { recruiterId: true } } },
    });
    if (!app || app.jobOffer.recruiterId !== profile.id) {
      return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const scheduledAt = new Date(parsed.data.scheduledAt);
    if (isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "scheduledAt invalide." }, { status: 400 });
    }
    const durationMinutes = parsed.data.durationMinutes;
    const endAt = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);
    const meetingUrl = parsed.data.meetingUrl?.trim() || undefined;

    const interview = await prisma.interview.create({
      data: {
        applicationId,
        candidateProfileId: app.candidateId,
        recruiterProfileId: profile.id,
        scheduledAt,
        endAt,
        durationMinutes,
        title: parsed.data.title.trim(),
        meetingUrl,
        status: "scheduled",
        createdByUserId: userId ?? undefined,
      },
    });

    return NextResponse.json({
      id: interview.id,
      applicationId: interview.applicationId,
      scheduledAt: interview.scheduledAt.toISOString(),
      endAt: interview.endAt.toISOString(),
      durationMinutes: interview.durationMinutes,
      title: interview.title,
      meetingUrl: interview.meetingUrl,
      status: interview.status,
      createdAt: interview.createdAt.toISOString(),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la planification de l'entretien. Réessayez." }, { status: 500 });
  }
}
