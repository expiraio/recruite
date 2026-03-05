import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";
import { ProficiencyLevel } from "@prisma/client";

const postSchema = z.object({
  languageName: z.string().min(1).max(100),
  proficiencyLevel: z.nativeEnum(ProficiencyLevel).nullable().optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.candidateLanguage.findMany({
      where: { candidateId: profile.id },
      include: { language: true },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("GET /api/candidates/languages error:", e);
    return NextResponse.json(
      { error: "Erreur lors du chargement des langues. Réessayez.", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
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
    const name = parsed.data.languageName.trim();
    const lang = await prisma.language.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    const existing = await prisma.candidateLanguage.findUnique({
      where: { candidateId_languageId: { candidateId: profile.id, languageId: lang.id } },
    });
    if (existing) return NextResponse.json(existing);
    const cl = await prisma.candidateLanguage.create({
      data: {
        candidateId: profile.id,
        languageId: lang.id,
        proficiencyLevel: parsed.data.proficiencyLevel ?? undefined,
      },
      include: { language: true },
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: { include: { language: true } } },
    });
    if (full) {
      await prisma.candidateProfile.update({
        where: { id: profile.id },
        data: { profileCompleteness: calculateProfileCompleteness(full) },
      });
    }
    return NextResponse.json(cl);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("POST /api/candidates/languages error:", e);
    return NextResponse.json(
      { error: "Create failed", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}
