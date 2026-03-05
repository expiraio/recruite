import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/job-offers/locations
 * Returns distinct locations from published job offers for autocomplete.
 * Query: ?q= (optional) filter locations containing this string (case-insensitive).
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const q = url?.searchParams.get("q")?.trim() ?? "";
    const limit = Math.min(30, parseInt(url?.searchParams.get("limit") ?? "15", 10) || 15);

    const where: {
      status: "published";
      location: { not: null } | { not: null; contains: string; mode: "insensitive" };
    } = {
      status: "published",
      location: q ? { not: null, contains: q, mode: "insensitive" } : { not: null },
    };

    const groups = await prisma.jobOffer.groupBy({
      by: ["location"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: limit,
    });

    const locations = groups
      .filter((g) => g.location != null && g.location.trim() !== "")
      .map((g) => ({ location: g.location as string, count: g._count.id }));

    return NextResponse.json({ locations });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des lieux. Réessayez." }, { status: 500 });
  }
}
