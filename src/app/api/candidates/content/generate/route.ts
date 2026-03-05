import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import {
  generateSummary,
  enhanceDescription,
  analyzeSkills,
  suggestSkills,
  gapAnalysis,
  certificationRecommendations,
  softSkillsRecommendations,
} from "@/lib/content-generation";
import { profileToEmbeddingText } from "@/lib/profile-to-embedding-text";

const bodySchema = z.object({
  type: z.enum([
    "summary",
    "enhanceDescription",
    "skillsAnalysis",
    "skillSuggestions",
    "gapAnalysis",
    "certificationRecommendations",
    "softSkillsRecommendations",
  ]),
  text: z.string().max(10000).optional(),
  kind: z.enum(["experience", "education", "project"]).optional(),
  title: z.string().max(500).optional(),
  skillNames: z.array(z.string().max(100)).optional(),
  targetRole: z.string().max(300).optional(),
  targetSkills: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const { type, text, kind, title, skillNames, targetRole, targetSkills } = parsed.data;

    let profileContext: string | undefined;
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
      },
    });
    if (full) {
      const { profileText } = profileToEmbeddingText({
        professionalSummary: full.professionalSummary,
        bio: full.bio,
        currentTitle: full.currentTitle,
        aiSummary: full.aiSummary,
        location: full.location,
        skills: full.skills,
        experiences: full.experiences,
        education: full.education,
        certifications: full.certifications,
        projects: full.projects,
      });
      profileContext = profileText;
    }

    switch (type) {
      case "summary": {
        const input = text ?? profileContext ?? "";
        const result = await generateSummary(input);
        return NextResponse.json(result != null ? { summary: result } : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "enhanceDescription": {
        if (!text) return NextResponse.json({ error: "Le champ text est requis." }, { status: 400 });
        const result = await enhanceDescription(text, { kind: kind ?? "experience", title });
        return NextResponse.json(result != null ? { enhanced: result } : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "skillsAnalysis": {
        const skills = skillNames ?? full?.skills?.map((s) => s.skill.name) ?? [];
        const result = await analyzeSkills(skills, profileContext);
        return NextResponse.json(result != null ? result : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "skillSuggestions": {
        const ctx = profileContext ?? text ?? "";
        const result = await suggestSkills(ctx, targetRole);
        return NextResponse.json(result != null ? { suggestions: result } : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "gapAnalysis": {
        const current = skillNames ?? full?.skills?.map((s) => s.skill.name) ?? [];
        const target = targetRole ?? targetSkills ?? "";
        if (!target) return NextResponse.json({ error: "targetRole or targetSkills required" }, { status: 400 });
        const result = await gapAnalysis(current, target);
        return NextResponse.json(result != null ? result : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "certificationRecommendations": {
        const ctx = profileContext ?? text ?? "";
        const result = await certificationRecommendations(ctx, targetRole);
        return NextResponse.json(result != null ? { recommendations: result } : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      case "softSkillsRecommendations": {
        const ctx = profileContext ?? text ?? "";
        const result = await softSkillsRecommendations(ctx);
        return NextResponse.json(result != null ? { recommendations: result } : { error: "Génération impossible (service désactivé ou erreur)." });
      }
      default:
        return NextResponse.json({ error: "Unknown type" }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Content generate error:", e);
    return NextResponse.json({ error: "Erreur lors de la génération. Réessayez." }, { status: 500 });
  }
}
