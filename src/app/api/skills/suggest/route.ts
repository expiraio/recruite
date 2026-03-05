import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/skills/suggest?q=...
 * Returns skill names matching the query (for autocomplete). No auth required so candidates can suggest from global skill list.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase();
    if (!q || q.length < 2) {
      return NextResponse.json({ names: [] });
    }
    const skills = await prisma.skill.findMany({
      where: {
        name: { contains: q, mode: "insensitive" },
      },
      select: { name: true },
      take: 12,
      orderBy: { popularityScore: "desc" },
    });
    return NextResponse.json({
      names: skills.map((s) => s.name),
    });
  } catch (e) {
    console.error("Skills suggest error:", e);
    return NextResponse.json({ error: "Erreur lors de la suggestion. Réessayez." }, { status: 500 });
  }
}
