import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/** GET /api/admin/affiliates/[id] — Get one affiliate with signups count (admin). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const affiliate = await prisma.affiliate.findUnique({
      where: { id },
      include: { _count: { select: { referredUsers: true } } },
    });
    if (!affiliate) return NextResponse.json({ error: "Affilié introuvable." }, { status: 404 });
    return NextResponse.json({
      ...affiliate,
      signupsCount: affiliate._count.referredUsers,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Impossible de charger l'affilié." }, { status: 500 });
  }
}

const updateSchema = z.object({
  code: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  status: z.enum(["active", "inactive"]).optional(),
  notes: z.string().max(2000).optional().nullable(),
  commissionRateCents: z.number().int().min(0).optional().nullable(),
});

/** PATCH /api/admin/affiliates/[id] — Update an affiliate (admin). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data = parsed.data;
    if (data.code != null) {
      const existing = await prisma.affiliate.findFirst({
        where: { code: data.code.trim(), NOT: { id } },
      });
      if (existing) {
        return NextResponse.json({ error: "Un affilié avec ce code existe déjà." }, { status: 409 });
      }
    }
    const affiliate = await prisma.affiliate.update({
      where: { id },
      data: {
        ...(data.code != null && { code: data.code.trim() }),
        ...(data.name != null && { name: data.name.trim() }),
        ...(data.email !== undefined && { email: data.email?.trim() || null }),
        ...(data.status != null && { status: data.status }),
        ...(data.notes !== undefined && { notes: data.notes || null }),
        ...(data.commissionRateCents !== undefined && { commissionRateCents: data.commissionRateCents }),
      },
    });
    return NextResponse.json(affiliate);
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Affilié introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}

/** DELETE /api/admin/affiliates/[id] — Delete an affiliate (admin). Users keep their affiliateId but FK is SET NULL. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    await prisma.affiliate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Affilié introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la suppression." }, { status: 500 });
  }
}
