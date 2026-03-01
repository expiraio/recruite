import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import type { JobApplicationStatus } from "@prisma/client";

/**
 * GET /api/recruiters/applications
 * List all job applications for the recruiter's offers (across all offers).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();

    const url = request.url ? new URL(request.url) : null;
    const status = url?.searchParams.get("status") ?? null; // applied | saved
    const offerId = url?.searchParams.get("offerId") ?? null; // filter by job offer
    const limit = Math.min(100, parseInt(url?.searchParams.get("limit") ?? "50", 10) || 50);
    const page = Math.max(1, parseInt(url?.searchParams.get("page") ?? "1", 10) || 1);
    const skip = (page - 1) * limit;

    const where: { jobOffer: { recruiterId: string }; jobOfferId?: string; status?: JobApplicationStatus } = {
      jobOffer: { recruiterId: profile.id },
    };
    if (offerId) where.jobOfferId = offerId;
    if (status === "applied" || status === "saved") where.status = status as JobApplicationStatus;

    const [applications, total] = await Promise.all([
      prisma.jobApplication.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          jobOffer: { select: { id: true, title: true, status: true } },
          candidate: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              currentTitle: true,
              location: true,
              yearsOfExperience: true,
            },
          },
        },
      }),
      prisma.jobApplication.count({ where }),
    ]);

    return NextResponse.json({
      applications,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
