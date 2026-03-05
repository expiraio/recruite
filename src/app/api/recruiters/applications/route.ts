import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import type { JobApplicationStatus, Prisma } from "@prisma/client";

const DEFAULT_STALE_DAYS = 5;

/**
 * GET /api/recruiters/applications
 * List all job applications for the recruiter's offers (across all offers).
 * Query: status, offerId, agencyId, pipelineStage, days, limit, page, stale, staleDays, scope=me|company (default me; company = all recruiters in same company).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();

    const url = request.url ? new URL(request.url) : null;
    const status = url?.searchParams.get("status") ?? null; // applied | saved
    const offerId = url?.searchParams.get("offerId") ?? null; // filter by job offer
    const agencyId = url?.searchParams.get("agencyId") ?? null; // filter by agency
    const pipelineStage = url?.searchParams.get("pipelineStage") ?? null; // filter by pipeline stage (e.g. viewed, shortlisted, interview, offer, hired, rejected)
    const daysParam = url?.searchParams.get("days") ?? null; // filter by last N days (createdAt >= now - days)
    const stale = url?.searchParams.get("stale") === "1";
    const staleDays = Math.min(365, Math.max(1, parseInt(url?.searchParams.get("staleDays") ?? String(DEFAULT_STALE_DAYS), 10) || DEFAULT_STALE_DAYS));
    const scope = url?.searchParams.get("scope") === "company" ? "company" : "me";
    const limit = Math.min(500, parseInt(url?.searchParams.get("limit") ?? "50", 10) || 50);
    const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
    const skip = (page - 1) * limit;

    let recruiterIds: string[] = [profile.id];
    if (scope === "company" && profile.companyId) {
      const companyRecruiters = await prisma.recruiterProfile.findMany({
        where: { companyId: profile.companyId },
        select: { id: true },
      });
      recruiterIds = companyRecruiters.map((r) => r.id);
    }
    const jobOfferWhere = { recruiterId: { in: recruiterIds } };

    if (agencyId && profile.companyId) {
      const agency = await prisma.agency.findFirst({
        where: { id: agencyId, companyId: profile.companyId },
      });
      if (!agency) {
        return NextResponse.json({ error: "Agence introuvable ou non associée à votre entreprise" }, { status: 400 });
      }
    }

    const baseWhere: Record<string, unknown> = {
      jobOffer: jobOfferWhere,
    };
    if (offerId) baseWhere.jobOfferId = offerId;
    if (agencyId) baseWhere.agencyId = agencyId;
    if (pipelineStage && pipelineStage.trim()) baseWhere.pipelineStage = pipelineStage.trim();
    if (status === "applied" || status === "saved") baseWhere.status = status as JobApplicationStatus;
    if (daysParam) {
      const days = Math.min(365, Math.max(1, parseInt(daysParam, 10) || 0));
      if (days >= 1) {
        const createdAfter = new Date();
        createdAfter.setDate(createdAfter.getDate() - days);
        (baseWhere as Record<string, unknown>).createdAt = { gte: createdAfter };
      }
    }

    let where = baseWhere;
    if (stale) {
      const threshold = new Date();
      threshold.setDate(threshold.getDate() - staleDays);
      where = {
        ...baseWhere,
        pipelineStage: { notIn: ["hired", "rejected"] },
        OR: [
          { pipelineStageEnteredAt: { lte: threshold } },
          { pipelineStageEnteredAt: null, createdAt: { lte: threshold } },
        ],
      };
    }

    const [applicationsRaw, total] = await Promise.all([
      prisma.jobApplication.findMany({
        where: where as Prisma.JobApplicationWhereInput,
        orderBy: stale ? [{ pipelineStageEnteredAt: "asc" }, { createdAt: "asc" }] : { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          jobOffer: { select: { id: true, title: true, status: true, schedulingLinkUrl: true } },
          agency: { select: { id: true, name: true } },
          agencyFee: true,
          agencyRating: true,
          referredBy: {
            select: {
              id: true,
              recruiterProfile: { select: { firstName: true, lastName: true } },
            },
          },
          candidate: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              currentTitle: true,
              location: true,
              yearsOfExperience: true,
            },
          },
        },
      }),
      prisma.jobApplication.count({ where: where as Prisma.JobApplicationWhereInput }),
    ]);

    type Ref = { id: string; recruiterProfile?: { firstName: string; lastName: string } | null };
    const applications = applicationsRaw.map((app) => {
      const r = app.referredBy as Ref | null;
      const referredBy = r
        ? { id: r.id, firstName: r.recruiterProfile?.firstName ?? null, lastName: r.recruiterProfile?.lastName ?? null }
        : null;
      return { ...app, referredBy };
    });

    return NextResponse.json({
      applications,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      scope,
      hasCompany: !!profile.companyId,
      ...(stale ? { stale: true, staleDays } : {}),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des candidatures. Réessayez plus tard." }, { status: 500 });
  }
}
