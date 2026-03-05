import { NextResponse } from "next/server";
import { z } from "zod";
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

const createSchema = z.object({
  clientId: z.string().cuid().optional().nullable(),
  clientName: z.string().min(1).max(200),
  clientEmail: z.string().email().optional().or(z.literal("")),
  clientCompany: z.string().max(200).optional(),
  subject: z.string().max(300).optional(),
  validUntil: z.string().optional(),
  issueDate: z.string().optional(),
  globalDiscountPercent: z.number().min(0).max(100).optional(),
  paymentTerms: z.string().max(200).optional(),
  clientReference: z.string().max(200).optional(),
  language: z.enum(["FR", "EN"]).optional(),
  note: z.string().max(2000).optional(),
  lineItems: z.array(lineItemSchema).min(1).max(50),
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

async function generateReference(recruiterId: string, prefixOverride?: string | null): Promise<string> {
  const year = new Date().getFullYear();
  const raw = (prefixOverride ?? "DEVIS").trim().replace(/[^A-Za-z0-9_-]/g, "") || "DEVIS";
  const prefix = `${raw}-${year}-`;
  const existing = await prisma.devis.findMany({
    where: { recruiterId, reference: { startsWith: prefix } },
    select: { reference: true },
    orderBy: { reference: "desc" },
    take: 1,
  });
  const nextNum = existing.length === 0 ? 1 : parseInt(existing[0].reference.slice(prefix.length), 10) + 1;
  return `${prefix}${String(nextNum).padStart(3, "0")}`;
}

/**
 * GET /api/recruiters/devis
 * List devis for the current recruiter.
 * Query: status (optional), search (optional), page (optional, 1-based), pageSize (optional, default 50).
 * If page/pageSize are provided, returns { items, total }. Otherwise returns the full array (backward compatible).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim() || "";
    const pageParam = searchParams.get("page");
    const pageSizeParam = searchParams.get("pageSize");
    const usePagination = pageParam != null && pageSizeParam != null;
    const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(pageSizeParam ?? "50", 10) || 50));
    const skip = usePagination ? (page - 1) * pageSize : 0;
    const take = usePagination ? pageSize : undefined;

    const where = {
      recruiterId: profile.id,
      ...(status && status !== "all" ? { status: status as "draft" | "sent" | "seen" | "accepted" | "rejected" | "expired" | "revised" | "cancelled" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { clientName: { contains: search, mode: "insensitive" as const } },
              { clientCompany: { contains: search, mode: "insensitive" as const } },
              { subject: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const sortParam = searchParams.get("sort") || "createdAtDesc";
    const orderByMap: Record<string, { createdAt?: "desc" | "asc"; totalCents?: "desc" | "asc"; reference?: "asc"; clientName?: "asc" }> = {
      createdAtDesc: { createdAt: "desc" },
      createdAtAsc: { createdAt: "asc" },
      totalCentsDesc: { totalCents: "desc" },
      totalCentsAsc: { totalCents: "asc" },
      reference: { reference: "asc" },
      client: { clientName: "asc" },
    };
    const orderBy = orderByMap[sortParam] ?? orderByMap.createdAtDesc;

    if (usePagination) {
      const [items, total] = await Promise.all([
        prisma.devis.findMany({
          where,
          orderBy,
          skip,
          take,
          include: { invoice: { select: { id: true, number: true } } },
        }),
        prisma.devis.count({ where }),
      ]);
      return NextResponse.json({ items, total });
    }

    const list = await prisma.devis.findMany({
      where,
      orderBy,
      include: { invoice: { select: { id: true, number: true } } },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/devis
 * Create a devis (draft). If duplicateFromId is provided, copy client and lineItems from that devis.
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));

    if (body && typeof body.duplicateFromId === "string" && body.duplicateFromId.trim()) {
      const sourceId = body.duplicateFromId.trim();
      const source = await prisma.devis.findFirst({
        where: { id: sourceId, recruiterId: profile.id },
      });
      if (!source) {
        return NextResponse.json({ error: "Devis source introuvable." }, { status: 404 });
      }
      const lineItems = Array.isArray(source.lineItems)
        ? (source.lineItems as { description: string; quantity: number; unitPriceCents: number; unit?: string; discountPercent?: number; taxRatePercent?: number }[])
        : [];
      if (lineItems.length === 0) {
        return NextResponse.json({ error: "Le devis source n'a pas de lignes." }, { status: 400 });
      }
      const settings = await prisma.devisSettings.findUnique({
        where: { recruiterId: profile.id },
        select: { referencePrefix: true, defaultCurrency: true },
      });
      const globalDiscount = source.globalDiscountPercent != null ? Number(source.globalDiscountPercent) : 0;
      const { totalHtCents, totalTvaCents, totalTtcCents } = computeDevisTotalsOnly(toLineInput(lineItems), globalDiscount);
      const reference = await generateReference(profile.id, settings?.referencePrefix);
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + 30);
      const devis = await prisma.devis.create({
        data: {
          recruiterId: profile.id,
          reference,
          currency: settings?.defaultCurrency ?? "EUR",
          clientName: source.clientName,
          clientEmail: source.clientEmail,
          clientCompany: source.clientCompany,
          subject: source.subject,
          validUntil,
          issueDate: source.issueDate ? new Date(source.issueDate) : new Date(),
          globalDiscountPercent: source.globalDiscountPercent ?? 0,
          paymentTerms: source.paymentTerms ?? null,
          clientReference: source.clientReference ?? null,
          language: source.language ?? null,
          note: source.note,
          lineItems: lineItems as unknown as object,
          totalHtCents,
          totalTvaCents,
          totalCents: totalTtcCents,
          status: "draft",
          clientId: source.clientId ?? undefined,
          parentDevisId: source.status === "rejected" || source.status === "expired" ? sourceId : undefined,
        },
      });
      await prisma.devisAuditLog.create({
        data: {
          devisId: devis.id,
          recruiterId: profile.id,
          action: "created",
          newValues: { reference: devis.reference, status: "draft", clientName: devis.clientName, source: "duplicate" },
        },
      });
      return NextResponse.json(devis);
    }

    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const {
      clientId,
      clientName,
      clientEmail,
      clientCompany,
      subject,
      validUntil,
      issueDate,
      globalDiscountPercent,
      paymentTerms,
      clientReference,
      language,
      note,
      lineItems,
    } = parsed.data;
    if (clientId) {
      const client = await prisma.devisClient.findFirst({
        where: { id: clientId, recruiterId: profile.id },
      });
      if (!client) return NextResponse.json({ error: "Client introuvable." }, { status: 400 });
    }
    const settings = await prisma.devisSettings.findUnique({
      where: { recruiterId: profile.id },
      select: { referencePrefix: true, defaultCurrency: true },
    });
    const globalDiscount = globalDiscountPercent ?? 0;
    const { totalHtCents, totalTvaCents, totalTtcCents } = computeDevisTotalsOnly(toLineInput(lineItems), globalDiscount);
    const reference = await generateReference(profile.id, settings?.referencePrefix);
    const devis = await prisma.devis.create({
      data: {
        recruiterId: profile.id,
        reference,
        currency: settings?.defaultCurrency ?? "EUR",
        clientId: clientId || undefined,
        clientName,
        clientEmail: clientEmail || null,
        clientCompany: clientCompany || null,
        subject: subject || null,
        validUntil: validUntil ? new Date(validUntil) : null,
        issueDate: issueDate ? new Date(issueDate) : new Date(),
        globalDiscountPercent: globalDiscount,
        paymentTerms: paymentTerms || null,
        clientReference: clientReference || null,
        language: language || null,
        note: note || null,
        lineItems: lineItems as unknown as object,
        totalHtCents,
        totalTvaCents,
        totalCents: totalTtcCents,
        status: "draft",
      },
    });
    await prisma.devisAuditLog.create({
      data: {
        devisId: devis.id,
        recruiterId: profile.id,
        action: "created",
        newValues: { reference: devis.reference, status: "draft", clientName: devis.clientName },
      },
    });
    return NextResponse.json(devis);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création. Réessayez." }, { status: 500 });
  }
}
