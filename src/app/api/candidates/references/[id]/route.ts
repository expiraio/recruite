import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  role: z.string().max(120).nullable().optional(),
  company: z.string().max(255).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  relationship: z.string().max(80).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const ref = await prisma.candidateReference.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!ref) return NextResponse.json({ error: "Référence introuvable." }, { status: 404 });
    const body = await _request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
    if (parsed.data.role !== undefined) data.role = parsed.data.role?.trim() || null;
    if (parsed.data.company !== undefined) data.company = parsed.data.company?.trim() || null;
    if (parsed.data.email !== undefined) data.email = parsed.data.email?.trim() || null;
    if (parsed.data.phone !== undefined) data.phone = parsed.data.phone?.trim() || null;
    if (parsed.data.relationship !== undefined) data.relationship = parsed.data.relationship?.trim() || null;
    if (parsed.data.displayOrder !== undefined) data.displayOrder = parsed.data.displayOrder;
    const updated = await prisma.candidateReference.update({
      where: { id },
      data: data as Parameters<typeof prisma.candidateReference.update>[0]["data"],
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour de la référence. Réessayez." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const ref = await prisma.candidateReference.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!ref) return NextResponse.json({ error: "Référence introuvable." }, { status: 404 });
    await prisma.candidateReference.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
