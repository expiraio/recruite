import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/** GET /api/admin/deals/[id] — Get one member deal (admin). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const deal = await prisma.memberDeal.findUnique({ where: { id } });
    if (!deal) return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    return NextResponse.json(deal);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Impossible de charger le deal. Réessayez." }, { status: 500 });
  }
}

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  partnerName: z.string().min(1).optional(),
  description: z.string().optional(),
  category: z.enum(["formation", "outils", "coaching", "autre"]).optional(),
  audience: z.enum(["candidate", "recruiter", "both"]).optional(),
  discountLabel: z.string().nullable().optional(),
  ctaLabel: z.string().min(1).optional(),
  url: z.string().url().optional(),
  validUntil: z.string().nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});

/** PATCH /api/admin/deals/[id] — Update a member deal (admin). */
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
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const deal = await prisma.memberDeal.update({
      where: { id },
      data: {
        ...(data.title != null && { title: data.title }),
        ...(data.partnerName != null && { partnerName: data.partnerName }),
        ...(data.description != null && { description: data.description }),
        ...(data.category != null && { category: data.category }),
        ...(data.audience != null && { audience: data.audience }),
        ...(data.discountLabel !== undefined && { discountLabel: data.discountLabel }),
        ...(data.ctaLabel != null && { ctaLabel: data.ctaLabel }),
        ...(data.url != null && { url: data.url }),
        ...(data.validUntil !== undefined && {
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
        }),
        ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
        ...(data.active !== undefined && { active: data.active }),
        ...(data.status != null && {
          status: data.status,
          ...(data.status === "approved" && { active: data.active ?? true }),
        }),
      },
    });
    return NextResponse.json(deal);
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la mise à jour du deal. Réessayez." }, { status: 500 });
  }
}

/** DELETE /api/admin/deals/[id] — Delete a member deal (admin). */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    await prisma.memberDeal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la suppression du deal. Réessayez." }, { status: 500 });
  }
}
