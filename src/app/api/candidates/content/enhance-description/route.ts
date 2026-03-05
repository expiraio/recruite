import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { enhanceDescription } from "@/lib/content-generation";

const bodySchema = z.object({
  kind: z.enum(["experience", "education", "project"]),
  id: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const { kind, id } = parsed.data;

    let description: string;
    let title: string | undefined;

    if (kind === "experience") {
      const exp = await prisma.experience.findFirst({
        where: { id, candidateId: profile.id },
        select: { description: true, position: true, companyName: true },
      });
      if (!exp) return NextResponse.json({ error: "Expérience introuvable." }, { status: 404 });
      description = exp.description?.trim() ?? "";
      title = `${exp.position} @ ${exp.companyName}`;
    } else if (kind === "education") {
      const edu = await prisma.education.findFirst({
        where: { id, candidateId: profile.id },
        select: { description: true, degree: true, institutionName: true },
      });
      if (!edu) return NextResponse.json({ error: "Formation introuvable." }, { status: 404 });
      description = edu.description?.trim() ?? "";
      title = [edu.degree, edu.institutionName].filter(Boolean).join(" – ");
    } else {
      const proj = await prisma.project.findFirst({
        where: { id, candidateId: profile.id },
        select: { description: true, name: true },
      });
      if (!proj) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });
      description = proj.description?.trim() ?? "";
      title = proj.name;
    }

    if (!description) return NextResponse.json({ error: "Aucune description à améliorer." }, { status: 400 });

    const enhanced = await enhanceDescription(description, { kind, title });
    return NextResponse.json(
      enhanced != null ? { enhanced } : { error: "Amélioration impossible (Ollama désactivé ou erreur)." }
    );
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Enhance description error:", e);
    return NextResponse.json({ error: "Erreur lors de l'amélioration du texte. Réessayez." }, { status: 500 });
  }
}
