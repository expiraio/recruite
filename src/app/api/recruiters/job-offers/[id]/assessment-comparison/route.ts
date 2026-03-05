import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/assessment-comparison
 * Returns assessments for the offer and a matrix of applicationId × assessmentId → result (score, completedAt)
 * for building a "comparison table" of test results across candidates.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const [assessments, applications, results] = await Promise.all([
      prisma.assessment.findMany({
        where: { jobOfferId },
        orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
        select: { id: true, name: true, type: true, displayOrder: true },
      }),
      prisma.jobApplication.findMany({
        where: { jobOfferId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          candidate: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      prisma.assessmentResult.findMany({
        where: {
          assessment: { jobOfferId },
        },
        select: {
          applicationId: true,
          assessmentId: true,
          score: true,
          completedAt: true,
          recruiterNote: true,
        },
      }),
    ]);

    const resultMap = new Map<string, { score: number | null; completedAt: string | null; recruiterNote: string | null }>();
    for (const r of results) {
      resultMap.set(`${r.applicationId}:${r.assessmentId}`, {
        score: r.score,
        completedAt: r.completedAt?.toISOString() ?? null,
        recruiterNote: r.recruiterNote ?? null,
      });
    }

    const rows = applications.map((app) => {
      const candidateName =
        app.candidate?.firstName != null && app.candidate?.lastName != null
          ? `${app.candidate.firstName} ${app.candidate.lastName}`.trim()
          : "Candidat";
      const resultsByAssessment: Record<
        string,
        { score: number | null; completedAt: string | null; recruiterNote: string | null }
      > = {};
      for (const a of assessments) {
        const key = `${app.id}:${a.id}`;
        resultsByAssessment[a.id] = resultMap.get(key) ?? { score: null, completedAt: null, recruiterNote: null };
      }
      return {
        applicationId: app.id,
        candidateId: app.candidate?.id ?? null,
        candidateName,
        results: resultsByAssessment,
      };
    });

    return NextResponse.json({
      assessments: assessments.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        displayOrder: a.displayOrder,
      })),
      rows,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du tableau de comparaison des tests. Réessayez." }, { status: 500 });
  }
}
