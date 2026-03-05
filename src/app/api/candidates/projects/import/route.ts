import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const importSchema = z.object({
  projects: z.array(
    z.object({
      name: z.string().min(1).max(255),
      description: z.string().max(2000).nullable().optional(),
      githubUrl: z.string().url().max(500),
    })
  ).max(30),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json().catch(() => ({}));
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const created: { id: string; name: string }[] = [];
    for (const p of parsed.data.projects) {
      const proj = await prisma.project.create({
        data: {
          candidateId: profile.id,
          name: p.name,
          description: p.description ?? null,
          githubUrl: p.githubUrl,
        },
      });
      created.push({ id: proj.id, name: proj.name });
    }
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
    return NextResponse.json({ created, count: created.length });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
