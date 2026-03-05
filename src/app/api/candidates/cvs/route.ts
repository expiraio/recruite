import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { buildCvSectionsFromProfile } from "@/lib/cv-sections";
import { z } from "zod";

const createSchema = z.object({
  templateId: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  sourceCvId: z.string().optional(), // when set, copy sections from this CV instead of profile
});

/** GET /api/candidates/cvs — List current candidate's CV documents. */
export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.cvDocument.findMany({
      where: { candidateId: profile.id },
      include: { template: { select: { id: true, name: true, slug: true, category: true, tier: true, layout: true, thumbnailUrl: true } } },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("List CVs error:", e);
    return NextResponse.json({ error: "Failed to load CVs" }, { status: 500 });
  }
}

/** POST /api/candidates/cvs — Create a new CV (from profile or with body). */
export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }
    const { templateId, name: givenName, sourceCvId } = parsed.data;

    const template = await prisma.cvTemplate.findUnique({ where: { id: templateId } });
    if (!template) {
      return NextResponse.json({ error: "Template introuvable." }, { status: 404 });
    }

    // Free tier: max 5 CVs (CDC 8.1)
    const count = await prisma.cvDocument.count({ where: { candidateId: profile.id } });
    if (count >= 5) {
      return NextResponse.json({ error: "Nombre maximum de CV atteint (5 pour le compte gratuit)." }, { status: 400 });
    }

    let sections: object;
    if (sourceCvId) {
      const source = await prisma.cvDocument.findFirst({
        where: { id: sourceCvId, candidateId: profile.id },
      });
      if (!source) {
        return NextResponse.json({ error: "CV source introuvable." }, { status: 404 });
      }
      sections = source.sections as object;
    } else {
      const fullProfile = await prisma.candidateProfile.findUnique({
        where: { id: profile.id },
        include: {
          skills: { include: { skill: true } },
          experiences: true,
          education: true,
          certifications: true,
          projects: true,
          languages: { include: { language: true } },
        },
      });
      if (!fullProfile) {
        return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });
      }
      sections = buildCvSectionsFromProfile(fullProfile) as object;
    }

    const name = givenName?.trim() || (sourceCvId ? "Copie de CV" : `CV – ${(sections as { identity?: { currentTitle?: string } }).identity?.currentTitle || "Candidat"} – ${new Date().toLocaleDateString("fr-FR")}`);

    const cv = await prisma.cvDocument.create({
      data: {
        candidateId: profile.id,
        templateId: template.id,
        name,
        sections: sections as object,
      },
      include: { template: { select: { id: true, name: true, slug: true, category: true, tier: true, layout: true, thumbnailUrl: true } } },
    });

    return NextResponse.json(cv);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Create CV error:", e);
    return NextResponse.json({ error: "Erreur lors de la création du CV." }, { status: 500 });
  }
}
