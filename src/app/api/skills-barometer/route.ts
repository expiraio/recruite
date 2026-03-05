import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/skills-barometer
 * Returns top skills from published job offers (skillsKeywords aggregated).
 * Query: limit=50 (default 30)
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const limit = Math.min(100, parseInt(url?.searchParams.get("limit") ?? "30", 10) || 30);

    const offers = await prisma.jobOffer.findMany({
      where: { status: "published" },
      select: { skillsKeywords: true },
    });

    const countBySkill: Record<string, number> = {};
    for (const o of offers) {
      if (!o.skillsKeywords?.trim()) continue;
      const parts = o.skillsKeywords.split(/[,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
      for (const skill of parts) {
        countBySkill[skill] = (countBySkill[skill] ?? 0) + 1;
      }
    }

    const skills = Object.entries(countBySkill)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);

    return NextResponse.json({ skills });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement. Réessayez." }, { status: 500 });
  }
}
