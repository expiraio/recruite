import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { JobOfferDetail } from "@/components/dashboard/JobOfferDetail";
import {
  getCandidateProfileForMatch,
  getCandidateProfileForMatchReel,
  scoreOffer,
  normalizeMatchScore,
} from "@/lib/relevant-offers";
import { computeMatchReel, type WorkContext } from "@/lib/match-reel";
import { getSimilarOffers } from "@/lib/similar-offers";
import { getSalaryBenchmark } from "@/lib/salary-benchmark";

async function getOffer(id: string) {
  const res = await fetch(
    `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/job-offers/${id}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  return res.json();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) return { title: "Offre introuvable" };
  const company = offer.company?.companyName ?? "Entreprise";
  const location = offer.location ? ` · ${offer.location}` : "";
  return {
    title: `${offer.title} | ${company}${location}`,
    description:
      offer.description?.slice(0, 160)?.replace(/\s+/g, " ").trim() ??
      `Offre d'emploi : ${offer.title} chez ${company}.`,
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  const { id } = await params;
  const [offer, profile] = await Promise.all([
    getOffer(id),
    session?.user?.id ? getCandidateProfileForMatch(session.user.id) : null,
  ]);
  if (!offer) notFound();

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

  let matchReel: {
    overall: number;
    skillsScore: number;
    workContextScore: number;
    trajectoryScore: number;
    strengths: string[];
    concerns: string[];
    alerts: string[];
  } | undefined;
  if (session?.user?.id && offer) {
    const profileReel = await getCandidateProfileForMatchReel(session.user.id);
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
  }

  // Fetch similar offers after we have offer (need companyId)
  const similarOffers = await getSimilarOffers(id, offer.companyId ?? null, 4);

  const offerSalaryMid =
    offer.salaryMin != null && offer.salaryMax != null
      ? (offer.salaryMin + offer.salaryMax) / 2
      : offer.salaryMin ?? offer.salaryMax ?? undefined;
  const salaryBenchmark = await getSalaryBenchmark(
    offer.title,
    offer.location ?? null,
    offer.seniority ?? null,
    offerSalaryMid
  );

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
        <Link href="/dashboard/jobs" className="hover:text-[var(--foreground)]">
          Offres
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-[var(--foreground)]">{offer.title}</span>
      </nav>
      <JobOfferDetail
        offer={offer}
        matchScore={matchScore}
        matchReel={matchReel}
        similarOffers={similarOffers}
        salaryBenchmark={salaryBenchmark ?? undefined}
      />
    </div>
  );
}
