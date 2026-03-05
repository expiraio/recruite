import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const RATINGS = ["strong_yes", "yes", "no", "strong_no"] as const;
const putSchema = z.object({
  evaluations: z.array(z.object({
    criterionId: z.string(),
    rating: z.enum(RATINGS),
    comment: z.string().max(2000).optional(),
  })),
});

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/scorecard
 * Get criteria for the offer and evaluations for this application.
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
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const [criteria, evaluations] = await Promise.all([
      prisma.scorecardCriterion.findMany({
        where: { jobOfferId },
        orderBy: { displayOrder: "asc" },
      }),
      prisma.scorecardEvaluation.findMany({
        where: { applicationId },
      }),
    ]);

    return NextResponse.json({ criteria, evaluations });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * PUT /api/recruiters/job-offers/[id]/applications/[applicationId]/scorecard
 * Upsert scorecard evaluations (one per criterion).
 */
export async function PUT(
  request: Request,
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
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = putSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

    const criteria = await prisma.scorecardCriterion.findMany({
      where: { jobOfferId },
      select: { id: true },
    });
    const criterionIds = new Set(criteria.map((c) => c.id));
    const now = new Date();

    for (const ev of parsed.data.evaluations) {
      if (!criterionIds.has(ev.criterionId)) continue;
      await prisma.scorecardEvaluation.upsert({
        where: {
          applicationId_criterionId: { applicationId, criterionId: ev.criterionId },
        },
        create: {
          applicationId,
          criterionId: ev.criterionId,
          evaluatorUserId: profile.userId,
          rating: ev.rating,
          comment: ev.comment?.trim() ?? null,
          updatedAt: now,
        },
        update: {
          rating: ev.rating,
          comment: ev.comment?.trim() ?? null,
          updatedAt: now,
        },
      });
    }

    const evaluations = await prisma.scorecardEvaluation.findMany({
      where: { applicationId },
    });
    return NextResponse.json({ evaluations });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
