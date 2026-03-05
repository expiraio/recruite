import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const bodySchema = z.object({
  content: z.string().min(1, "Votre rendu est requis").max(50000),
});

/**
 * GET /api/candidates/missions/[missionId]
 * Get mission details + current user's submission if any (candidate).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ missionId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { missionId } = await params;

    const mission = await prisma.preHireMission.findFirst({
      where: { id: missionId, status: "open" },
      include: {
        jobOffer: { select: { id: true, title: true, companyId: true, company: { select: { companyName: true } } } },
      },
    });
    if (!mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });

    const submission = await prisma.preHireSubmission.findUnique({
      where: { missionId_candidateId: { missionId, candidateId: profile.id } },
    });

    return NextResponse.json({ mission, submission: submission ?? null });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/candidates/missions/[missionId]
 * Submit a pre-hire mission (candidate). Creates or updates PreHireSubmission.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ missionId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { missionId } = await params;

    const mission = await prisma.preHireMission.findFirst({
      where: { id: missionId, status: "open" },
    });
    if (!mission) return NextResponse.json({ error: "Mission introuvable ou fermée" }, { status: 404 });

    const deadline = new Date(mission.deadline);
    deadline.setHours(23, 59, 59, 999);
    if (new Date() > deadline) {
      return NextResponse.json({ error: "La date limite est dépassée" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const submission = await prisma.preHireSubmission.upsert({
      where: {
        missionId_candidateId: { missionId, candidateId: profile.id },
      },
      create: {
        missionId,
        candidateId: profile.id,
        content: parsed.data.content.trim(),
        status: "submitted",
      },
      update: { content: parsed.data.content.trim(), status: "submitted" },
    });
    return NextResponse.json(submission);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
