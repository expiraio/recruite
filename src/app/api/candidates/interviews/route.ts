import { NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

/** GET /api/candidates/interviews - list interviews for the current candidate */
export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const interviews = await prisma.interview.findMany({
      where: { candidateProfileId: profile.id },
      include: {
        recruiter: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { scheduledAt: "asc" },
    });
    return NextResponse.json(
      interviews.map((i) => ({
        id: i.id,
        recruiterProfileId: i.recruiterProfileId,
        recruiter: i.recruiter,
        scheduledAt: i.scheduledAt.toISOString(),
        endAt: i.endAt.toISOString(),
        durationMinutes: i.durationMinutes,
        title: i.title,
        status: i.status,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
