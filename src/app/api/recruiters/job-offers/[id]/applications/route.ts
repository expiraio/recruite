import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import type { JobApplicationStatus } from "@prisma/client";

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
    });
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });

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
      },
    });

    const masked = applications.map((app) => {
      const blind = app.blindMode && !app.identityRevealedAt;
      return {
        ...app,
        candidate: app.candidate
          ? {
              ...app.candidate,
              ...(blind
                ? {
                    firstName: "Candidat",
                    lastName: "#" + app.id.slice(-6).toUpperCase(),
                    location: app.candidate.location,
                    expectedSalaryMin: app.candidate.expectedSalaryMin,
                    expectedSalaryMax: app.candidate.expectedSalaryMax,
                  }
                : {}),
            }
          : null,
      };
    });

    return NextResponse.json({ applications: masked });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
