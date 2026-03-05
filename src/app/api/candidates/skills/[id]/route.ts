import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";
import { ProficiencyLevel } from "@prisma/client";

const patchSchema = z.object({
  proficiencyLevel: z.nativeEnum(ProficiencyLevel).nullable().optional(),
  isPrimary: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cs = await prisma.candidateSkill.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!cs) return NextResponse.json({ error: "Compétence introuvable." }, { status: 404 });
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const updated = await prisma.candidateSkill.update({
      where: { id },
      data: parsed.data,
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
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cs = await prisma.candidateSkill.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!cs) return NextResponse.json({ error: "Compétence introuvable." }, { status: 404 });
    await prisma.candidateSkill.delete({ where: { id } });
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
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
