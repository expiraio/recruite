import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const postSchema = z.object({
  name: z.string().min(1).max(255),
  issuingOrganization: z.string().max(255).nullable().optional(),
  credentialUrl: z.string().url().max(500).nullable().optional(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.certification.findMany({
      where: { candidateId: profile.id },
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
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data = parsed.data as Record<string, unknown>;
    if (data.issueDate) data.issueDate = new Date(data.issueDate as string);
    if (data.expiryDate) data.expiryDate = new Date(data.expiryDate as string);
    const cert = await prisma.certification.create({
      data: { candidateId: profile.id, ...data } as Parameters<typeof prisma.certification.create>[0]["data"],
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
    return NextResponse.json(cert);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
