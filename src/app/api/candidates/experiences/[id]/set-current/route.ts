import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const exp = await prisma.experience.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!exp) return NextResponse.json({ error: "Expérience introuvable." }, { status: 404 });
    await prisma.$transaction([
      prisma.experience.updateMany({
        where: { candidateId: profile.id },
        data: { isCurrent: false },
      }),
      prisma.experience.update({
        where: { id },
        data: { isCurrent: true },
      }),
    ]);
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { profileCompleteness: calculateProfileCompleteness(full) },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour. Réessayez." }, { status: 500 });
  }
}
