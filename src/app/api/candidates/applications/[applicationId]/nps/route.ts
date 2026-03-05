import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const bodySchema = z.object({
  score: z.number().int().min(0).max(10),
  comment: z.string().max(2000).optional(),
});

/**
 * POST /api/candidates/applications/[applicationId]/nps
 * Submit NPS for an application (rejected or hired only). One response per application.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { applicationId } = await params;

    const application = await prisma.jobApplication.findFirst({
      where: { id: applicationId, candidateId: profile.id },
      select: { id: true, pipelineStage: true },
    });
    if (!application) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const stage = application.pipelineStage ?? "";
    if (stage !== "rejected" && stage !== "hired") {
      return NextResponse.json(
        { error: "NPS can only be submitted for rejected or hired applications" },
        { status: 400 }
      );
    }

    const existing = await prisma.candidateNPS.findUnique({
      where: { applicationId },
    });
    if (existing) {
      return NextResponse.json({ error: "You have already submitted feedback for this application" }, { status: 400 });
    }

    const body = await _request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid score (0-10) or comment" }, { status: 400 });
    }

    await prisma.candidateNPS.create({
      data: {
        applicationId,
        candidateId: profile.id,
        score: parsed.data.score,
        comment: parsed.data.comment ?? null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'envoi de l'évaluation NPS. Réessayez." }, { status: 500 });
  }
}
