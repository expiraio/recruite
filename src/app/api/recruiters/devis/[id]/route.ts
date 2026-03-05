import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { computeDevisTotalsOnly, type DevisLineItemInput } from "@/lib/devis-calc";

const lineItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().min(0.001),
  unitPriceCents: z.number().int().min(0),
  unit: z.string().max(50).optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  taxRatePercent: z.number().min(0).max(100).optional(),
});

const updateSchema = z.object({
  clientId: z.string().cuid().optional().nullable(),
  clientName: z.string().min(1).max(200).optional(),
  clientEmail: z.string().email().optional().or(z.literal("")),
  clientCompany: z.string().max(200).optional(),
  subject: z.string().max(300).optional(),
  validUntil: z.string().optional().nullable(),
  issueDate: z.string().optional().nullable(),
  globalDiscountPercent: z.number().min(0).max(100).optional().nullable(),
  paymentTerms: z.string().max(200).optional().nullable(),
  clientReference: z.string().max(200).optional().nullable(),
  language: z.enum(["FR", "EN"]).optional().nullable(),
  note: z.string().max(2000).optional().nullable(),
  lineItems: z.array(lineItemSchema).min(1).max(50).optional(),
  status: z.enum(["draft", "sent", "seen", "accepted", "rejected", "expired", "revised", "cancelled"]).optional(),
  rejectedReason: z.string().max(1000).optional().nullable(),
});

function toLineInput(
  items: { description: string; quantity: number; unitPriceCents: number; unit?: string; discountPercent?: number; taxRatePercent?: number }[]
): DevisLineItemInput[] {
  return items.map((li) => ({
    description: li.description,
    quantity: li.quantity,
    unitPriceCents: li.unitPriceCents,
    unit: li.unit,
    discountPercent: li.discountPercent,
    taxRatePercent: li.taxRatePercent,
  }));
}

/**
 * GET /api/recruiters/devis/[id]
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const devis = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
      include: { invoice: { select: { id: true, number: true } } },
    });
    if (!devis) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
    return NextResponse.json(devis);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/devis/[id]
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const existing = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!existing) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.clientId !== undefined) data.clientId = parsed.data.clientId || null;
    if (parsed.data.clientName != null) data.clientName = parsed.data.clientName;
    if (parsed.data.clientEmail !== undefined) data.clientEmail = parsed.data.clientEmail || null;
    if (parsed.data.clientCompany !== undefined) data.clientCompany = parsed.data.clientCompany || null;
    if (parsed.data.subject !== undefined) data.subject = parsed.data.subject || null;
    if (parsed.data.validUntil !== undefined) data.validUntil = parsed.data.validUntil ? new Date(parsed.data.validUntil) : null;
    if (parsed.data.issueDate !== undefined) data.issueDate = parsed.data.issueDate ? new Date(parsed.data.issueDate) : null;
    if (parsed.data.globalDiscountPercent !== undefined) data.globalDiscountPercent = parsed.data.globalDiscountPercent;
    if (parsed.data.paymentTerms !== undefined) data.paymentTerms = parsed.data.paymentTerms || null;
    if (parsed.data.clientReference !== undefined) data.clientReference = parsed.data.clientReference || null;
    if (parsed.data.language !== undefined) data.language = parsed.data.language || null;
    if (parsed.data.note !== undefined) data.note = parsed.data.note || null;
    if (parsed.data.status != null) {
      data.status = parsed.data.status;
      if (parsed.data.status === "sent") data.sentAt = new Date();
      if (parsed.data.status === "accepted") data.acceptedAt = new Date();
      if (parsed.data.status === "rejected") data.rejectedAt = new Date();
    }
    if (parsed.data.rejectedReason !== undefined) data.rejectedReason = parsed.data.rejectedReason || null;
    if (parsed.data.lineItems != null) {
      if (existing.status !== "draft") {
        return NextResponse.json({ error: "Seul un devis brouillon peut être modifié (lignes)." }, { status: 400 });
      }
      const globalDiscount = parsed.data.globalDiscountPercent ?? Number(existing.globalDiscountPercent) ?? 0;
      const { totalHtCents, totalTvaCents, totalTtcCents } = computeDevisTotalsOnly(toLineInput(parsed.data.lineItems), globalDiscount);
      data.lineItems = parsed.data.lineItems;
      data.totalHtCents = totalHtCents;
      data.totalTvaCents = totalTvaCents;
      data.totalCents = totalTtcCents;
    } else if (
      parsed.data.globalDiscountPercent !== undefined &&
      Array.isArray(existing.lineItems) &&
      (existing.lineItems as unknown[]).length > 0
    ) {
      const existingLines = existing.lineItems as { description: string; quantity: number; unitPriceCents: number; unit?: string; discountPercent?: number; taxRatePercent?: number }[];
      const { totalHtCents, totalTvaCents, totalTtcCents } = computeDevisTotalsOnly(toLineInput(existingLines), parsed.data.globalDiscountPercent ?? 0);
      data.totalHtCents = totalHtCents;
      data.totalTvaCents = totalTvaCents;
      data.totalCents = totalTtcCents;
    }

    if (existing.status !== "draft" && (parsed.data.clientName != null || parsed.data.lineItems != null || parsed.data.issueDate != null || parsed.data.globalDiscountPercent != null || parsed.data.paymentTerms != null || parsed.data.clientReference != null || parsed.data.language != null)) {
      return NextResponse.json({ error: "Seul un devis brouillon peut être modifié (contenu)." }, { status: 400 });
    }

    const devis = await prisma.devis.update({
      where: { id },
      data,
    });
    const statusChanged = parsed.data.status != null && existing.status !== parsed.data.status;
    await prisma.devisAuditLog.create({
      data: {
        devisId: id,
        recruiterId: profile.id,
        action: statusChanged ? "status_changed" : "updated",
        oldValues: statusChanged ? { status: existing.status } : (Object.keys(data).length > 0 ? { updatedFields: Object.keys(data) } : Prisma.JsonNull),
        newValues: statusChanged ? { status: devis.status, rejectedReason: devis.rejectedReason ?? undefined } : (Object.keys(data).length > 0 ? { updatedFields: Object.keys(data) } : Prisma.JsonNull),
      },
    });
    return NextResponse.json(devis);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/devis/[id]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const existing = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!existing) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
    if (existing.status !== "draft" && existing.status !== "expired") {
      return NextResponse.json(
        { error: "Seuls les devis brouillon ou expirés peuvent être supprimés." },
        { status: 400 }
      );
    }
    await prisma.devis.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la suppression. Réessayez." }, { status: 500 });
  }
}
