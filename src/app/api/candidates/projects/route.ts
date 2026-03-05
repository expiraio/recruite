import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const postSchema = z.object({
  name: z.string().min(1).max(255),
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

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.project.findMany({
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
    if (data.startDate) data.startDate = new Date(data.startDate as string);
    if (data.endDate) data.endDate = new Date(data.endDate as string);
    const proj = await prisma.project.create({
      data: {
        candidateId: profile.id,
        technologiesUsed: parsed.data.technologiesUsed ?? [],
        ...data,
      } as Parameters<typeof prisma.project.create>[0]["data"],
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
    return NextResponse.json(proj);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du projet. Réessayez." }, { status: 500 });
  }
}
