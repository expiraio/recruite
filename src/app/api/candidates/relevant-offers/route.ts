import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getRelevantOffersForCandidate } from "@/lib/relevant-offers";

/**
 * GET /api/candidates/relevant-offers
 * Returns job offers most relevant to the current candidate's profile.
 */
export async function GET(request: Request) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    const role = (session?.user as { role?: string })?.role;
    if (!userId || role !== "candidate") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = request.url ? new URL(request.url) : null;
    const limit = Math.min(12, Math.max(1, parseInt(url?.searchParams.get("limit") ?? "6", 10) || 6));

    const offers = await getRelevantOffersForCandidate(userId, limit);
    return NextResponse.json({ offers });
  } catch (e) {
    console.error("[GET /api/candidates/relevant-offers]", e);
    return NextResponse.json({ error: "Erreur lors du chargement des offres. Réessayez." }, { status: 500 });
  }
}
