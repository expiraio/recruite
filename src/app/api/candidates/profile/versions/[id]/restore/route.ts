import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";
import { applySnapshotToData } from "@/lib/profile-version";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const version = await prisma.candidateProfileVersion.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!version) return NextResponse.json({ error: "Version introuvable." }, { status: 404 });
    const snapshot = version.snapshot as Record<string, unknown>;
    const data = applySnapshotToData(snapshot);
    await prisma.candidateProfile.update({
      where: { id: profile.id },
      data,
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { profileCompleteness: completeness },
      });
    }
    return NextResponse.json({ message: "Version restaurée" });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Restore failed" }, { status: 500 });
  }
}
