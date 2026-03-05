import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

const STALE_DAYS = 5;
const FUNNEL_STAGES = ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
const FUNNEL_STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionnés",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauchés",
  rejected: "Refusés",
};

/**
 * GET /api/recruiters/recruitment-stats
 * Dashboard recrutement: funnel, postes ouverts/fermés, volume par source, candidats en attente,
 * NPS, time-to-hire, coûts, DEI (when consent given).
 * Query: days (default 30), scope=me|company (default me; company = all recruiters in same company).
 */
export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireRecruiter();

    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get("days");
    const days = daysParam ? Math.min(365, Math.max(1, parseInt(daysParam, 10) || 30)) : 30;
    const scope = searchParams.get("scope") === "company" ? "company" : "me";

    const since = new Date();
    since.setDate(since.getDate() - days);

    const staleThreshold = new Date();
    staleThreshold.setDate(staleThreshold.getDate() - STALE_DAYS);

    let recruiterIds: string[] = [profile.id];
    if (scope === "company" && profile.companyId) {
      const companyRecruiters = await prisma.recruiterProfile.findMany({
        where: { companyId: profile.companyId },
        select: { id: true },
      });
      recruiterIds = companyRecruiters.map((r) => r.id);
    }
    const recruiterWhere = { recruiterId: { in: recruiterIds } };

    const [offers, applications, applicationsForConversion, staleCount, bySource, byAgency, referredCountResult, npsAgg, hiredForTth, totalCostResult, jobPostingsByBoard, deiApplications, deiGoals, blindFirstTotal, blindFirstInterestBeforeReveal] = await Promise.all([
      prisma.jobOffer.findMany({
        where: recruiterWhere,
        select: { id: true, status: true, publishedAt: true, title: true, createdAt: true },
      }),
      prisma.jobApplication.findMany({
        where: {
          jobOffer: { recruiterId: profile.id },
          createdAt: { gte: since },
        },
        select: {
          id: true,
          status: true,
          pipelineStage: true,
          applicationSource: true,
          createdAt: true,
        },
      }),
      prisma.jobApplication.findMany({
        where: {
          jobOffer: recruiterWhere,
          createdAt: { gte: since },
          status: "applied",
        },
        select: { applicationSource: true, pipelineStage: true },
      }),
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          pipelineStage: { notIn: ["hired", "rejected"] },
          createdAt: { lt: staleThreshold },
        },
      }),
      prisma.jobApplication.groupBy({
        by: ["applicationSource"],
        where: {
          jobOffer: recruiterWhere,
          createdAt: { gte: since },
          status: "applied",
        },
        _count: { id: true },
      }),
      prisma.jobApplication.groupBy({
        by: ["agencyId"],
        where: {
          jobOffer: recruiterWhere,
          createdAt: { gte: since },
          status: "applied",
          agencyId: { not: null },
        },
        _count: { id: true },
      }),
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          status: "applied",
          referredByUserId: { not: null },
          createdAt: { gte: since },
        },
      }),
      prisma.candidateNPS.aggregate({
        where: { application: { jobOffer: recruiterWhere } },
        _avg: { score: true },
        _count: { id: true },
      }),
      prisma.jobApplication.findMany({
        where: {
          jobOffer: { recruiterId: profile.id },
          pipelineStage: "hired",
        },
        select: { createdAt: true, hiredAt: true },
      }),
      prisma.recruitmentCost.aggregate({
        where: { jobOffer: recruiterWhere },
        _sum: { amountCents: true },
      }),
      prisma.jobPosting.findMany({
        where: {
          jobOffer: recruiterWhere,
          OR: [{ postedAt: { gte: since } }, { createdAt: { gte: since } }],
          costCents: { not: null },
        },
        select: { costCents: true, jobBoard: { select: { slug: true } } },
      }),
      prisma.jobApplication.findMany({
        where: {
          jobOffer: recruiterWhere,
          diversityConsentAt: { not: null },
          createdAt: { gte: since },
        },
        select: { gender: true, pipelineStage: true },
      }),
      profile.companyId
        ? prisma.dEIGoal.findMany({
            where: { companyId: profile.companyId },
            select: { id: true, dimension: true, dimensionValue: true, targetPercentage: true, deadline: true },
          })
        : Promise.resolve([]),
      // Blind First équité : candidatures en mode anonyme, combien avec intérêt exprimé avant révélation
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          blindMode: true,
          createdAt: { gte: since },
        },
      }),
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          blindMode: true,
          interestExpressedAt: { not: null },
          createdAt: { gte: since },
        },
      }),
    ]);

    const postesOuverts = offers.filter((o) => o.status === "published").length;
    const postesFermes = offers.filter((o) => o.status === "closed").length;
    const postesBrouillon = offers.filter((o) => o.status === "draft").length;

    const funnel: Record<string, number> = {};
    FUNNEL_STAGES.forEach((s) => (funnel[s] = 0));
    applications.forEach((a) => {
      const stage = a.pipelineStage && FUNNEL_STAGES.includes(a.pipelineStage as (typeof FUNNEL_STAGES)[number])
        ? a.pipelineStage
        : "viewed";
      funnel[stage] = (funnel[stage] ?? 0) + 1;
    });

    const volumeBySource = bySource.map((x) => ({
      source: x.applicationSource ?? "direct",
      count: x._count.id,
    })).sort((a, b) => b.count - a.count);

    // Conversion by source (hired rate per application source)
    const conversionBySourceMap: Record<string, { total: number; hired: number }> = {};
    applicationsForConversion.forEach((a) => {
      const s = a.applicationSource ?? "direct";
      if (!conversionBySourceMap[s]) conversionBySourceMap[s] = { total: 0, hired: 0 };
      conversionBySourceMap[s].total += 1;
      if (a.pipelineStage === "hired") conversionBySourceMap[s].hired += 1;
    });
    const conversionBySource = Object.entries(conversionBySourceMap).map(([source, v]) => ({
      source,
      total: v.total,
      hired: v.hired,
      hiredRatePercent: v.total > 0 ? Math.round((v.hired / v.total) * 1000) / 10 : null,
    })).sort((a, b) => b.total - a.total);

    // Cost by source: sum JobPosting costCents by jobBoard slug (slug ≈ applicationSource)
    const costBySlug: Record<string, number> = {};
    jobPostingsByBoard.forEach((p) => {
      const slug = p.jobBoard?.slug ?? "other";
      const cents = p.costCents ?? 0;
      costBySlug[slug] = (costBySlug[slug] ?? 0) + cents;
    });
    const attributionBySource = volumeBySource.map((v) => {
      const totalCostCentsForSource = costBySlug[v.source] ?? 0;
      const count = v.count;
      return {
        source: v.source,
        count,
        totalCostCents: totalCostCentsForSource,
        costPerApplicationCents: count > 0 && totalCostCentsForSource > 0
          ? Math.round(totalCostCentsForSource / count)
          : null,
      };
    });

    let volumeByAgency: { agencyId: string; agencyName: string; count: number }[] = [];
    if (byAgency.length > 0) {
      const agencyIds = byAgency.map((x) => x.agencyId!).filter(Boolean);
      const agencies = await prisma.agency.findMany({
        where: { id: { in: agencyIds } },
        select: { id: true, name: true },
      });
      const nameById = Object.fromEntries(agencies.map((a) => [a.id, a.name]));
      volumeByAgency = byAgency
        .map((x) => ({
          agencyId: x.agencyId!,
          agencyName: nameById[x.agencyId!] ?? "Agence",
          count: x._count.id,
        }))
        .sort((a, b) => b.count - a.count);
    }

    const appliedCount = applications.filter((a) => a.status === "applied").length;
    const hiredCount = funnel["hired"] ?? 0;
    const totalCostCents = totalCostResult._sum.amountCents ?? 0;
    const costPerHireCents = hiredCount > 0 && totalCostCents > 0 ? Math.round(totalCostCents / hiredCount) : null;

    const deiByGender: Record<string, { total: number; hired: number }> = {};
    const genders = ["male", "female", "non_binary", "prefer_not_to_say", "unspecified"] as const;
    genders.forEach((g) => (deiByGender[g] = { total: 0, hired: 0 }));
    const deiByStage: Record<string, Record<string, number>> = {};
    FUNNEL_STAGES.forEach((s) => {
      deiByStage[s] = {};
      genders.forEach((g) => (deiByStage[s]![g] = 0));
    });
    deiApplications.forEach((a) => {
      const g =
        a.gender && ["male", "female", "non_binary", "prefer_not_to_say"].includes(a.gender)
          ? a.gender
          : "unspecified";
      deiByGender[g].total += 1;
      if (a.pipelineStage === "hired") deiByGender[g].hired += 1;
      const stage = a.pipelineStage && FUNNEL_STAGES.includes(a.pipelineStage as (typeof FUNNEL_STAGES)[number])
        ? a.pipelineStage
        : "viewed";
      if (deiByStage[stage]) deiByStage[stage]![g] = (deiByStage[stage]![g] ?? 0) + 1;
    });
    const dei = {
      totalWithConsent: deiApplications.length,
      byGender: deiByGender,
      byStage: deiApplications.length > 0 ? deiByStage : undefined,
      goals:
        profile.companyId && deiGoals.length > 0
          ? deiGoals.map((g) => ({
              id: g.id,
              dimension: g.dimension,
              dimensionValue: g.dimensionValue,
              targetPercentage: g.targetPercentage,
              deadline: g.deadline?.toISOString() ?? null,
            }))
          : undefined,
      goalProgress:
        profile.companyId && deiGoals.length > 0
          ? deiGoals.map((g) => {
              const totalHiredWithConsent = Object.values(deiByGender).reduce((s, v) => s + v.hired, 0);
              const hiredForValue = g.dimension === "gender" ? deiByGender[g.dimensionValue]?.hired ?? 0 : 0;
              const actualPercentage =
                totalHiredWithConsent > 0 ? Math.round((hiredForValue / totalHiredWithConsent) * 1000) / 10 : null;
              return {
                goalId: g.id,
                dimension: g.dimension,
                dimensionValue: g.dimensionValue,
                targetPercentage: g.targetPercentage,
                actualPercentage,
                totalHiredWithConsent,
                met: actualPercentage != null && actualPercentage >= g.targetPercentage,
              };
            })
          : undefined,
    };

    let timeToHireDaysAvg: number | null = null;
    if (hiredForTth.length > 0) {
      const totalDays = hiredForTth.reduce((sum, a) => {
        const hireDate = a.hiredAt ?? a.createdAt;
        const ms = hireDate.getTime() - a.createdAt.getTime();
        return sum + ms / (24 * 60 * 60 * 1000);
      }, 0);
      timeToHireDaysAvg = Math.round((totalDays / hiredForTth.length) * 10) / 10;
    }

    const funnelOrder: (typeof FUNNEL_STAGES)[number][] = ["viewed", "shortlisted", "interview", "offer", "hired"];
    let bottleneck: { fromStage: string; toStage: string; fromLabel: string; toLabel: string; conversionRate: number } | null = null;
    let minRate = 1;
    for (let i = 0; i < funnelOrder.length - 1; i++) {
      const from = funnelOrder[i]!;
      const to = funnelOrder[i + 1]!;
      const fromCount = funnel[from] ?? 0;
      const toCount = funnel[to] ?? 0;
      if (fromCount > 0) {
        const rate = toCount / fromCount;
        if (rate < minRate) {
          minRate = rate;
          bottleneck = {
            fromStage: from,
            toStage: to,
            fromLabel: FUNNEL_STAGE_LABELS[from] ?? from,
            toLabel: FUNNEL_STAGE_LABELS[to] ?? to,
            conversionRate: Math.round(rate * 1000) / 10,
          };
        }
      }
    }

    const openOffersWithEstimate = offers
      .filter((o) => o.status === "published" && o.publishedAt && timeToHireDaysAvg != null)
      .map((o) => {
        const publishedAt = o.publishedAt!;
        const est = new Date(publishedAt.getTime() + timeToHireDaysAvg! * 24 * 60 * 60 * 1000);
        return {
          offerId: o.id,
          title: o.title,
          publishedAt: publishedAt.toISOString(),
          estimatedCloseAt: est.toISOString(),
        };
      });

    const forecast =
      bottleneck || openOffersWithEstimate.length > 0
        ? { bottleneck: bottleneck ?? undefined, openOffersEstimate: openOffersWithEstimate }
        : undefined;

    return NextResponse.json({
      periodDays: days,
      scope: recruiterIds.length > 1 ? "company" : "me",
      hasCompany: !!profile.companyId,
      postesOuverts,
      postesFermes,
      postesBrouillon,
      totalCandidatures: applications.length,
      candidaturesPostulees: appliedCount,
      funnel,
      funnelLabels: FUNNEL_STAGE_LABELS,
      volumeBySource,
      conversionBySource,
      attributionBySource,
      volumeByAgency,
      referredCount: referredCountResult,
      candidatsEnAttente: staleCount,
      staleDays: STALE_DAYS,
      npsAverage: npsAgg._count.id > 0 && npsAgg._avg.score != null ? Math.round(npsAgg._avg.score * 10) / 10 : null,
      npsResponseCount: npsAgg._count.id,
      timeToHireDaysAvg,
      timeToHireCount: hiredForTth.length,
      totalCostCents,
      costPerHireCents,
      dei,
      forecast,
      blindFirstEquity:
        blindFirstTotal > 0
          ? {
              totalBlind: blindFirstTotal,
              interestBeforeReveal: blindFirstInterestBeforeReveal,
              percentInterestBeforeReveal:
                Math.round((blindFirstInterestBeforeReveal / blindFirstTotal) * 1000) / 10,
            }
          : undefined,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors du chargement des statistiques recrutement." },
      { status: 500 }
    );
  }
}
