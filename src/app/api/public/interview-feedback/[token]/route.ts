import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const RATINGS = ["strong_yes", "yes", "no", "strong_no"] as const;
const postSchema = z.object({
  evaluations: z.array(
    z.object({
      criterionId: z.string(),
      rating: z.enum(RATINGS),
      comment: z.string().max(2000).optional(),
    })
  ),
});

/**
 * GET /api/public/interview-feedback/[token]
 * Load candidate summary, interview guide, scorecard criteria for the feedback form (no auth).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });

    const feedbackToken = await prisma.interviewFeedbackToken.findUnique({
      where: { token },
      include: {
        interview: {
          include: {
            application: {
              select: {
                id: true,
                pipelineStage: true,
                jobOffer: {
                  select: {
                    id: true,
                    title: true,
                    company: { select: { companyName: true } },
                  },
                },
              },
            },
            candidate: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                currentTitle: true,
                location: true,
                yearsOfExperience: true,
                seniority: true,
                professionalSummary: true,
                bio: true,
                profilePhotoUrl: true,
              },
            },
          },
        },
        submissions: { include: { criterion: { select: { id: true, name: true } } } },
      },
    });

    if (!feedbackToken) return NextResponse.json({ error: "Lien de feedback introuvable." }, { status: 404 });
    if (feedbackToken.expiresAt < new Date()) {
      return NextResponse.json({ error: "Lien expiré." }, { status: 410 });
    }
    if (!feedbackToken.interview.applicationId || !feedbackToken.interview.application) {
      return NextResponse.json({ error: "Entretien non rattaché à une candidature." }, { status: 400 });
    }

    const jobOfferId = feedbackToken.interview.application.jobOffer.id;
    const [criteria, guides] = await Promise.all([
      prisma.scorecardCriterion.findMany({
        where: { jobOfferId },
        orderBy: { displayOrder: "asc" },
        select: { id: true, name: true, description: true, displayOrder: true },
      }),
      prisma.interviewGuide.findMany({
        where: { jobOfferId },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        include: {
          questions: {
            orderBy: { displayOrder: "asc" },
            select: {
              id: true,
              questionText: true,
              criterionId: true,
              starHint: true,
              displayOrder: true,
            },
          },
        },
      }),
    ]);

    const c = feedbackToken.interview.candidate;
    const app = feedbackToken.interview.application;
    const offer = app.jobOffer;

    return NextResponse.json({
      status: feedbackToken.submittedAt ? "submitted" : "pending",
      submittedAt: feedbackToken.submittedAt?.toISOString() ?? null,
      candidate: {
        firstName: c.firstName,
        lastName: c.lastName,
        currentTitle: c.currentTitle,
        location: c.location,
        yearsOfExperience: c.yearsOfExperience,
        seniority: c.seniority,
        professionalSummary: c.professionalSummary,
        bio: c.bio,
        profilePhotoUrl: c.profilePhotoUrl,
      },
      applicationContext: {
        jobTitle: offer.title,
        companyName: offer.company?.companyName ?? null,
        pipelineStage: app.pipelineStage,
      },
      interview: {
        title: feedbackToken.interview.title,
        scheduledAt: feedbackToken.interview.scheduledAt.toISOString(),
      },
      criteria: criteria.map((cr) => ({
        id: cr.id,
        name: cr.name,
        description: cr.description,
        displayOrder: cr.displayOrder,
      })),
      guides: guides.map((g) => ({
        id: g.id,
        name: g.name,
        displayOrder: g.displayOrder,
        questions: g.questions.map((q) => ({
          id: q.id,
          questionText: q.questionText,
          criterionId: q.criterionId,
          starHint: q.starHint,
          displayOrder: q.displayOrder,
        })),
      })),
      submissions: feedbackToken.submissions.map((s) => ({
        criterionId: s.criterionId,
        criterionName: s.criterion.name,
        rating: s.rating,
        comment: s.comment,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/public/interview-feedback/[token]
 * Submit feedback (one evaluation per criterion). Sets token.submittedAt.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });

    const feedbackToken = await prisma.interviewFeedbackToken.findUnique({
      where: { token },
      include: {
        interview: {
          include: {
            application: { select: { id: true, jobOfferId: true } },
          },
        },
      },
    });

    if (!feedbackToken) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });
    if (feedbackToken.expiresAt < new Date()) {
      return NextResponse.json({ error: "Link expired" }, { status: 410 });
    }
    if (feedbackToken.submittedAt) {
      return NextResponse.json({ error: "Feedback already submitted" }, { status: 400 });
    }
    if (!feedbackToken.interview.application) {
      return NextResponse.json({ error: "Interview not linked to application" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const jobOfferId = feedbackToken.interview.application.jobOfferId;
    const criteria = await prisma.scorecardCriterion.findMany({
      where: { jobOfferId },
      select: { id: true },
    });
    const criterionIds = new Set(criteria.map((c) => c.id));
    const evaluations = parsed.data.evaluations.filter((e) => criterionIds.has(e.criterionId));
    if (evaluations.length === 0) {
      return NextResponse.json({ error: "Aucun critère valide." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      for (const ev of evaluations) {
        await tx.interviewFeedbackSubmission.upsert({
          where: {
            tokenId_criterionId: { tokenId: feedbackToken.id, criterionId: ev.criterionId },
          },
          create: {
            tokenId: feedbackToken.id,
            criterionId: ev.criterionId,
            rating: ev.rating,
            comment: ev.comment?.trim() || null,
          },
          update: {
            rating: ev.rating,
            comment: ev.comment?.trim() || null,
          },
        });
      }
      await tx.interviewFeedbackToken.update({
        where: { id: feedbackToken.id },
        data: { submittedAt: new Date() },
      });
    });

    return NextResponse.json({ ok: true, submittedAt: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
