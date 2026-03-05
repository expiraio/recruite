import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { getNextInvoiceNumber } from "@/lib/invoice-utils";
import type { InvoiceStatus, InvoiceType } from "@prisma/client";
import { z } from "zod";

const querySchema = z.object({
  status: z.enum(["draft", "sent", "paid", "cancelled"]).optional(),
  type: z.enum(["subscription", "bounty", "scout_payout", "candidate_bonus", "credit", "other"]).optional(),
  recruiterId: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(50),
});

/** GET /api/admin/invoices — List all platform invoices (admin). */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      recruiterId: searchParams.get("recruiterId") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
    }

    const where: { status?: InvoiceStatus; type?: InvoiceType; recruiterId?: string } = {};
    if (parsed.data.status) where.status = parsed.data.status as InvoiceStatus;
    if (parsed.data.type) where.type = parsed.data.type as InvoiceType;
    if (parsed.data.recruiterId) where.recruiterId = parsed.data.recruiterId;

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: parsed.data.limit,
      include: {
        recruiter: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        recipientUser: { select: { id: true, email: true } },
      },
    });

    return NextResponse.json({ invoices });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des factures. Réessayez." }, { status: 500 });
  }
}

const createSchema = z.object({
  recruiterId: z.string().optional(),
  recipientUserId: z.string().optional(),
  amountCents: z.number().int().min(0),
  currency: z.string().length(3).optional().default("EUR"),
  type: z.enum(["subscription", "bounty", "scout_payout", "candidate_bonus", "credit", "other"]).optional().default("other"),
  description: z.string().optional(),
  dueAt: z.string().optional(),
});

/** POST /api/admin/invoices — Create a draft invoice (admin). */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }

    const data = parsed.data;
    if (!data.recruiterId && !data.recipientUserId) {
      return NextResponse.json({ error: "Indiquez recruiterId ou recipientUserId." }, { status: 400 });
    }
    if (data.recruiterId && data.recipientUserId) {
      return NextResponse.json({ error: "Indiquez uniquement recruiterId ou recipientUserId, pas les deux." }, { status: 400 });
    }

    const number = await getNextInvoiceNumber();
    const dueAt = data.dueAt ? new Date(data.dueAt) : null;

    const invoice = await prisma.invoice.create({
      data: {
        number,
        recruiterId: data.recruiterId ?? null,
        recipientUserId: data.recipientUserId ?? null,
        amountCents: data.amountCents,
        currency: data.currency,
        type: data.type,
        description: data.description ?? null,
        dueAt,
        status: "draft",
      },
      include: {
        recruiter: { select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } } },
        recipientUser: { select: { id: true, email: true } },
      },
    });

    return NextResponse.json(invoice);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création de la facture. Réessayez." }, { status: 500 });
  }
}
