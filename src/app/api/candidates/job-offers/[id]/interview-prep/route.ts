import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { generateInterviewPrep } from "@/lib/content-generation";

/**
 * POST /api/candidates/job-offers/[id]/interview-prep
 * Generate AI interview tips and likely questions for this job offer.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireCandidate();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, status: "published" },
      include: { company: true },
    });
    if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    const result = await generateInterviewPrep({
      jobTitle: offer.title,
      companyName: offer.company?.companyName ?? undefined,
      jobDescription: offer.description ?? undefined,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Génération indisponible (Ollama non configuré ou erreur)." },
        { status: 503 }
      );
    }
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Interview prep error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
