import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { computeMatch, type MatchCriteria } from "@/lib/matching";
import { getCachedMatch, setCachedMatch } from "@/lib/matching-cache";
import { computeMatchReel, type WorkContext } from "@/lib/match-reel";

/**
 * GET: match candidate against criteria (query params).
 * Query param offerId (optional): include Match Réel score vs this offer.
 * POST: same with criteria in body (for complex filters). Body may include offerId.
 * Returns overallScore, subScores, explanation, strengths, concerns, recommendations.
 * When offerId is set, also returns matchReel: { overall, skillsScore, workContextScore, trajectoryScore, alerts, strengths, concerns }.
 */
function parseCriteriaFromQuery(searchParams: URLSearchParams): MatchCriteria {
  const getNum = (k: string) => {
    const v = searchParams.get(k);
    if (v === null || v === "") return undefined;
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? undefined : n;
  };
  const getArr = (k: string) => {
    const v = searchParams.get(k);
    if (!v) return undefined;
    return v.split(",").map((s) => s.trim()).filter(Boolean);
  };
  return {
    skills: getArr("skills"),
    skillsOptional: getArr("skillsOptional"),
    skillsExcluded: getArr("skillsExcluded"),
    experienceMin: getNum("experienceMin"),
    experienceMax: getNum("experienceMax"),
    location: searchParams.get("location") || undefined,
    salaryMin: getNum("salaryMin"),
    salaryMax: getNum("salaryMax"),
    availability: getArr("availability"),
    workMode: getArr("workMode"),
    languageIds: getArr("languageIds"),
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;
    const { searchParams } = new URL(request.url);
    const criteria = parseCriteriaFromQuery(searchParams);
    const offerId = searchParams.get("offerId");

    const candidatePromise = prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
      select: {
        yearsOfExperience: true,
        location: true,
        expectedSalaryMin: true,
        expectedSalaryMax: true,
        availability: true,
        workMode: true,
        workStyle: true,
        workEnvironment: true,
        autonomyNeed: true,
        workPace: true,
        skills: { select: { skill: { select: { name: true } } } },
        languages: { select: { languageId: true } },
        experiences: { select: { startDate: true, endDate: true, isCurrent: true } },
      },
    });
    const offerPromise =
      offerId ?
        prisma.jobOffer.findFirst({
          where: { id: offerId, recruiterId: profile.id },
          select: { workStyle: true, workEnvironment: true, autonomyNeed: true, workPace: true },
        })
      : Promise.resolve(null);

    const [candidate, offer] = await Promise.all([candidatePromise, offerPromise]);
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    const candidateForMatch = {
      yearsOfExperience: candidate.yearsOfExperience,
      location: candidate.location,
      expectedSalaryMin: candidate.expectedSalaryMin,
      expectedSalaryMax: candidate.expectedSalaryMax,
      availability: candidate.availability,
      workMode: candidate.workMode,
      skillNames: candidate.skills?.map((s) => s.skill.name) ?? [],
      languageIds: candidate.languages?.map((l) => l.languageId) ?? [],
    };

    const criteriaObj = criteria as Record<string, unknown>;
    const cached = getCachedMatch(candidateId, criteriaObj);
    let result = cached ?? (() => {
      const r = computeMatch(candidateForMatch, criteria);
      setCachedMatch(candidateId, criteriaObj, r);
      return r;
    })();

    if (offerId && offer != null) {
      const candidateWorkContext: WorkContext = {
        workStyle: candidate.workStyle,
        workEnvironment: candidate.workEnvironment,
        autonomyNeed: candidate.autonomyNeed,
        workPace: candidate.workPace,
      };
      const offerWorkContext: WorkContext = {
        workStyle: offer.workStyle,
        workEnvironment: offer.workEnvironment,
        autonomyNeed: offer.autonomyNeed,
        workPace: offer.workPace,
      };
      const skillsScore = result.subScores?.skills ?? result.overallScore ?? 0;
      const matchReel = computeMatchReel({
        skillsScore,
        candidateWorkContext,
        offerWorkContext,
        experiences: candidate.experiences ?? [],
        offerLongTerm: undefined,
      });
      result = { ...result, matchReel };
    }

    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Match error:", e);
    return NextResponse.json({ error: "Match failed" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;
    const body = await request.json().catch(() => ({}));
    const criteria: MatchCriteria = {
      skills: Array.isArray(body.skills) ? body.skills : undefined,
      skillsOptional: Array.isArray(body.skillsOptional) ? body.skillsOptional : undefined,
      skillsExcluded: Array.isArray(body.skillsExcluded) ? body.skillsExcluded : undefined,
      experienceMin: typeof body.experienceMin === "number" ? body.experienceMin : undefined,
      experienceMax: typeof body.experienceMax === "number" ? body.experienceMax : undefined,
      location: typeof body.location === "string" ? body.location : undefined,
      salaryMin: typeof body.salaryMin === "number" ? body.salaryMin : undefined,
      salaryMax: typeof body.salaryMax === "number" ? body.salaryMax : undefined,
      availability: Array.isArray(body.availability) ? body.availability : undefined,
      workMode: Array.isArray(body.workMode) ? body.workMode : undefined,
      languageIds: Array.isArray(body.languageIds) ? body.languageIds : undefined,
    };
    const offerId = typeof body.offerId === "string" ? body.offerId : null;

    const candidatePromise = prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
      select: {
        yearsOfExperience: true,
        location: true,
        expectedSalaryMin: true,
        expectedSalaryMax: true,
        availability: true,
        workMode: true,
        workStyle: true,
        workEnvironment: true,
        autonomyNeed: true,
        workPace: true,
        skills: { select: { skill: { select: { name: true } } } },
        languages: { select: { languageId: true } },
        experiences: { select: { startDate: true, endDate: true, isCurrent: true } },
      },
    });
    const offerPromise =
      offerId
        ? prisma.jobOffer.findFirst({
            where: { id: offerId, recruiterId: profile.id },
            select: { workStyle: true, workEnvironment: true, autonomyNeed: true, workPace: true },
          })
        : Promise.resolve(null);

    const [candidate, offer] = await Promise.all([candidatePromise, offerPromise]);
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    const candidateForMatch = {
      yearsOfExperience: candidate.yearsOfExperience,
      location: candidate.location,
      expectedSalaryMin: candidate.expectedSalaryMin,
      expectedSalaryMax: candidate.expectedSalaryMax,
      availability: candidate.availability,
      workMode: candidate.workMode,
      skillNames: candidate.skills?.map((s) => s.skill.name) ?? [],
      languageIds: candidate.languages?.map((l) => l.languageId) ?? [],
    };

    const criteriaObj = criteria as Record<string, unknown>;
    const cached = getCachedMatch(candidateId, criteriaObj);
    let result = cached ?? (() => {
      const r = computeMatch(candidateForMatch, criteria);
      setCachedMatch(candidateId, criteriaObj, r);
      return r;
    })();

    if (offerId && offer != null) {
      const candidateWorkContext: WorkContext = {
        workStyle: candidate.workStyle,
        workEnvironment: candidate.workEnvironment,
        autonomyNeed: candidate.autonomyNeed,
        workPace: candidate.workPace,
      };
      const offerWorkContext: WorkContext = {
        workStyle: offer.workStyle,
        workEnvironment: offer.workEnvironment,
        autonomyNeed: offer.autonomyNeed,
        workPace: offer.workPace,
      };
      const skillsScore = result.subScores?.skills ?? result.overallScore ?? 0;
      const matchReel = computeMatchReel({
        skillsScore,
        candidateWorkContext,
        offerWorkContext,
        experiences: candidate.experiences ?? [],
        offerLongTerm: undefined,
      });
      result = { ...result, matchReel };
    }

    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Match error:", e);
    return NextResponse.json({ error: "Match failed" }, { status: 500 });
  }
}
