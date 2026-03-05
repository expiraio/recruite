import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional().nullable(),
});

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/agency-rating
 * Rate the agency for this application (after hire or reject). One rating per application.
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
      include: { agency: true },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });
    if (!app.agencyId) return NextResponse.json({ error: "Cette candidature n'est pas liée à une agence." }, { status: 400 });

    const existing = await prisma.agencyRating.findUnique({
      where: { applicationId },
    });
    if (existing) return NextResponse.json({ error: "Cette candidature a déjà été notée pour cette agence." }, { status: 409 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Note entre 1 et 5.", details: parsed.error.flatten() }, { status: 400 });
    }

    const rating = await prisma.agencyRating.create({
      data: {
        applicationId,
        agencyId: app.agencyId,
        rating: parsed.data.rating,
        comment: parsed.data.comment?.trim() || null,
        createdByRecruiterId: profile.id,
      },
    });
    return NextResponse.json(rating);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'enregistrement de la notation. Réessayez." }, { status: 500 });
  }
}

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/agency-rating
 * Get existing rating for this application (if any).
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

    const existing = await prisma.agencyRating.findFirst({
      where: { applicationId },
    });
    return NextResponse.json(existing ?? null);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
