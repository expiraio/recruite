import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import type { InvoiceStatus } from "@prisma/client";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["draft", "sent", "paid", "cancelled"]).optional(),
  description: z.string().optional(),
  dueAt: z.string().optional().nullable(),
  paidAt: z.string().optional().nullable(),
  stripeInvoiceId: z.string().optional().nullable(),
});

/** PATCH /api/admin/invoices/[id] — Update invoice (admin). */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });

    const data: {
      status?: InvoiceStatus;
      description?: string;
      dueAt?: Date | null;
      paidAt?: Date | null;
      stripeInvoiceId?: string | null;
    } = {};
    if (parsed.data.status !== undefined) data.status = parsed.data.status as InvoiceStatus;
    if (parsed.data.description !== undefined) data.description = parsed.data.description;
    if (parsed.data.dueAt !== undefined) data.dueAt = parsed.data.dueAt == null ? null : new Date(parsed.data.dueAt);
    if (parsed.data.paidAt !== undefined) data.paidAt = parsed.data.paidAt == null ? null : new Date(parsed.data.paidAt);
    if (parsed.data.stripeInvoiceId !== undefined) data.stripeInvoiceId = parsed.data.stripeInvoiceId;

    if (parsed.data.status === "paid" && !data.paidAt && !existing.paidAt) {
      data.paidAt = new Date();
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data,
      include: {
        recruiter: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        recipientUser: { select: { id: true, email: true } },
      },
    });

    return NextResponse.json(invoice);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour de la facture. Réessayez." }, { status: 500 });
  }
}

/** GET /api/admin/invoices/[id] — Get one invoice (admin). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        recruiter: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        recipientUser: { select: { id: true, email: true } },
      },
    });
    if (!invoice) return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });

    return NextResponse.json(invoice);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de la facture. Réessayez." }, { status: 500 });
  }
}
