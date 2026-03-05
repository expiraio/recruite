import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";
import { ProficiencyLevel } from "@prisma/client";

const postSchema = z.object({
  skillName: z.string().min(1).max(100),
  proficiencyLevel: z.nativeEnum(ProficiencyLevel).nullable().optional(),
  isPrimary: z.boolean().optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.candidateSkill.findMany({
      where: { candidateId: profile.id },
      include: { skill: true },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const name = parsed.data.skillName.trim();
    const skill = await prisma.skill.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    const existing = await prisma.candidateSkill.findUnique({
      where: { candidateId_skillId: { candidateId: profile.id, skillId: skill.id } },
    });
    if (existing) return NextResponse.json(existing);
    const cs = await prisma.candidateSkill.create({
      data: {
        candidateId: profile.id,
        skillId: skill.id,
        proficiencyLevel: parsed.data.proficiencyLevel ?? undefined,
        isPrimary: parsed.data.isPrimary ?? false,
      },
      include: { skill: true },
    });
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
    return NextResponse.json(cs);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création de la compétence. Réessayez." }, { status: 500 });
  }
}
