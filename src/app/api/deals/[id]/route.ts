import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";
import { z } from "zod";

/**
 * GET /api/deals/[id]
 * Returns one deal. By default: active, approved, audience match.
 * Query forEdit=1: returns the deal for the submitter (any status) for editing.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string })?.role;
    const userId = (session?.user as { id?: string })?.id;
    const url = request.url ? new URL(request.url) : null;
    const forEdit = url?.searchParams.get("forEdit") === "1";

    const { id } = await params;

    if (forEdit && userId) {
      const deal = await prisma.memberDeal.findFirst({
        where: { id, submittedByUserId: userId } as { id: string; submittedByUserId: string },
      });
      if (!deal) return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
      return NextResponse.json({
        deal: {
          id: deal.id,
          title: deal.title,
          partnerName: deal.partnerName,
          description: deal.description,
          category: deal.category,
          audience: deal.audience,
          discountLabel: deal.discountLabel,
          ctaLabel: deal.ctaLabel,
          url: deal.url,
          validUntil: deal.validUntil?.toISOString() ?? null,
          displayOrder: deal.displayOrder,
          active: deal.active,
          status: (deal as { status?: string }).status,
          createdAt: deal.createdAt.toISOString(),
        },
      });
    }

    if (!role || (role !== "candidate" && role !== "recruiter")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const deal = await prisma.memberDeal.findFirst({
      where: {
        id,
        active: true,
        status: "approved",
        OR:
          role === "recruiter"
            ? [{ audience: "recruiter" }, { audience: "both" }]
            : [{ audience: "candidate" }, { audience: "both" }],
      } as object,
    });

    if (!deal) return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });

    const canEdit = !!userId && (deal as { submittedByUserId?: string }).submittedByUserId === userId;

    return NextResponse.json({
      deal: {
        id: deal.id,
        title: deal.title,
        partnerName: deal.partnerName,
        description: deal.description,
        category: deal.category,
        audience: deal.audience,
        discountLabel: deal.discountLabel,
        ctaLabel: deal.ctaLabel,
        url: deal.url,
        validUntil: deal.validUntil?.toISOString() ?? null,
        displayOrder: deal.displayOrder,
        canEdit,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du deal. Réessayez." }, { status: 500 });
  }
}

const updateSchema = z.object({
  title: z.string().min(1),
  partnerName: z.string().min(1),
  description: z.string(),
  category: z.enum(["formation", "outils", "coaching", "autre"]),
  audience: z.enum(["candidate", "recruiter", "both"]),
  discountLabel: z.string().nullable().optional(),
  ctaLabel: z.string().min(1),
  url: z.string().url(),
  validUntil: z.string().nullable().optional(),
  displayOrder: z.number().int().min(0).optional().default(0),
});

/**
 * PATCH /api/deals/[id] — Update a deal (submitter only). Sets status to "pending" for admin re-approval.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const deal = await prisma.memberDeal.findFirst({ where: { id } });
    if (!deal) return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    if ((deal as { submittedByUserId?: string }).submittedByUserId !== userId) {
      return NextResponse.json({ error: "Vous ne pouvez modifier que vos propres propositions." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const updated = await prisma.memberDeal.update({
      where: { id },
      data: {
        title: data.title.trim(),
        partnerName: data.partnerName.trim(),
        description: data.description.trim(),
        category: data.category,
        audience: data.audience,
        discountLabel: data.discountLabel ?? null,
        ctaLabel: data.ctaLabel.trim(),
        url: data.url.trim(),
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
        displayOrder: data.displayOrder,
        status: "pending",
      } as object,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la mise à jour du deal. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/deals/[id] — Delete a deal (submitter only, pending only).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const deal = await prisma.memberDeal.findFirst({ where: { id } });
    if (!deal) return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    if ((deal as { submittedByUserId?: string }).submittedByUserId !== userId) {
      return NextResponse.json({ error: "Vous ne pouvez supprimer que vos propres propositions." }, { status: 403 });
    }
    if ((deal as { status?: string }).status !== "pending") {
      return NextResponse.json(
        { error: "Seules les propositions en attente peuvent être supprimées." },
        { status: 400 }
      );
    }
    await prisma.memberDeal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    if ((e as { code?: string })?.code === "P2025")
      return NextResponse.json({ error: "Deal introuvable." }, { status: 404 });
    return NextResponse.json({ error: "Erreur lors de la suppression du deal. Réessayez." }, { status: 500 });
  }
}
