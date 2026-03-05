import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/connections
 * List connections: accepted (connected) and pending (sent, awaiting response).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();

    const statusFilter = request.url ? new URL(request.url).searchParams.get("status") : null; // "accepted" | "pending" | omit = all

    const where: { recruiterId: string; status?: "pending" | "accepted" | "declined" } = {
      recruiterId: profile.id,
    };
    if (statusFilter === "accepted" || statusFilter === "pending") {
      where.status = statusFilter;
    }

    const list = await prisma.recruiterConnection.findMany({
      where,
      orderBy: [{ status: "asc" }, { requestedAt: "desc" }],
      include: {
        candidate: {
          select: {
            id: true,
            userId: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
            location: true,
            yearsOfExperience: true,
            seniority: true,
            profilePhotoUrl: true,
          },
        },
      },
    });

    const accepted = list.filter((c: { status: string }) => c.status === "accepted");
    const pending = list.filter((c: { status: string }) => c.status === "pending");

    return NextResponse.json({
      connections: list,
      accepted,
      pending,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Connections list error:", e);
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
