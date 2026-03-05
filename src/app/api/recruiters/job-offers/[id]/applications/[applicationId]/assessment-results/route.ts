import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  assessmentId: z.string().min(1),
  score: z.number().int().min(0).max(100).nullable().optional(),
  recruiterNote: z.string().max(2000).nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/assessment-results
 * List assessment results for this application (offer's assessments + result if any).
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
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    const [assessments, results] = await Promise.all([
      prisma.assessment.findMany({
        where: { jobOfferId },
        orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
        select: { id: true, name: true, type: true, displayOrder: true },
      }),
      prisma.assessmentResult.findMany({
        where: { applicationId },
        select: {
          id: true,
          assessmentId: true,
          score: true,
          recruiterNote: true,
          completedAt: true,
          createdAt: true,
        },
      }),
    ]);

    const resultByAssessment = Object.fromEntries(
      results.map((r) => [
        r.assessmentId,
        {
          id: r.id,
          score: r.score,
          recruiterNote: r.recruiterNote,
          completedAt: r.completedAt?.toISOString() ?? null,
          createdAt: r.createdAt.toISOString(),
        },
      ])
    );

    return NextResponse.json({
      assessments: assessments.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        displayOrder: a.displayOrder,
        result: resultByAssessment[a.id] ?? null,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/assessment-results
 * Create or update an assessment result (upsert by applicationId + assessmentId).
 */
export async function POST(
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
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const assessment = await prisma.assessment.findFirst({
      where: { id: parsed.data.assessmentId, jobOfferId },
    });
    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    const completedAt = parsed.data.completedAt ? new Date(parsed.data.completedAt) : new Date();

    const result = await prisma.assessmentResult.upsert({
      where: {
        applicationId_assessmentId: { applicationId, assessmentId: parsed.data.assessmentId },
      },
      create: {
        applicationId,
        assessmentId: parsed.data.assessmentId,
        score: parsed.data.score ?? null,
        recruiterNote: parsed.data.recruiterNote?.trim() || null,
        completedAt,
      },
      update: {
        ...(parsed.data.score !== undefined && { score: parsed.data.score }),
        ...(parsed.data.recruiterNote !== undefined && { recruiterNote: parsed.data.recruiterNote?.trim() || null }),
        ...(parsed.data.completedAt !== undefined && { completedAt }),
      },
    });

    return NextResponse.json({
      id: result.id,
      assessmentId: result.assessmentId,
      score: result.score,
      recruiterNote: result.recruiterNote,
      completedAt: result.completedAt?.toISOString() ?? null,
      createdAt: result.createdAt.toISOString(),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
