import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/connections
 * List accepted connections (recruiters) for the candidate (for messaging).
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();

    const list = await prisma.recruiterConnection.findMany({
      where: { candidateId: profile.id, status: "accepted" },
      orderBy: { respondedAt: "desc" },
      include: {
        recruiter: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            company: { select: { companyName: true } },
          },
        },
      },
    });

    const connections = list.map((c) => ({
      id: c.id,
      recruiterUserId: c.recruiter.userId,
      recruiterName: [c.recruiter.firstName, c.recruiter.lastName].filter(Boolean).join(" ") || "Recruteur",
      companyName: c.recruiter.company?.companyName ?? null,
    }));

    return NextResponse.json({ connections });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des connexions. Réessayez." }, { status: 500 });
  }
}
