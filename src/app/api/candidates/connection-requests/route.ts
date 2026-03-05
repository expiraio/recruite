import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/connection-requests
 * List pending connection requests received by the candidate.
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();

    const list = await prisma.recruiterConnection.findMany({
      where: { candidateId: profile.id, status: "pending" },
      orderBy: { requestedAt: "desc" },
      include: {
        recruiter: {
          include: {
            user: { select: { email: true } },
            company: { select: { companyName: true } },
          },
        },
      },
    });

    const requests = list.map((r) => ({
      id: r.id,
      message: r.message,
      requestedAt: r.requestedAt,
      recruiterName: ([r.recruiter.firstName, r.recruiter.lastName].filter(Boolean).join(" ") || r.recruiter.user?.email) ?? "Recruteur",
      companyName: r.recruiter.company?.companyName ?? null,
    }));
    return NextResponse.json({ requests });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Connection requests error:", e);
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
