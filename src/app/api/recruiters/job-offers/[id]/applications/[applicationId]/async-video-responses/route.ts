import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/async-video-responses
 * List async video responses for this application (recruiter viewing candidate's answers).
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

    const responses = await prisma.asyncVideoResponse.findMany({
      where: { applicationId },
      include: {
        question: { select: { id: true, questionText: true, displayOrder: true, maxDurationSeconds: true } },
      },
      orderBy: { question: { displayOrder: "asc" } },
    });
    return NextResponse.json({ responses });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
