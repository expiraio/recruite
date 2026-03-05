import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCandidateProfileForMatch, scoreOffer, normalizeMatchScore } from "@/lib/relevant-offers";
import { isValidTimezone } from "@/lib/timezones";
import type { WorkMode } from "@prisma/client";

const WORK_MODES: WorkMode[] = ["remote", "hybrid", "onsite", "flexible"];

/**
 * GET /api/job-offers
 * List published job offers (for candidates and public).
 * Optional filters: companyId, location, title, employmentType, seniority, workMode, timezone, salaryMin, salaryMax, skillsKeywords.
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const companyId = url?.searchParams.get("companyId") ?? null;
    const city = url?.searchParams.get("city") ?? null;
    const location = url?.searchParams.get("location") ?? null;
    const title = url?.searchParams.get("title") ?? null;
    const employmentType = url?.searchParams.get("employmentType") ?? null;
    const seniority = url?.searchParams.get("seniority") ?? null;
    const workMode = url?.searchParams.get("workMode") ?? null;
    const timezoneParam = url?.searchParams.get("timezone")?.trim() ?? null;
    const salaryMinParam = url?.searchParams.get("salaryMin");
    const salaryMaxParam = url?.searchParams.get("salaryMax");
    const skillsKeywordsParam = url?.searchParams.get("skillsKeywords")?.trim() ?? null;
    const scoreMinParam = url?.searchParams.get("scoreMin"); // 50 | 75 | 90 (candidate only)
    const scoutParam = url?.searchParams.get("scout"); // "1" | "true" = only scout offers (public + candidate)
    const limit = Math.min(50, parseInt(url?.searchParams.get("limit") ?? "20", 10) || 20);
    const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
    const skip = (page - 1) * limit;

    const salaryMin = salaryMinParam != null && salaryMinParam !== "" ? parseInt(salaryMinParam, 10) : null;
    const salaryMax = salaryMaxParam != null && salaryMaxParam !== "" ? parseInt(salaryMaxParam, 10) : null;

    const where: {
      status: "published";
      companyId?: string;
      city?: string;
      location?: object;
      title?: object;
      employmentType?: string;
      seniority?: string;
      workMode?: WorkMode;
      scout?: boolean;
      AND?: object[];
    } = { status: "published" };
    if (companyId) where.companyId = companyId;
    if (city?.trim()) where.city = city.trim();
    if (location?.trim()) where.location = { contains: location.trim(), mode: "insensitive" };
    if (title?.trim()) where.title = { contains: title.trim(), mode: "insensitive" };
    if (employmentType?.trim()) where.employmentType = employmentType.trim();
    if (seniority?.trim()) where.seniority = seniority.trim();
    const workModeParam = workMode?.trim();
    if (workModeParam && WORK_MODES.includes(workModeParam as WorkMode)) where.workMode = workModeParam as WorkMode;
    if (scoutParam === "1" || scoutParam === "true") where.scout = true;
    const andConditions: object[] = [];
    // Fuseau horaire : offres compatibles (sans préférence ou ciblant ce fuseau)
    if (timezoneParam && isValidTimezone(timezoneParam)) {
      andConditions.push({
        OR: [{ timezone: null }, { timezone: timezoneParam }],
      });
    }

    if (salaryMin != null && !Number.isNaN(salaryMin)) {
      andConditions.push({
        OR: [{ salaryMax: { gte: salaryMin } }, { salaryMax: null }],
      });
    }
    if (salaryMax != null && !Number.isNaN(salaryMax)) {
      andConditions.push({
        OR: [{ salaryMin: { lte: salaryMax } }, { salaryMin: null }],
      });
    }

    if (skillsKeywordsParam) {
      const terms = skillsKeywordsParam
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        andConditions.push({
          OR: terms.map((term) => ({
            skillsKeywords: { contains: term, mode: "insensitive" as const },
          })),
        });
      }
    }

    if (andConditions.length > 0) where.AND = andConditions;

    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    const isCandidate = role === "candidate" && !!session?.user?.id;
    const profile = isCandidate ? await getCandidateProfileForMatch(session!.user!.id) : null;

    const scoreMin = scoreMinParam === "50" || scoreMinParam === "75" || scoreMinParam === "90"
      ? parseInt(scoreMinParam, 10)
      : null;

    const CAP_SCORED = 2000; // when filtering by score, fetch up to this many, then filter and paginate in memory
    const needScoreFilter = isCandidate && scoreMin != null;

    const [list, totalUnfiltered] = await Promise.all([
      prisma.jobOffer.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip: needScoreFilter ? 0 : skip,
        take: needScoreFilter ? CAP_SCORED : limit,
        include: {
          company: { select: { id: true, companyName: true, companyWebsite: true, logoUrl: true } },
          recruiter: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.jobOffer.count({ where }),
    ]);

    let offers = profile
      ? list.map((offer) => {
          const rawScore = scoreOffer(
            {
              title: offer.title,
              description: offer.description,
              location: offer.location,
              seniority: offer.seniority,
              workMode: offer.workMode,
              skillsKeywords: offer.skillsKeywords,
            },
            profile
          );
          return { ...offer, matchScore: normalizeMatchScore(rawScore) };
        })
      : list;

    let total = totalUnfiltered;
    if (needScoreFilter && offers.length > 0) {
      const filtered = offers.filter((o) => {
        const score = (o as unknown as { matchScore?: number }).matchScore;
        return score != null && score >= scoreMin!;
      });
      total = filtered.length;
      const start = (page - 1) * limit;
      offers = filtered.slice(start, start + limit);
    }

    return NextResponse.json({
      offers,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des offres. Réessayez." }, { status: 500 });
  }
}
