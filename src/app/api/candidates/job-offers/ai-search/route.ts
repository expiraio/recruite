import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCandidateProfileForMatch, scoreOffer, normalizeMatchScore } from "@/lib/relevant-offers";
import { parseJobSearchIntent } from "@/lib/job-search-ai";

/**
 * POST /api/candidates/job-offers/ai-search
 * Search job offers using natural language. Parses the query with Ollama (or fallback to title search) and returns matching offers.
 * Body: { query: string, page?: number, limit?: number }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const page = Math.max(1, typeof body.page === "number" ? body.page : parseInt(String(body.page), 10) || 1);
    const limit = Math.min(50, typeof body.limit === "number" ? body.limit : parseInt(String(body.limit), 10) || 20);
    const skip = (page - 1) * limit;

    const extracted = await parseJobSearchIntent(query || " ");
    const f = extracted ?? { title: query || null, location: null, employmentType: null, seniority: null, workMode: null, skillsKeywords: null };

    const where: {
      status: "published";
      companyId?: string;
      location?: object;
      title?: object;
      employmentType?: string;
      seniority?: string;
      workMode?: "remote" | "hybrid" | "onsite" | "flexible";
      AND?: object[];
    } = { status: "published" };

    const andConditions: object[] = [];

    if (f.title?.trim()) {
      const titleTerm = f.title.trim();
      andConditions.push({
        OR: [
          { title: { contains: titleTerm, mode: "insensitive" as const } },
          { description: { contains: titleTerm, mode: "insensitive" as const } },
        ],
      });
    }
    if (f.location?.trim()) {
      where.location = { contains: f.location.trim(), mode: "insensitive" };
    }
    if (f.employmentType?.trim()) where.employmentType = f.employmentType.trim();
    if (f.seniority?.trim()) where.seniority = f.seniority.trim();
    if (f.workMode?.trim()) where.workMode = f.workMode.trim() as "remote" | "hybrid" | "onsite" | "flexible";

    if (f.skillsKeywords?.trim()) {
      const terms = f.skillsKeywords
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

    const [list, total] = await Promise.all([
      prisma.jobOffer.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip,
        take: limit,
        include: {
          company: { select: { id: true, companyName: true, companyWebsite: true, logoUrl: true } },
          recruiter: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.jobOffer.count({ where }),
    ]);

    const offers = profile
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

    return NextResponse.json({
      offers,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      extractedFilters: f,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la recherche. Réessayez." }, { status: 500 });
  }
}
