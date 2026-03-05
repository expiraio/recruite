import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/job-offers/applications
 * List my saved and applied job offers.
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();

    const list = await prisma.jobApplication.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: "desc" },
      include: {
        jobOffer: {
          include: {
            company: { select: { id: true, companyName: true, logoUrl: true } },
          },
        },
        npsResponses: {
          where: { candidateId: profile.id },
          take: 1,
          select: { id: true },
        },
      },
    });

    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la candidature. Réessayez." }, { status: 500 });
  }
}
