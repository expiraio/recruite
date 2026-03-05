import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const patchSchema = z.object({
  companyName: z.string().min(1).max(255).optional(),
  position: z.string().min(1).max(255).optional(),
  location: z.string().max(255).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  isCurrent: z.boolean().optional(),
  description: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const exp = await prisma.experience.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!exp) return NextResponse.json({ error: "Expérience introuvable." }, { status: 404 });
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const data = parsed.data as Record<string, unknown>;
    if (data.startDate) data.startDate = new Date(data.startDate as string);
    if (data.endDate !== undefined) data.endDate = data.endDate ? new Date(data.endDate as string) : null;
    const updated = await prisma.experience.update({
      where: { id },
      data,
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({ where: { id: profile.id }, data: { profileCompleteness: completeness } });
    }
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(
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
    await prisma.experience.delete({ where: { id } });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({ where: { id: profile.id }, data: { profileCompleteness: completeness } });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
