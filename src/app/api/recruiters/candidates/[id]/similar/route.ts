import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { findBySemanticSimilarity } from "@/lib/semantic-search";

const LIMIT = 5;

function parseEmbedding(json: unknown): number[] | null {
  if (Array.isArray(json) && json.every((x) => typeof x === "number")) return json as number[];
  return null;
}

/**
 * GET /api/recruiters/candidates/[id]/similar
 * Returns up to 5 candidate profiles similar to the given candidate (by embedding).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRecruiter();
    const { id } = await params;

    const profile = await prisma.candidateProfile.findFirst({
      where: { id, status: "active" },
      select: { id: true, embedding: true },
    });
    if (!profile) return NextResponse.json({ error: "Profil candidat introuvable." }, { status: 404 });

    const embedding = parseEmbedding(profile.embedding);
    if (!embedding || embedding.length === 0) {
      return NextResponse.json({ results: [] });
    }

    const hits = await findBySemanticSimilarity(embedding, {
      where: { status: "active", id: { not: id } },
      limit: LIMIT,
      minSimilarity: 0.2,
      poolSize: 200,
    });

    if (hits.length === 0) return NextResponse.json({ results: [] });

    const ids = hits.map((h) => h.id);
    const scoreMap = new Map(hits.map((h) => [h.id, h.similarity]));

    const rows = await prisma.candidateProfile.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        currentTitle: true,
        location: true,
        yearsOfExperience: true,
        seniority: true,
      },
    });

    const orderMap = new Map(ids.map((id, i) => [id, i]));
    rows.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

    const results = rows.map((r) => ({
      ...r,
      similarity: Math.round((scoreMap.get(r.id) ?? 0) * 100),
    }));

    return NextResponse.json({ results });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Similar candidates error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des profils similaires. Réessayez." }, { status: 500 });
  }
}
