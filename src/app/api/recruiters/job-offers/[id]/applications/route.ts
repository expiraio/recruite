import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import type { JobApplicationStatus } from "@prisma/client";

const DEFAULT_STAGE_ORDER: Record<string, number> = {
  viewed: 0,
  shortlisted: 1,
  interview: 2,
  offer: 3,
  hired: 4,
  rejected: 5,
};

function getStageOrder(
  stage: string | null,
  pipelineStages: Array<{ value: string; label: string; displayOrder: number }> | null
): number {
  if (!stage) return -1;
  if (pipelineStages?.length) {
    const found = pipelineStages.find((s) => s.value === stage);
    return found != null ? found.displayOrder : 999;
  }
  return DEFAULT_STAGE_ORDER[stage] ?? 999;
}

/**
 * GET /api/recruiters/job-offers/[id]/applications
 * List applications (candidates who saved or applied) for this offer.
 * Query: status=applied|saved (optional), sort=date|name (optional, default date).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;
    const url = request.url ? new URL(request.url) : null;
    const statusParam = url?.searchParams.get("status") ?? null;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      select: { id: true, anonymousUntilStage: true, pipelineStages: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const where: { jobOfferId: string; status?: JobApplicationStatus } = { jobOfferId };
    if (statusParam === "applied" || statusParam === "saved") where.status = statusParam as JobApplicationStatus;

    const applications = await prisma.jobApplication.findMany({
      where,
      orderBy: [{ status: "desc" }, { createdAt: "desc" }],
      include: {
        candidate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
            location: true,
            yearsOfExperience: true,
            expectedSalaryMin: true,
            expectedSalaryMax: true,
          },
        },
        agency: { select: { id: true, name: true } },
        agencyFee: true,
        agencyRating: true,
        referredBy: {
          select: {
            id: true,
            recruiterProfile: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    const masked = applications.map((app) => {
      const blind = app.blindMode && !app.identityRevealedAt;
      const offerWithStages = offer as { anonymousUntilStage?: string | null; pipelineStages?: Array<{ value: string; label: string; displayOrder: number }> | null };
      const pipelineStages = offerWithStages.pipelineStages ?? null;
      const anonymousUntil = offerWithStages.anonymousUntilStage ?? null;
      const anonymousByStage =
        !!anonymousUntil &&
        !app.identityRevealedAt &&
        getStageOrder(app.pipelineStage, pipelineStages) < getStageOrder(anonymousUntil, pipelineStages);
      const mask = blind || anonymousByStage;
      const r = app.referredBy;
      const referredBy = r
        ? {
            id: r.id,
            firstName: (r as { recruiterProfile?: { firstName: string; lastName: string } | null }).recruiterProfile?.firstName ?? null,
            lastName: (r as { recruiterProfile?: { firstName: string; lastName: string } | null }).recruiterProfile?.lastName ?? null,
          }
        : null;
      return {
        ...app,
        referredBy,
        candidate: app.candidate
          ? {
              ...app.candidate,
              ...(mask
                ? {
                    firstName: blind
                      ? "Candidat"
                      : (app.candidate.firstName?.[0] ?? "").toUpperCase() || "?",
                    lastName: blind
                      ? "#" + app.id.slice(-6).toUpperCase()
                      : (app.candidate.lastName?.[0] ?? "").toUpperCase() || "?",
                    ...(blind
                      ? {
                          location: app.candidate.location,
                          expectedSalaryMin: app.candidate.expectedSalaryMin,
                          expectedSalaryMax: app.candidate.expectedSalaryMax,
                        }
                      : {}),
                  }
                : {}),
            }
          : null,
      };
    });

    return NextResponse.json({ applications: masked });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des candidatures. Réessayez." }, { status: 500 });
  }
}
