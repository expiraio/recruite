import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/company/recruiters
 * List recruiters in the same company (for approval workflow approver dropdown).
 * Excludes the current user.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ recruiters: [] });
    }
    const recruiters = await prisma.recruiterProfile.findMany({
      where: {
        companyId: profile.companyId,
        id: { not: profile.id },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    });
    return NextResponse.json({ recruiters });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des recruteurs. Réessayez." }, { status: 500 });
  }
}
