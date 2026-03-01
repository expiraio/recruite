import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

/**
 * DELETE: remove CV from candidate profile (clear file reference).
 * Does not delete the file from disk.
 */
export async function DELETE() {
  try {
    const { profile } = await requireCandidate();
    await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: {
        cvFileUrl: null,
        cvFileName: null,
        cvParsedAt: null,
        cvParsingStatus: null,
        cvExtractedText: null,
        aiSummary: null,
        aiSkillsExtracted: Prisma.JsonNull,
        aiProfileScore: null,
      } as Prisma.CandidateProfileUpdateInput,
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({ where: { id: profile.id }, data: { profileCompleteness: completeness } });
    }
    return NextResponse.json({ message: "CV supprimé" });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
