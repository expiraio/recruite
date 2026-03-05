import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const patchSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().nullable().optional(),
  projectUrl: z.string().url().max(500).nullable().optional(),
  githubUrl: z.string().url().max(500).nullable().optional(),
  demoUrl: z.string().url().max(500).nullable().optional(),
  thumbnailUrl: z.string().url().max(500).nullable().optional(),
  technologiesUsed: z.array(z.string()).optional(),
  role: z.string().max(255).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const proj = await prisma.project.findFirst({ where: { id, candidateId: profile.id } });
    if (!proj) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data = parsed.data as Record<string, unknown>;
    if (data.startDate !== undefined) data.startDate = data.startDate ? new Date(data.startDate as string) : null;
    if (data.endDate !== undefined) data.endDate = data.endDate ? new Date(data.endDate as string) : null;
    const updated = await prisma.project.update({ where: { id }, data });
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
    const proj = await prisma.project.findFirst({ where: { id, candidateId: profile.id } });
    if (!proj) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });
    await prisma.project.delete({ where: { id } });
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
