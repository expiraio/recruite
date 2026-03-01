import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

export type SuggestedRole = {
  title: string;
  horizon: "now" | "12_18_months" | "3_4_years";
  count: number;
};

/**
 * GET /api/candidates/career-gps
 * Returns suggested next roles for the candidate (Career GPS). Based on current profile + published job titles.
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();

    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      select: {
        currentTitle: true,
        seniority: true,
        yearsOfExperience: true,
      },
    });
    if (!full) return NextResponse.json({ suggestedRoles: [] });

    const seniorityOrder = ["internship", "entry", "associate", "mid_senior", "director", "executive"] as const;
    const currentIdx = full.seniority ? seniorityOrder.indexOf(full.seniority as (typeof seniorityOrder)[number]) : 2;
    const nextLevel = currentIdx < seniorityOrder.length - 1 ? seniorityOrder[currentIdx + 1]! : null;
    const twoLevelsUp = currentIdx < seniorityOrder.length - 2 ? seniorityOrder[currentIdx + 2]! : null;

    const publishedTitles = await prisma.jobOffer.findMany({
      where: { status: "published" },
      select: { title: true, seniority: true },
      take: 500,
    });

    const byTitle = new Map<string, { count: number; seniority: string | null }>();
    for (const o of publishedTitles) {
      const key = o.title.trim();
      if (!key) continue;
      const cur = byTitle.get(key);
      if (!cur) byTitle.set(key, { count: 1, seniority: o.seniority });
      else cur.count += 1;
    }

    const suggestedRoles: SuggestedRole[] = [];
    const seen = new Set<string>();

    for (const [title, { count, seniority }] of byTitle.entries()) {
      const norm = title.toLowerCase();
            if (seen.has(norm)) continue;
      const idx = seniority ? seniorityOrder.indexOf(seniority as (typeof seniorityOrder)[number]) : -1;

      let horizon: SuggestedRole["horizon"] = "now";
      if (nextLevel && seniority === nextLevel) horizon = "12_18_months";
      else if (twoLevelsUp && seniority === twoLevelsUp) horizon = "3_4_years";
      else if (idx >= 0 && currentIdx >= 0 && idx <= currentIdx + 1) horizon = "now";
      else if (idx > currentIdx + 1) horizon = "12_18_months";

      seen.add(norm);
      suggestedRoles.push({ title, horizon, count });
    }

    suggestedRoles.sort((a, b) => b.count - a.count);
    const top = suggestedRoles.slice(0, 12);

    return NextResponse.json({ suggestedRoles: top });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
