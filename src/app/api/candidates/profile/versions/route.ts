import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const versions = await prisma.candidateProfileVersion.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, createdAt: true },
    });
    return NextResponse.json(versions.map((v) => ({ id: v.id, createdAt: v.createdAt.toISOString() })));
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des versions. Réessayez." }, { status: 500 });
  }
}
