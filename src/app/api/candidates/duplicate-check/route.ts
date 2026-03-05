import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/**
 * GET /api/candidates/duplicate-check
 * Returns whether another candidate profile exists with the same first + last name (case-insensitive), excluding the current user.
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const first = (profile.firstName ?? "").trim().toLowerCase();
    const last = (profile.lastName ?? "").trim().toLowerCase();
    if (!first || !last) {
      return NextResponse.json({ hasPotentialDuplicate: false, count: 0 });
    }
    const count = await prisma.candidateProfile.count({
      where: {
        id: { not: profile.id },
        firstName: { equals: profile.firstName, mode: "insensitive" },
        lastName: { equals: profile.lastName, mode: "insensitive" },
      },
    });
    return NextResponse.json({
      hasPotentialDuplicate: count > 0,
      count,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Duplicate check error:", e);
    return NextResponse.json({ error: "Erreur lors de la vérification. Réessayez." }, { status: 500 });
  }
}
