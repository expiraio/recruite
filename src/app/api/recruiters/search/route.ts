import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { isEmbeddingEnabled } from "@/lib/embeddings";
import {
  getQueryEmbedding,
  findBySemanticSimilarity,
  DEFAULT_MIN_SIMILARITY,
  DEFAULT_SEMANTIC_LIMIT,
} from "@/lib/semantic-search";
import type { Prisma } from "@prisma/client";
import { computeMatch } from "@/lib/matching";
import { geocode } from "@/lib/geocoding";
import { haversineDistanceKm } from "@/lib/distance";

const searchSchema = z.object({
  keywords: z.string().max(500).optional(),
  skills: z.array(z.string()).optional(),
  skillsOptional: z.array(z.string()).optional(),
  skillsExcluded: z.array(z.string()).optional(),
  experienceMin: z.number().int().min(0).optional(),
  experienceMax: z.number().int().optional(),
  experienceYearsAtCurrentMin: z.number().int().min(0).optional(),
  experienceYearsAtCurrentMax: z.number().int().min(0).optional(),
  salaryMin: z.number().int().min(0).optional(),
  salaryMax: z.number().int().min(0).optional(),
  dailyRateMin: z.number().int().min(0).optional(),
  dailyRateMax: z.number().int().min(0).optional(),
  openToMissions: z.boolean().optional(),
  preferredCurrency: z.string().max(10).optional(),
  location: z.string().max(255).optional(),
  locations: z.array(z.string().max(255)).optional(),
  locationRadiusKm: z.number().int().min(0).optional(),
  seniority: z.array(z.string()).optional(),
  availability: z.array(z.string()).optional(),
  workMode: z.array(z.string()).optional(),
  languageIds: z.array(z.string()).optional(),
  companyNames: z.array(z.string()).optional(),
  industries: z.array(z.string().max(255)).optional(), // Secteur : filtre par centres d'intérêt candidat (secteurs)
  educationLevels: z.array(z.string()).optional(),
  certificationNames: z.array(z.string()).optional(),
  updatedInLastDays: z.number().int().min(1).max(365).optional(),
  sortBy: z.enum(["relevance", "experience", "lastUpdated", "matchScore", "semantic", "distance"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(50).optional(),
  useSemantic: z.boolean().optional(),
  minSimilarity: z.number().min(0).max(1).optional(),
  includeMatch: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = searchSchema.safeParse(body);
    const params = parsed.success ? parsed.data : {};
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { status: "active" };
    let searchCenter: { lat: number; lon: number; displayName: string } | null = null;
    let locationGeocodeFailed = false;
    if (params.updatedInLastDays != null) {
      const since = new Date();
      since.setDate(since.getDate() - params.updatedInLastDays);
      where.updatedAt = { gte: since };
    }
    if (params.keywords?.trim()) {
      const kw = params.keywords.trim();
      const textFields = [
        "firstName",
        "lastName",
        "currentTitle",
        "professionalSummary",
        "bio",
      ] as const;
      const makeContains = (term: string) =>
        Object.fromEntries(
          textFields.map((f) => [f, { contains: term, mode: "insensitive" }])
        );
      const segments = kw.split(/\s+OR\s+/i).map((s) => s.trim()).filter(Boolean);
      const excludeTerms: string[] = [];
      const segmentsProcessed = segments.map((seg) => {
        const parts = seg.split(/\s+/).filter(Boolean);
        const andTerms: string[] = [];
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].toUpperCase() === "NOT" && parts[i + 1]) {
            excludeTerms.push(parts[++i].trim());
            continue;
          }
          if (parts[i].startsWith("-") && parts[i].length > 1) {
            excludeTerms.push(parts[i].slice(1).trim());
            continue;
          }
          if (parts[i].startsWith("-") && parts[i].length === 1 && parts[i + 1]) {
            excludeTerms.push(parts[++i].trim());
            continue;
          }
          andTerms.push(parts[i]);
        }
        return andTerms.length ? andTerms : null;
      }).filter(Boolean) as string[][];
      const keywordOrSegments: Record<string, unknown>[] = [];
      for (const terms of segmentsProcessed) {
        if (terms.length === 0) continue;
        if (terms.length === 1) {
          keywordOrSegments.push({ OR: [makeContains(terms[0])] });
        } else {
          keywordOrSegments.push({
            AND: terms.map((term) => ({ OR: [makeContains(term)] })),
          });
        }
      }
      if (keywordOrSegments.length > 0) {
        const keywordCond =
          keywordOrSegments.length === 1
            ? keywordOrSegments[0]
            : { OR: keywordOrSegments };
        where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), keywordCond];
      }
      for (const term of excludeTerms) {
        if (!term) continue;
        where.AND = [
          ...(Array.isArray(where.AND) ? (where.AND as object[]) : []),
          {
            NOT: {
              OR: [makeContains(term)],
            },
          },
        ];
      }
    }
    if (params.experienceMin != null || params.experienceMax != null) {
      where.yearsOfExperience = {};
      if (params.experienceMin != null) (where.yearsOfExperience as Record<string, number>).gte = params.experienceMin;
      if (params.experienceMax != null) (where.yearsOfExperience as Record<string, number>).lte = params.experienceMax;
    }
    if (params.experienceYearsAtCurrentMin != null || params.experienceYearsAtCurrentMax != null) {
      const now = new Date();
      const expCurrentCond: { isCurrent: true; startDate?: { gte?: Date; lte?: Date } } = { isCurrent: true };
      if (params.experienceYearsAtCurrentMin != null) {
        const maxStart = new Date(now);
        maxStart.setFullYear(maxStart.getFullYear() - params.experienceYearsAtCurrentMin);
        expCurrentCond.startDate = { ...expCurrentCond.startDate, lte: maxStart };
      }
      if (params.experienceYearsAtCurrentMax != null) {
        const minStart = new Date(now);
        minStart.setFullYear(minStart.getFullYear() - params.experienceYearsAtCurrentMax);
        expCurrentCond.startDate = { ...expCurrentCond.startDate, gte: minStart };
      }
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), { experiences: { some: expCurrentCond } }];
    }
    if (params.locations?.length) {
      const trimmed = params.locations.map((l) => l.trim()).filter(Boolean);
      if (trimmed.length) {
        where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), {
          OR: trimmed.map((loc) => ({ location: { contains: loc, mode: "insensitive" as const } })),
        }];
      }
    } else if (params.location?.trim()) {
      const useRadius = params.locationRadiusKm != null && params.locationRadiusKm > 0;
      if (useRadius) {
        const center = await geocode(params.location.trim());
        if (center) {
          searchCenter = { lat: center.lat, lon: center.lon, displayName: center.displayName };
          const radiusKm = params.locationRadiusKm!;
          const ids = await prisma.$queryRaw<{ id: string }[]>`
            SELECT id FROM candidate_profiles
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL
            AND ( 6371 * acos( LEAST(1.0,
              cos(radians(latitude)) * cos(radians(${center.lat})) * cos(radians(${center.lon}) - radians(longitude))
              + sin(radians(latitude)) * sin(radians(${center.lat}))
            ) ) ) <= ${radiusKm}
          `;
          const idList = ids.map((r) => r.id);
          if (idList.length > 0) {
            where.id = { in: idList };
          } else {
            where.id = { in: [] };
          }
        } else {
          locationGeocodeFailed = true;
          where.location = { contains: params.location.trim(), mode: "insensitive" };
        }
      } else {
        where.location = { contains: params.location.trim(), mode: "insensitive" };
      }
    }
    if (params.seniority?.length) {
      where.seniority = { in: params.seniority };
    }
    if (params.availability?.length) {
      where.availability = { in: params.availability };
    }
    if (params.workMode?.length) {
      where.workMode = { in: params.workMode };
    }
    if (params.skills?.length) {
      const requiredSkillCond = params.skills.map((name) => ({
        skills: { some: { skill: { name } } },
      }));
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...requiredSkillCond];
    }
    if (params.skillsOptional?.length) {
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), {
        skills: { some: { skill: { name: { in: params.skillsOptional } } } },
      }];
    }
    if (params.skillsExcluded?.length) {
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), {
        skills: { none: { skill: { name: { in: params.skillsExcluded } } } },
      }];
    }
    if (params.salaryMin != null || params.salaryMax != null) {
      const salaryCond: Record<string, unknown>[] = [];
      if (params.salaryMin != null) salaryCond.push({ expectedSalaryMax: { gte: params.salaryMin } });
      if (params.salaryMax != null) salaryCond.push({ expectedSalaryMin: { lte: params.salaryMax } });
      if (salaryCond.length) {
        where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...salaryCond];
      }
    }
    if (params.dailyRateMin != null || params.dailyRateMax != null) {
      const tjmCond: Record<string, unknown>[] = [];
      if (params.dailyRateMin != null) tjmCond.push({ dailyRateMax: { gte: params.dailyRateMin } });
      if (params.dailyRateMax != null) tjmCond.push({ dailyRateMin: { lte: params.dailyRateMax } });
      if (tjmCond.length) {
        where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...tjmCond];
      }
    }
    if (params.openToMissions === true) {
      where.openToMissions = true;
    }
    if (params.preferredCurrency?.trim()) {
      where.preferredCurrency = params.preferredCurrency.trim();
    }
    if (params.languageIds?.length) {
      where.languages = {
        some: { languageId: { in: params.languageIds } },
      };
    }
    if (params.companyNames?.length) {
      const trimmed = params.companyNames.map((c) => c.trim()).filter(Boolean);
      if (trimmed.length) {
        where.experiences = {
          some: {
            OR: trimmed.map((name) => ({ companyName: { contains: name, mode: "insensitive" } })),
          },
        };
      }
    }
    if (params.industries?.length) {
      const trimmed = params.industries.map((i) => i.trim()).filter(Boolean);
      if (trimmed.length) {
        where.interests = { hasSome: trimmed };
      }
    }
    if (params.educationLevels?.length) {
      const trimmed = params.educationLevels.map((e) => e.trim()).filter(Boolean);
      if (trimmed.length) {
        where.education = {
          some: {
            OR: trimmed.map((level) => ({ degree: { contains: level, mode: "insensitive" } })),
          },
        };
      }
    }
    if (params.certificationNames?.length) {
      const trimmed = params.certificationNames.map((c) => c.trim()).filter(Boolean);
      if (trimmed.length) {
        where.certifications = {
          some: {
            OR: [
              ...trimmed.map((name) => ({ name: { contains: name, mode: "insensitive" } })),
              ...trimmed.map((name) => ({ issuingOrganization: { contains: name, mode: "insensitive" } })),
            ],
          },
        };
      }
    }

    const orderBy: Record<string, string> = {};
    switch (params.sortBy) {
      case "experience":
        orderBy.yearsOfExperience = params.sortOrder ?? "desc";
        break;
      case "lastUpdated":
        orderBy.updatedAt = params.sortOrder ?? "desc";
        break;
      case "matchScore":
        orderBy.profileCompleteness = params.sortOrder ?? "desc";
        break;
      case "semantic":
      case "relevance":
      default:
        orderBy.updatedAt = "desc";
    }

    const useSemantic =
      (params.useSemantic || params.sortBy === "semantic") &&
      !!params.keywords?.trim() &&
      isEmbeddingEnabled();
    const minSimilarity = params.minSimilarity ?? DEFAULT_MIN_SIMILARITY;

    const sortByDistance = params.sortBy === "distance" && searchCenter != null;
    const DISTANCE_SORT_CAP = 2000;

    let results: Awaited<ReturnType<typeof prisma.candidateProfile.findMany>>;
    let total: number;
    let semanticIds: string[] = [];

    if (sortByDistance) {
      const allWithCoords = await prisma.candidateProfile.findMany({
        where,
        select: { id: true, latitude: true, longitude: true },
        take: DISTANCE_SORT_CAP,
      });
      const withDistance = allWithCoords.map((r) => {
        const lat = r.latitude;
        const lon = r.longitude;
        const distanceKm =
          lat != null && lon != null && !Number.isNaN(lat) && !Number.isNaN(lon)
            ? Math.round(haversineDistanceKm(searchCenter!.lat, searchCenter!.lon, lat, lon) * 10) / 10
            : Infinity;
        return { id: r.id, distanceKm };
      });
      withDistance.sort((a, b) =>
        params.sortOrder === "asc" ? a.distanceKm - b.distanceKm : b.distanceKm - a.distanceKm
      );
      total = withDistance.length;
      const pageIds = withDistance.slice(skip, skip + limit).map((r) => r.id);
      const distanceMap = new Map(withDistance.map((r) => [r.id, r.distanceKm]));
      if (pageIds.length === 0) {
        results = [];
      } else {
        const rows = await prisma.candidateProfile.findMany({
          where: { id: { in: pageIds } },
          include: { skills: { include: { skill: true } } },
        });
        const orderMap = new Map(pageIds.map((id, i) => [id, i]));
        rows.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
        results = rows.map((r) => ({
          ...r,
          distanceKm: distanceMap.get(r.id) !== Infinity ? distanceMap.get(r.id) : undefined,
        })) as typeof results;
      }
    } else if (useSemantic) {
      const queryEmbeddingRes = await getQueryEmbedding(params.keywords!.trim());
      if (queryEmbeddingRes) {
        const semanticHits = await findBySemanticSimilarity(queryEmbeddingRes, {
          where: where as Prisma.CandidateProfileWhereInput,
          limit: 1000,
          minSimilarity,
          poolSize: DEFAULT_SEMANTIC_LIMIT,
        });
        semanticIds = semanticHits.map((h) => h.id);
        total = semanticHits.length;
        const pageHits = semanticHits.slice(skip, skip + limit);
        const ids = pageHits.map((h) => h.id);
        const scoreMap = new Map(pageHits.map((h) => [h.id, h.score]));
        const orderMap = new Map(ids.map((id, i) => [id, i]));
        const rows = await prisma.candidateProfile.findMany({
          where: { id: { in: ids } },
          include: { skills: { include: { skill: true } } },
        });
        rows.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
        results = rows.map((r) => ({
          ...r,
          similarityScore: scoreMap.get(r.id) ?? null,
        })) as typeof results;
      } else {
        const [r, t] = await Promise.all([
          prisma.candidateProfile.findMany({
            where,
            orderBy: Object.keys(orderBy).length ? orderBy : { updatedAt: "desc" },
            skip,
            take: limit,
            include: { skills: { include: { skill: true } } },
          }),
          prisma.candidateProfile.count({ where }),
        ]);
        results = r;
        total = t;
      }
    } else {
      const [r, t] = await Promise.all([
        prisma.candidateProfile.findMany({
          where,
          orderBy: Object.keys(orderBy).length ? orderBy : { updatedAt: "desc" },
          skip,
          take: limit,
          include: { skills: { include: { skill: true } } },
        }),
        prisma.candidateProfile.count({ where }),
      ]);
      results = r;
      total = t;
    }

    function addDistance<T extends { latitude?: number | null; longitude?: number | null }>(r: T): T & { distanceKm?: number } {
      if (!searchCenter) return r as T & { distanceKm?: number };
      const lat = r.latitude;
      const lon = r.longitude;
      if (lat != null && lon != null && !Number.isNaN(lat) && !Number.isNaN(lon)) {
        return { ...r, distanceKm: Math.round(haversineDistanceKm(searchCenter.lat, searchCenter.lon, lat, lon) * 10) / 10 };
      }
      return r as T & { distanceKm?: number };
    }
    if (!sortByDistance) {
      results = results.map((r) => addDistance(r)) as typeof results;
      if (params.sortBy === "distance" && searchCenter) {
        results.sort((a, b) => {
          const da = (a as { distanceKm?: number }).distanceKm ?? Infinity;
          const db = (b as { distanceKm?: number }).distanceKm ?? Infinity;
          return params.sortOrder === "asc" ? da - db : db - da;
        });
      }
    }

    const FACET_SAMPLE = 500;
    const facetWhere =
      semanticIds.length > 0
        ? { ...where, id: { in: semanticIds } }
        : where;

    let facetSample: { location: string | null; yearsOfExperience: number | null; skills: { skill: { name: string } }[] }[] = [];
    if (total > 0) {
      facetSample = await prisma.candidateProfile.findMany({
        where: facetWhere as object,
        take: FACET_SAMPLE,
        select: {
          location: true,
          yearsOfExperience: true,
          skills: { include: { skill: { select: { name: true } } } },
        },
      });
    }

    type FacetItem = { value: string; count: number };
    const skillsMap = new Map<string, number>();
    const locationsMap = new Map<string, number>();
    const experienceBuckets: Record<string, number> = { "0-2": 0, "3-5": 0, "6-10": 0, "10+": 0 };
    for (const row of facetSample) {
      if (row.location?.trim()) {
        const loc = row.location.trim();
            locationsMap.set(loc, (locationsMap.get(loc) ?? 0) + 1);
      }
      const y = row.yearsOfExperience ?? 0;
      if (y <= 2) experienceBuckets["0-2"]++;
      else if (y <= 5) experienceBuckets["3-5"]++;
      else if (y <= 10) experienceBuckets["6-10"]++;
      else experienceBuckets["10+"]++;
      for (const { skill } of row.skills ?? []) {
        if (skill?.name) {
          skillsMap.set(skill.name, (skillsMap.get(skill.name) ?? 0) + 1);
        }
      }
    }
    const skills: FacetItem[] = [...skillsMap.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
    const locations: FacetItem[] = [...locationsMap.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
    const experience: FacetItem[] = [
      { value: "0-2", count: experienceBuckets["0-2"] },
      { value: "3-5", count: experienceBuckets["3-5"] },
      { value: "6-10", count: experienceBuckets["6-10"] },
      { value: "10+", count: experienceBuckets["10+"] },
    ].filter((x) => x.count > 0);

    // Log search for analytics (recruiter searches tracking, top skills)
    void prisma.recruiterSearchLog
      .create({
        data: {
          recruiterProfileId: profile.id,
          companyId: profile.companyId ?? undefined,
          filters: {
            keywords: params.keywords ?? undefined,
            skills: params.skills ?? undefined,
            location: params.location ?? undefined,
            experienceMin: params.experienceMin,
            experienceMax: params.experienceMax,
            salaryMin: params.salaryMin,
            salaryMax: params.salaryMax,
            availability: params.availability,
            workMode: params.workMode,
          },
          resultCount: total,
        },
      })
      .catch((err: unknown) => console.error("Search log error:", err));

    const criteriaForMatch = params.includeMatch
      ? {
          skills: params.skills,
          skillsOptional: params.skillsOptional,
          skillsExcluded: params.skillsExcluded,
          experienceMin: params.experienceMin,
          experienceMax: params.experienceMax,
          location: params.location,
          salaryMin: params.salaryMin,
          salaryMax: params.salaryMax,
          availability: params.availability,
          workMode: params.workMode,
        }
      : null;

    if (criteriaForMatch && results.length > 0) {
      const enriched = results.map((r: Record<string, unknown>) => {
        const candidateForMatch = {
          yearsOfExperience: r.yearsOfExperience as number | null,
          location: r.location as string | null,
          expectedSalaryMin: r.expectedSalaryMin as number | null,
          expectedSalaryMax: r.expectedSalaryMax as number | null,
          availability: r.availability as string | null,
          workMode: r.workMode as string | null,
          skillNames: (r.skills as { skill: { name: string } }[] | undefined)?.map((s) => s.skill.name) ?? [],
        };
        const matchResult = computeMatch(candidateForMatch, criteriaForMatch);
        return { ...r, matchScore: matchResult.overallScore, matchExplanation: matchResult.explanation };
      });
      return NextResponse.json({
        results: enriched,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        facets: { skills, locations, experience },
        searchCenterDisplay: searchCenter ? { place: searchCenter.displayName, radiusKm: params.locationRadiusKm ?? undefined } : undefined,
        locationGeocodeFailed: locationGeocodeFailed || undefined,
      });
    }

    return NextResponse.json({
      results,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      facets: { skills, locations, experience },
      searchCenterDisplay: searchCenter ? { place: searchCenter.displayName, radiusKm: params.locationRadiusKm ?? undefined } : undefined,
      locationGeocodeFailed: locationGeocodeFailed || undefined,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Search error:", e);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
