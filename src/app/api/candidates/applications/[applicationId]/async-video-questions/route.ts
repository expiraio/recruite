import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/applications/[applicationId]/async-video-questions
 * List async video questions for the offer of this application. Candidate must own the application.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { applicationId } = await params;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, candidateId: profile.id },
      include: {
        jobOffer: {
          select: {
            id: true,
            asyncVideoQuestions: {
              orderBy: { displayOrder: "asc" },
              select: { id: true, questionText: true, displayOrder: true, maxDurationSeconds: true },
            },
          },
        },
      },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const questions = app.jobOffer?.asyncVideoQuestions ?? [];
    const responses = await prisma.asyncVideoResponse.findMany({
      where: { applicationId },
      select: { questionId: true, videoFileUrl: true, durationSeconds: true, submittedAt: true },
    });
    const byQuestion = Object.fromEntries(responses.map((r) => [r.questionId, r]));

    return NextResponse.json({
      questions: questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        displayOrder: q.displayOrder,
        maxDurationSeconds: q.maxDurationSeconds,
        response: byQuestion[q.id] ?? null,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
