import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

/**
 * GET: return suggested profile fields from last CV analysis (aiSummary, aiSkillsExtracted, first line of cvExtractedText).
 */
export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const p = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      select: { aiSummary: true, aiSkillsExtracted: true, cvExtractedText: true },
    });
    if (!p) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });

    const skills = Array.isArray(p.aiSkillsExtracted)
      ? (p.aiSkillsExtracted as string[]).filter((s) => typeof s === "string" && s.trim().length > 0)
      : [];

    let currentTitle: string | null = null;
    if (p.cvExtractedText?.trim()) {
      const firstLine = p.cvExtractedText.trim().split(/\n/)[0]?.trim();
      if (firstLine && firstLine.length <= 255) currentTitle = firstLine;
    }

    return NextResponse.json({
      professionalSummary: p.aiSummary ?? null,
      currentTitle,
      skills,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des suggestions. Réessayez." }, { status: 500 });
  }
}

const applySchema = z.object({
  professionalSummary: z.string().max(5000).nullable().optional(),
  currentTitle: z.string().max(255).nullable().optional(),
  skillNames: z.array(z.string().min(1).max(100)).optional(),
});

/**
 * POST: apply CV suggestions to profile (merge into profile, add skills by name).
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const { professionalSummary, currentTitle, skillNames } = parsed.data;

    const updates: Record<string, unknown> = {};
    if (professionalSummary !== undefined) updates.professionalSummary = professionalSummary;
    if (currentTitle !== undefined) updates.currentTitle = currentTitle;
    if (Object.keys(updates).length > 0) {
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: updates,
      });
    }

    if (skillNames?.length) {
      const normalized = [...new Set(skillNames.map((n) => n.trim()).filter(Boolean))];
      for (const name of normalized) {
        const skill = await prisma.skill.upsert({
          where: { name },
          create: { name },
          update: {},
        });
        await prisma.candidateSkill.upsert({
          where: {
            candidateId_skillId: { candidateId: profile.id, skillId: skill.id },
          },
          create: { candidateId: profile.id, skillId: skill.id },
          update: {},
        });
      }
    }

    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { profileCompleteness: completeness },
      });
    }

    const updated = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
    });
    return NextResponse.json({ message: "Suggestions applied", profile: updated });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Apply CV suggestions error:", e);
    return NextResponse.json({ error: "Apply failed" }, { status: 500 });
  }
}
