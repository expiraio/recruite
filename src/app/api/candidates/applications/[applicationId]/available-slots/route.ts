import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/applications/[applicationId]/available-slots
 * List available (unbooked) interview slots for this application's job offer.
 * Query: days=14 — slots in the next N days (default 14).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { applicationId } = await params;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, candidateId: profile.id },
      select: { id: true, jobOfferId: true, jobOffer: { select: { recruiterId: true, title: true } } },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const url = request.url ? new URL(request.url) : null;
    const days = Math.min(90, Math.max(1, parseInt(url?.searchParams.get("days") ?? "14", 10) || 14));
    const from = new Date();
    const to = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);

    const slots = await prisma.interviewSlot.findMany({
      where: {
        jobOfferId: app.jobOfferId,
        recruiterProfileId: app.jobOffer.recruiterId,
        interviewId: null,
        startAt: { gte: from, lt: to },
      },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        startAt: true,
        endAt: true,
      },
    });

    return NextResponse.json({
      jobOfferTitle: app.jobOffer.title,
      slots: slots.map((s) => ({
        id: s.id,
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des créneaux disponibles. Réessayez." }, { status: 500 });
  }
}
