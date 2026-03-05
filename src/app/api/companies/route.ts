import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCandidateProfileForMatch, scoreOffer, normalizeMatchScore } from "@/lib/relevant-offers";

/**
 * GET /api/companies
 * List companies that have at least one published job offer (for candidates).
 * When the user is a candidate, each company includes matchScore (0-100) vs profile.
 */
export async function GET(request: Request) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    const role = (session?.user as { role?: string })?.role;
    const isCandidate = role === "candidate" && !!userId;
    const profile = isCandidate && userId ? await getCandidateProfileForMatch(userId) : null;

    const url = request.url ? new URL(request.url) : null;
    const limit = Math.min(50, parseInt(url?.searchParams.get("limit") ?? "20", 10) || 20);
    const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
    const skip = (page - 1) * limit;
    const industry = url?.searchParams.get("industry")?.trim() || null;
    const companySize = url?.searchParams.get("companySize")?.trim() || null;
    const sort = (url?.searchParams.get("sort") ?? "name_asc") as string;
    const excludeId = url?.searchParams.get("excludeId")?.trim() || null;
    const q = url?.searchParams.get("q")?.trim() || null;

    const companyIds = await prisma.jobOffer.findMany({
      where: { status: "published", companyId: { not: null } },
      select: { companyId: true },
      distinct: ["companyId"],
    });
    const initialIds = companyIds.map((c) => c.companyId).filter((id): id is string => id != null);
    if (initialIds.length === 0) {
      return NextResponse.json({ companies: [], total: 0, page: 1, totalPages: 0, industries: [], companySizes: [] });
    }

    let ids = initialIds;
    if (excludeId) ids = ids.filter((id) => id !== excludeId);
    if (ids.length === 0) {
      return NextResponse.json({ companies: [], total: 0, page: 1, totalPages: 0, industries: [], companySizes: [] });
    }

    const where: {
      id: { in: string[] };
      industry?: { equals: string; mode: "insensitive" };
      companySize?: string | null;
      OR?: Array<{ companyName?: object; industry?: object; description?: object }>;
    } = {
      id: { in: ids },
    };
    if (industry) where.industry = { equals: industry, mode: "insensitive" };
    if (companySize) where.companySize = companySize;
    if (q) {
      where.OR = [
        { companyName: { contains: q, mode: "insensitive" as const } },
        { industry: { contains: q, mode: "insensitive" as const } },
        { description: { contains: q, mode: "insensitive" as const } },
      ];
    }

    const orderBy = sort === "name_desc" ? { companyName: "desc" as const } : { companyName: "asc" as const };
    const sortByOffers = sort === "offers_desc" || sort === "offers_asc";
    const sortByMatch = sort === "match_desc" && !!profile;

    const [allMatchingIds, companiesRaw, total, publishedOffers, industriesRows, companySizesRows] = await Promise.all([
      sortByOffers || sortByMatch ? prisma.recruiterCompany.findMany({ where, select: { id: true } }) : [],
      sortByOffers || sortByMatch
        ? []
        : prisma.recruiterCompany.findMany({
            where,
            orderBy,
            skip,
            take: limit,
            select: {
              id: true,
              companyName: true,
              companyWebsite: true,
              industry: true,
              description: true,
              logoUrl: true,
              companySize: true,
            },
          }),
      prisma.recruiterCompany.count({ where }),
      prisma.jobOffer.findMany({
        where: { companyId: { in: ids }, status: "published" },
        select: { companyId: true },
      }),
      prisma.recruiterCompany.findMany({
        where: { id: { in: initialIds } },
        select: { industry: true },
      }),
      prisma.recruiterCompany.findMany({
        where: { id: { in: initialIds } },
        select: { companySize: true },
      }),
    ]);

    const industries: string[] = [...new Set(industriesRows.map((c) => c.industry).filter(Boolean))].sort() as string[];
    const companySizes: string[] = [...new Set(companySizesRows.map((c) => c.companySize).filter(Boolean))].sort() as string[];

    const countByCompany: Record<string, number> = {};
    for (const id of ids) countByCompany[id] = 0;
    for (const o of publishedOffers) {
      if (o.companyId) countByCompany[o.companyId] = (countByCompany[o.companyId] ?? 0) + 1;
    }

    let companies = companiesRaw as Array<{
      id: string;
      companyName: string;
      companyWebsite: string | null;
      industry: string | null;
      description: string | null;
      logoUrl: string | null;
      companySize: string | null;
    }>;

    /** When candidate is logged in and sorting by match, score all matching companies first. */
    const matchScoreByCompany: Record<string, number> = {};
    if (profile && sortByMatch && Array.isArray(allMatchingIds) && allMatchingIds.length > 0) {
      const companyIdsToScore = (allMatchingIds as { id: string }[]).map((c) => c.id);
      const offersForScore = await prisma.jobOffer.findMany({
        where: { companyId: { in: companyIdsToScore }, status: "published" },
        select: {
          companyId: true,
          title: true,
          description: true,
          location: true,
          seniority: true,
          workMode: true,
          skillsKeywords: true,
        },
      });
      const profileForScore = {
        currentTitle: profile.currentTitle ?? null,
        location: profile.location ?? null,
        seniority: profile.seniority ?? null,
        workMode: profile.workMode ?? null,
        skillNames: profile.skillNames ?? [],
      };
      for (const offer of offersForScore) {
        if (!offer.companyId) continue;
        const raw = scoreOffer(
          {
            title: offer.title,
            description: offer.description ?? "",
            location: offer.location,
            seniority: offer.seniority,
            workMode: offer.workMode,
            skillsKeywords: offer.skillsKeywords,
          },
          profileForScore
        );
        const normalized = normalizeMatchScore(raw);
        const current = matchScoreByCompany[offer.companyId];
        if (current == null || normalized > current) matchScoreByCompany[offer.companyId] = normalized;
      }
    }

    if (sortByOffers && Array.isArray(allMatchingIds) && allMatchingIds.length > 0) {
      const matchingIds = (allMatchingIds as { id: string }[]).map((c) => c.id);
      const sortedIds =
        sort === "offers_desc"
          ? [...matchingIds].sort((a, b) => (countByCompany[b] ?? 0) - (countByCompany[a] ?? 0))
          : [...matchingIds].sort((a, b) => (countByCompany[a] ?? 0) - (countByCompany[b] ?? 0));
      const pageIds = sortedIds.slice(skip, skip + limit);
      if (pageIds.length > 0) {
        const pageCompanies = await prisma.recruiterCompany.findMany({
          where: { id: { in: pageIds } },
          select: {
            id: true,
            companyName: true,
            companyWebsite: true,
            industry: true,
            description: true,
            logoUrl: true,
            companySize: true,
          },
        });
        const orderMap = Object.fromEntries(pageIds.map((id, i) => [id, i]));
        companies = [...pageCompanies].sort((a, b) => (orderMap[a.id] ?? 0) - (orderMap[b.id] ?? 0));
      } else {
        companies = [];
      }
    } else if (sortByMatch && Array.isArray(allMatchingIds) && allMatchingIds.length > 0) {
      const matchingIds = (allMatchingIds as { id: string }[]).map((c) => c.id);
      const sortedIds = [...matchingIds].sort(
        (a, b) => (matchScoreByCompany[b] ?? 0) - (matchScoreByCompany[a] ?? 0)
      );
      const pageIds = sortedIds.slice(skip, skip + limit);
      if (pageIds.length > 0) {
        const pageCompanies = await prisma.recruiterCompany.findMany({
          where: { id: { in: pageIds } },
          select: {
            id: true,
            companyName: true,
            companyWebsite: true,
            industry: true,
            description: true,
            logoUrl: true,
            companySize: true,
          },
        });
        const orderMap = Object.fromEntries(pageIds.map((id, i) => [id, i]));
        companies = [...pageCompanies].sort((a, b) => (orderMap[a.id] ?? 0) - (orderMap[b.id] ?? 0));
      } else {
        companies = [];
      }
    }

    if (profile && companies.length > 0 && (sortByOffers || !sortByMatch)) {
      const pageIds = companies.map((c) => c.id);
      const offersForScore = await prisma.jobOffer.findMany({
        where: { companyId: { in: pageIds }, status: "published" },
        select: {
          companyId: true,
          title: true,
          description: true,
          location: true,
          seniority: true,
          workMode: true,
          skillsKeywords: true,
        },
      });
      const profileForScore = {
        currentTitle: profile.currentTitle ?? null,
        location: profile.location ?? null,
        seniority: profile.seniority ?? null,
        workMode: profile.workMode ?? null,
        skillNames: profile.skillNames ?? [],
      };
      for (const offer of offersForScore) {
        if (!offer.companyId) continue;
        const raw = scoreOffer(
          {
            title: offer.title,
            description: offer.description ?? "",
            location: offer.location,
            seniority: offer.seniority,
            workMode: offer.workMode,
            skillsKeywords: offer.skillsKeywords,
          },
          profileForScore
        );
        const normalized = normalizeMatchScore(raw);
        const current = matchScoreByCompany[offer.companyId];
        if (current == null || normalized > current) matchScoreByCompany[offer.companyId] = normalized;
      }
    }

    const cleaned = companies.map((c) => ({
      ...c,
      publishedOffersCount: countByCompany[c.id] ?? 0,
      matchScore: profile ? (matchScoreByCompany[c.id] ?? null) : null,
    }));

    return NextResponse.json({
      companies: cleaned,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      industries,
      companySizes,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des entreprises. Réessayez." }, { status: 500 });
  }
}
