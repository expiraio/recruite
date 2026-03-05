import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const patchSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  issuingOrganization: z.string().max(255).nullable().optional(),
  credentialUrl: z.string().url().max(500).nullable().optional(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cert = await prisma.certification.findFirst({ where: { id, candidateId: profile.id } });
    if (!cert) return NextResponse.json({ error: "Certification introuvable." }, { status: 404 });
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data = parsed.data as Record<string, unknown>;
    if (data.issueDate !== undefined) data.issueDate = data.issueDate ? new Date(data.issueDate as string) : null;
    if (data.expiryDate !== undefined) data.expiryDate = data.expiryDate ? new Date(data.expiryDate as string) : null;
    const updated = await prisma.certification.update({ where: { id }, data });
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
    const cert = await prisma.certification.findFirst({ where: { id, candidateId: profile.id } });
    if (!cert) return NextResponse.json({ error: "Certification introuvable." }, { status: 404 });
    await prisma.certification.delete({ where: { id } });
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
