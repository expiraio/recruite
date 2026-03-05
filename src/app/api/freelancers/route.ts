import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const WORK_MODES = ["remote", "hybrid", "onsite", "flexible"] as const;

/**
 * GET /api/freelancers
 * Public list of candidates open to missions (freelancers directory, Malt-style).
 * Query: skills (comma-separated), dailyRateMin, dailyRateMax, workMode, location (contains), page, limit.
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const skillsParam = url?.searchParams.get("skills")?.trim();
    const dailyRateMinParam = url?.searchParams.get("dailyRateMin");
    const dailyRateMaxParam = url?.searchParams.get("dailyRateMax");
    const workModeParam = url?.searchParams.get("workMode")?.trim();
    const locationParam = url?.searchParams.get("location")?.trim();
    const keywordsParam = url?.searchParams.get("keywords")?.trim();
    const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(6, parseInt(url?.searchParams.get("limit") ?? "12", 10) || 12));
    const skip = (page - 1) * limit;

    const where: {
      status: "active";
      openToMissions: true;
      dailyRateMin?: { lte?: number };
      dailyRateMax?: { gte?: number };
      workMode?: string;
      location?: object;
      AND?: object[];
    } = { status: "active", openToMissions: true };

    if (dailyRateMinParam != null && dailyRateMinParam !== "") {
      const min = parseInt(dailyRateMinParam, 10);
      if (!Number.isNaN(min)) {
        where.AND = where.AND ?? [];
        where.AND.push({ OR: [{ dailyRateMax: { gte: min } }, { dailyRateMax: null }] });
      }
    }
    if (dailyRateMaxParam != null && dailyRateMaxParam !== "") {
      const max = parseInt(dailyRateMaxParam, 10);
      if (!Number.isNaN(max)) {
        where.AND = where.AND ?? [];
        where.AND.push({ OR: [{ dailyRateMin: { lte: max } }, { dailyRateMin: null }] });
      }
    }
    if (workModeParam && WORK_MODES.includes(workModeParam as (typeof WORK_MODES)[number])) {
      where.workMode = workModeParam;
    }
    if (locationParam) {
      where.location = { contains: locationParam, mode: "insensitive" };
    }
    if (keywordsParam) {
      const terms = keywordsParam
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        where.AND = where.AND ?? [];
        where.AND.push({
          OR: [
            { currentTitle: { contains: terms[0], mode: "insensitive" } },
            { professionalSummary: { contains: terms[0], mode: "insensitive" } },
            ...terms.slice(0, 5).map((term) => ({
              skills: {
                some: { skill: { name: { contains: term, mode: "insensitive" } } },
              },
            })),
          ],
        });
      }
    }
    if (skillsParam) {
      const skillNames = skillsParam
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (skillNames.length > 0) {
        where.AND = where.AND ?? [];
        where.AND.push({
          skills: {
            some: { skill: { name: { in: skillNames } } },
          },
        });
      }
    }

    const [profiles, total] = await Promise.all([
      prisma.candidateProfile.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          currentTitle: true,
          location: true,
          dailyRateMin: true,
          dailyRateMax: true,
          workMode: true,
          preferredCurrency: true,
          openToMissionsNote: true,
          yearsOfExperience: true,
          profilePhotoUrl: true,
          skills: { take: 15, include: { skill: { select: { name: true } } } },
        },
      }),
      prisma.candidateProfile.count({ where }),
    ]);

    const items = profiles.map((p) => ({
      id: p.id,
      currentTitle: p.currentTitle,
      location: p.location,
      dailyRateMin: p.dailyRateMin,
      dailyRateMax: p.dailyRateMax,
      workMode: p.workMode,
      preferredCurrency: p.preferredCurrency,
      openToMissionsNote: p.openToMissionsNote,
      yearsOfExperience: p.yearsOfExperience,
      profilePhotoUrl: p.profilePhotoUrl,
      skills: (p.skills ?? []).map((s) => s.skill.name).filter(Boolean),
    }));

    return NextResponse.json({
      freelancers: items,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (e) {
    console.error("Freelancers API error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des freelances." }, { status: 500 });
  }
}
