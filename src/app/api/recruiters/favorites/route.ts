import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const url = new URL(request.url);
    if (url.searchParams.get("ids") === "1") {
      const rows = await prisma.recruiterFavorite.findMany({
        where: { recruiterId: profile.id },
        select: { candidateId: true },
      });
      return NextResponse.json({ candidateIds: rows.map((r) => r.candidateId) });
    }
    const list = await prisma.recruiterFavorite.findMany({
      where: { recruiterId: profile.id },
      include: {
        candidate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
            location: true,
            yearsOfExperience: true,
            professionalSummary: true,
            skills: { include: { skill: true } },
          },
        },
      },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des favoris. Réessayez." }, { status: 500 });
  }
}
