import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const patchSchema = z.object({
  name: z.string().min(1).max(200),
});

/**
 * PATCH /api/recruiters/talent-pools/[id]
 * Update pool name. Body: { name }.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const pool = await prisma.talentPool.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!pool) return NextResponse.json({ error: "Vivier introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const updated = await prisma.talentPool.update({
      where: { id },
      data: { name: parsed.data.name.trim() },
      include: { _count: { select: { members: true } } },
    });
    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      memberCount: updated._count.members,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/talent-pools/[id]
 * Delete a talent pool and its members.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const pool = await prisma.talentPool.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!pool) return NextResponse.json({ error: "Vivier introuvable." }, { status: 404 });
    await prisma.talentPool.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
