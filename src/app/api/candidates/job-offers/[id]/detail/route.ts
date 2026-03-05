import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  getCandidateProfileForMatch,
  getCandidateProfileForMatchReel,
  scoreOffer,
  normalizeMatchScore,
} from "@/lib/relevant-offers";
import { computeMatchReel, type WorkContext } from "@/lib/match-reel";
import { getSimilarOffers } from "@/lib/similar-offers";
import { getSalaryBenchmark } from "@/lib/salary-benchmark";

/**
 * GET /api/candidates/job-offers/[id]/detail
 * Returns full detail for the job offer detail panel (offer + matchScore + matchReel + similarOffers + salaryBenchmark).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    if (role !== "candidate" || !session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id, status: "published" },
      include: {
        company: { select: { id: true, companyName: true, companyWebsite: true, description: true, logoUrl: true } },
        recruiter: { select: { firstName: true, lastName: true } },
        teamMembers: { orderBy: { displayOrder: "asc" } },
        preHireMissions: { where: { status: "open" }, orderBy: { deadline: "asc" } },
      },
    });

    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const userId = session.user.id;
    const [profile, profileReel] = await Promise.all([
      getCandidateProfileForMatch(userId),
      getCandidateProfileForMatchReel(userId),
    ]);

    const matchScore =
      profile != null
        ? normalizeMatchScore(
            scoreOffer(
              {
                title: offer.title,
                description: offer.description,
                location: offer.location,
                seniority: offer.seniority,
                workMode: offer.workMode,
                skillsKeywords: offer.skillsKeywords,
              },
              profile
            )
          )
        : undefined;

    let matchReel:
      | {
          overall: number;
          skillsScore: number;
          workContextScore: number;
          trajectoryScore: number;
          strengths: string[];
          concerns: string[];
          alerts: string[];
        }
      | undefined;

    if (profileReel) {
      const skillsScore =
        matchScore ??
        normalizeMatchScore(
          scoreOffer(
            {
              title: offer.title,
              description: offer.description,
              location: offer.location,
              seniority: offer.seniority,
              workMode: offer.workMode,
              skillsKeywords: offer.skillsKeywords,
            },
            profileReel
          )
        );
      const candidateWorkContext: WorkContext = {
        workStyle: (profileReel.workStyle ?? undefined) as WorkContext["workStyle"],
        workEnvironment: (profileReel.workEnvironment ?? undefined) as WorkContext["workEnvironment"],
        autonomyNeed: (profileReel.autonomyNeed ?? undefined) as WorkContext["autonomyNeed"],
        workPace: (profileReel.workPace ?? undefined) as WorkContext["workPace"],
      };
      const offerWorkContext: WorkContext = {
        workStyle: (offer.workStyle ?? undefined) as WorkContext["workStyle"],
        workEnvironment: (offer.workEnvironment ?? undefined) as WorkContext["workEnvironment"],
        autonomyNeed: (offer.autonomyNeed ?? undefined) as WorkContext["autonomyNeed"],
        workPace: (offer.workPace ?? undefined) as WorkContext["workPace"],
      };
      const result = computeMatchReel({
        skillsScore,
        candidateWorkContext,
        offerWorkContext,
        experiences: profileReel.experiences,
        offerLongTerm: undefined,
      });
      matchReel = {
        overall: result.overall,
        skillsScore: result.skillsScore,
        workContextScore: result.workContextScore,
        trajectoryScore: result.trajectoryScore,
        strengths: result.strengths,
        concerns: result.concerns,
        alerts: result.alerts,
      };
    }

    const [similarOffers, salaryBenchmark] = await Promise.all([
      getSimilarOffers(id, offer.companyId, 4),
      (() => {
        const offerSalaryMid =
          offer.salaryMin != null && offer.salaryMax != null
            ? (offer.salaryMin + offer.salaryMax) / 2
            : offer.salaryMin ?? offer.salaryMax ?? undefined;
        return getSalaryBenchmark(
          offer.title,
          offer.location ?? null,
          offer.seniority ?? null,
          offerSalaryMid
        );
      })(),
    ]);

    return NextResponse.json({
      offer,
      matchScore,
      matchReel,
      similarOffers,
      salaryBenchmark: salaryBenchmark ?? undefined,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'offre. Réessayez." }, { status: 500 });
  }
}
