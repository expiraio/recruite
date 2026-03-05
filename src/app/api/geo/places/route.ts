import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/geo/places?q=Par&limit=15
 * Location autocomplete from DB: distinct locations from candidate profiles and published job offers.
 * Does not call external geocoding (Nominatim policy forbids live autocomplete). Use for dropdown suggestions.
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const q = url?.searchParams.get("q")?.trim() ?? "";
    const limit = Math.min(30, parseInt(url?.searchParams.get("limit") ?? "15", 10) || 15);

    const whereCandidate = q
      ? { status: "active" as const, location: { contains: q, mode: "insensitive" as const } }
      : { status: "active" as const, location: { not: null } };
    const whereOffer = q
      ? { status: "published" as const, location: { contains: q, mode: "insensitive" as const } }
      : { status: "published" as const, location: { not: null } };

    const [candidateGroups, offerGroups] = await Promise.all([
      prisma.candidateProfile.groupBy({
        by: ["location"],
        where: whereCandidate,
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: limit,
      }),
      prisma.jobOffer.groupBy({
        by: ["location"],
        where: whereOffer,
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: limit,
      }),
    ]);

    const set = new Map<string, number>();
    for (const row of [...candidateGroups, ...offerGroups]) {
      const loc = row.location?.trim();
      if (loc) set.set(loc, (set.get(loc) ?? 0) + (row._count?.id ?? 1));
    }
    const places = [...set.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([location]) => location);
    return NextResponse.json({ places });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la recherche de lieux. Réessayez." }, { status: 500 });
  }
}
