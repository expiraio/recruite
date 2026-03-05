import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { generateApplicationMessage } from "@/lib/content-generation";
import { profileToEmbeddingText } from "@/lib/profile-to-embedding-text";

/**
 * POST /api/candidates/job-offers/[id]/generate-application-message
 * Generate an AI-powered short application message for this job offer.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, status: "published" },
      include: { company: true },
    });
    if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
      },
    });
    if (!full) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const { profileText } = profileToEmbeddingText({
      professionalSummary: full.professionalSummary,
      bio: full.bio,
      currentTitle: full.currentTitle,
      aiSummary: full.aiSummary,
      location: full.location,
      skills: full.skills,
      experiences: full.experiences,
      education: full.education,
      certifications: full.certifications,
      projects: full.projects,
    });

    const message = await generateApplicationMessage({
      profileContext: profileText,
      jobTitle: offer.title,
      companyName: offer.company?.companyName ?? undefined,
      jobDescription: offer.description ?? undefined,
    });

    if (!message) {
      return NextResponse.json(
        { error: "Génération indisponible (Ollama non configuré ou erreur)." },
        { status: 503 }
      );
    }
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Generate application message error:", e);
    return NextResponse.json({ error: "Erreur lors de la génération du message. Réessayez." }, { status: 500 });
  }
}
