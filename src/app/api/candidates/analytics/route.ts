import { NextRequest, NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

function parseDateRange(
  from?: string,
  to?: string
): { start: Date; end: Date } | null {
  if (!from || !to) return null;
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  if (start > end) return null;
  const days = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  if (days > MAX_DAYS) return null;
  return { start, end };
}

function fillViewsByDate(
  start: Date,
  end: Date,
  views: { viewedAt: Date }[]
): { date: string; count: number }[] {
  const viewsByDate: Record<string, number> = {};
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    viewsByDate[d.toISOString().slice(0, 10)] = 0;
  }
  for (const v of views) {
    const key = v.viewedAt.toISOString().slice(0, 10);
    if (viewsByDate[key] !== undefined) viewsByDate[key]++;
  }
  return Object.entries(viewsByDate)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * GET /api/candidates/analytics
 * Query: from, to (ISO dates), comparisonFrom, comparisonTo (optional).
 * Returns profile views, views over time, companies interested, improvement suggestions.
 */
export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireCandidate();

    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from") ?? undefined;
    const to = searchParams.get("to") ?? undefined;
    const comparisonFrom = searchParams.get("comparisonFrom") ?? undefined;
    const comparisonTo = searchParams.get("comparisonTo") ?? undefined;

    const range = parseDateRange(from, to);
    const defaultEnd = new Date();
    const defaultStart = new Date();
    defaultStart.setDate(defaultEnd.getDate() - DEFAULT_DAYS);
    defaultStart.setHours(0, 0, 0, 0);
    defaultEnd.setHours(23, 59, 59, 999);
    const { start: periodStart, end: periodEnd } = range ?? {
      start: defaultStart,
      end: defaultEnd,
    };
    const comparisonRange = parseDateRange(comparisonFrom, comparisonTo);

    const [profileFull, profileWithCount, views, companiesViews, comparisonViews, platformBenchmark, userPrefs] =
      await Promise.all([
        prisma.candidateProfile.findUnique({
          where: { id: profile.id },
          include: {
            skills: { select: { id: true } },
            experiences: { select: { id: true } },
          },
        }),
        prisma.candidateProfile.findUnique({
          where: { id: profile.id },
          select: { profileViewsCount: true, aiProfileScore: true, profileCompleteness: true },
        }),
        prisma.profileView.findMany({
          where: {
            candidateProfileId: profile.id,
            viewedAt: { gte: periodStart, lte: periodEnd },
          },
          select: { viewedAt: true },
          orderBy: { viewedAt: "asc" },
        }),
        prisma.profileView.findMany({
          where: {
            candidateProfileId: profile.id,
            companyId: { not: null },
          },
          select: {
            companyId: true,
            viewedAt: true,
            company: { select: { companyName: true } },
          },
          orderBy: { viewedAt: "desc" },
        }),
        comparisonRange
          ? prisma.profileView.findMany({
              where: {
                candidateProfileId: profile.id,
                viewedAt: {
                  gte: comparisonRange.start,
                  lte: comparisonRange.end,
                },
              },
              select: { viewedAt: true },
            })
          : Promise.resolve([]),
        prisma.candidateProfile.aggregate({
          where: { status: "active" },
          _avg: { profileViewsCount: true, aiProfileScore: true },
          _count: true,
        }),
        prisma.user.findUnique({
          where: { id: profile.userId ?? "" },
          select: { preferences: true },
        }),
      ]);

    const profileViewsCount = profileWithCount?.profileViewsCount ?? 0;
    const profileScore = profileWithCount?.aiProfileScore ?? null;
    const profileCompleteness = profileWithCount?.profileCompleteness ?? 0;

    const viewsOverTime = fillViewsByDate(periodStart, periodEnd, views);
    const comparisonViewsOverTime = comparisonRange
      ? fillViewsByDate(comparisonRange.start, comparisonRange.end, comparisonViews)
      : null;

    const companyMap = new Map<
      string,
      { companyName: string; viewCount: number; lastViewedAt: Date }
    >();
    for (const v of companiesViews) {
      if (!v.companyId || !v.company) continue;
      const existing = companyMap.get(v.companyId);
      if (!existing) {
        companyMap.set(v.companyId, {
          companyName: v.company.companyName,
          viewCount: 1,
          lastViewedAt: v.viewedAt,
        });
      } else {
        existing.viewCount++;
        if (v.viewedAt > existing.lastViewedAt) existing.lastViewedAt = v.viewedAt;
      }
    }
    const companiesInterested = Array.from(companyMap.entries()).map(([id, data]) => ({
      companyId: id,
      companyName: data.companyName,
      viewCount: data.viewCount,
      lastViewedAt: data.lastViewedAt.toISOString(),
    }));

    const improvementSuggestions: string[] = [];
    if (profileCompleteness < 80) {
      improvementSuggestions.push(
        `Complétez votre profil (${profileCompleteness} %) pour être plus visible : résumé, compétences, expériences.`
      );
    }
    if (profileFull) {
      const skillsCount = profileFull.skills?.length ?? 0;
      if (skillsCount < 3) {
        improvementSuggestions.push("Ajoutez au moins 3 compétences pour améliorer votre référencement.");
      }
      if (!profileFull.professionalSummary?.trim()) {
        improvementSuggestions.push("Rédigez un résumé professionnel pour attirer les recruteurs.");
      }
      const viewsInPeriod = views.length;
      if (viewsInPeriod === 0 && profileViewsCount === 0) {
        improvementSuggestions.push(
          "Partagez le lien de votre profil et activez la visibilité pour recevoir des vues."
        );
      } else if (viewsInPeriod > 0) {
        improvementSuggestions.push(
          `${viewsInPeriod} vue(s) sur la période. Pensez à mettre à jour votre profil régulièrement.`
        );
      }
    }

    const benchmark =
      platformBenchmark._count > 0
        ? {
            platformAvgViews: Math.round(platformBenchmark._avg.profileViewsCount ?? 0),
            platformAvgScore:
              platformBenchmark._avg.aiProfileScore != null
                ? Math.round(platformBenchmark._avg.aiProfileScore)
                : null,
            platformCandidatesCount: platformBenchmark._count,
          }
        : null;

    const prefs = userPrefs?.preferences as { goals?: { profile_views_month?: number; profile_views_week?: number } } | null;
    const goals = prefs?.goals;
    const viewsInPeriodCount = views.length;
    const goalProgress =
      goals?.profile_views_month != null
        ? { metric: "profile_views_month" as const, target: goals.profile_views_month, current: viewsInPeriodCount }
        : goals?.profile_views_week != null
          ? { metric: "profile_views_week" as const, target: goals.profile_views_week, current: viewsInPeriodCount }
          : null;

    return NextResponse.json({
      profileViewsCount,
      profileScore,
      profileCompleteness,
      periodStart: periodStart.toISOString().slice(0, 10),
      periodEnd: periodEnd.toISOString().slice(0, 10),
      viewsOverTime,
      comparisonViewsOverTime,
      companiesInterested,
      improvementSuggestions,
      benchmark,
      goalProgress,
    });
  } catch (e) {
    if (e && typeof (e as { digest?: string }).digest === "string") throw e;
    console.error("Candidate analytics error:", e);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
