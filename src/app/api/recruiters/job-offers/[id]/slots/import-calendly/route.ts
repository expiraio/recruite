import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { getCalendlyAvailableSlots } from "@/lib/calendly";

/**
 * GET /api/recruiters/job-offers/[id]/slots/import-calendly
 * Fetch available slots from Calendly for this offer's scheduling link and return them
 * so the recruiter can create in-app interview slots from them.
 * Query: from=ISO (default: now), days=14 (max 14).
 * Requires CALENDLY_ACCESS_TOKEN and offer.schedulingLinkUrl containing calendly.com.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      select: { id: true, schedulingLinkUrl: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const url = request.url ? new URL(request.url) : null;
    const fromParam = url?.searchParams.get("from");
    const daysParam = url?.searchParams.get("days");
    const from = fromParam ? new Date(fromParam) : new Date();
    const days = Math.min(14, Math.max(1, parseInt(daysParam ?? "14", 10) || 14));

    if (!process.env.CALENDLY_ACCESS_TOKEN?.trim()) {
      return NextResponse.json(
        { error: "Calendly non configuré (CALENDLY_ACCESS_TOKEN manquant)" },
        { status: 501 }
      );
    }

    const link = offer.schedulingLinkUrl?.trim();
    if (!link || !link.toLowerCase().includes("calendly.com")) {
      return NextResponse.json(
        { error: "Lien de planification Calendly manquant ou invalide pour cette offre" },
        { status: 400 }
      );
    }

    const slots = await getCalendlyAvailableSlots(link, from, days);

    return NextResponse.json({ slots });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'import des créneaux Calendly. Réessayez." }, { status: 500 });
  }
}
