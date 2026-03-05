import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  templateId: z.string().uuid().optional(),
  sections: z.record(z.string(), z.unknown()).optional(),
  customizations: z.record(z.string(), z.unknown()).nullable().optional(),
});

/** GET /api/candidates/cvs/[id] — Get one CV document. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cv = await prisma.cvDocument.findFirst({
      where: { id, candidateId: profile.id },
      include: { template: true },
    });
    if (!cv) return NextResponse.json({ error: "CV introuvable." }, { status: 404 });

    const sections = cv.sections as Record<string, unknown> | null;
    const mergedSections =
      sections && typeof sections === "object" && sections.identity && typeof sections.identity === "object"
        ? {
            ...sections,
            identity: {
              ...(sections.identity as Record<string, unknown>),
              profilePhotoUrl: profile.profilePhotoUrl ?? (sections.identity as { profilePhotoUrl?: string | null }).profilePhotoUrl ?? null,
            },
          }
        : cv.sections;

    return NextResponse.json({ ...cv, sections: mergedSections });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Get CV error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement du CV. Réessayez." }, { status: 500 });
  }
}

/** PATCH /api/candidates/cvs/[id] — Update CV (name, sections, customizations). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cv = await prisma.cvDocument.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!cv) return NextResponse.json({ error: "CV introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const data: { name?: string; templateId?: string; sections?: object; customizations?: object | typeof Prisma.JsonNull } = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.templateId !== undefined) {
      const template = await prisma.cvTemplate.findUnique({ where: { id: parsed.data.templateId } });
      if (!template) return NextResponse.json({ error: "Modèle introuvable." }, { status: 400 });
      data.templateId = parsed.data.templateId;
    }
    if (parsed.data.sections !== undefined) data.sections = parsed.data.sections as object;
    if (parsed.data.customizations !== undefined) data.customizations = parsed.data.customizations === null ? Prisma.JsonNull : (parsed.data.customizations as object);

    const updated = await prisma.cvDocument.update({
      where: { id },
      data,
      include: { template: true },
    });

    // Optional: create a version snapshot for history (CDC 3.3.1 — 30 days)
    if (parsed.data.sections !== undefined || parsed.data.customizations !== undefined) {
      await prisma.cvVersion.create({
        data: {
          cvDocumentId: id,
          snapshot: { sections: updated.sections, customizations: updated.customizations } as object,
        },
      }).catch(() => {});
    }

    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Update CV error:", e);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}

/** DELETE /api/candidates/cvs/[id] — Delete a CV document. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cv = await prisma.cvDocument.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!cv) return NextResponse.json({ error: "CV introuvable." }, { status: 404 });
    await prisma.cvDocument.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Delete CV error:", e);
    return NextResponse.json({ error: "Erreur lors de la suppression." }, { status: 500 });
  }
}
