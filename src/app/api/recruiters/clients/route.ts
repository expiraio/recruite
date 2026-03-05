import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const createSchema = z.object({
  companyName: z.string().min(1).max(200),
  contactName: z.string().max(200).optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(50).optional(),
  address: z
    .object({
      street: z.string().max(300).optional(),
      postalCode: z.string().max(20).optional(),
      city: z.string().max(100).optional(),
      country: z.string().max(100).optional(),
    })
    .optional(),
  taxId: z.string().max(50).optional(),
  website: z.string().url().optional().or(z.literal("")),
  notes: z.string().max(2000).optional(),
  preferredCurrency: z.string().max(10).optional(),
  paymentTerms: z.string().max(200).optional(),
  defaultVatRate: z.number().min(0).max(100).optional().nullable(),
});

/**
 * GET /api/recruiters/clients
 * List clients for the current recruiter.
 * Query: search (optional), page (optional, 1-based), pageSize (optional, default 50).
 * If page/pageSize are provided, returns { items, total }. Otherwise returns the full array (backward compatible).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const { searchParams } = new URL(request.url);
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
      ...(search
        ? {
            OR: [
              { companyName: { contains: search, mode: "insensitive" as const } },
              { contactName: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { taxId: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    if (usePagination) {
      const [items, total] = await Promise.all([
        prisma.devisClient.findMany({
          where,
          orderBy: { companyName: "asc" },
          skip,
          take,
        }),
        prisma.devisClient.count({ where }),
      ]);
      return NextResponse.json({ items, total });
    }

    const list = await prisma.devisClient.findMany({
      where,
      orderBy: { companyName: "asc" },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la liste des clients." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/clients
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const client = await prisma.devisClient.create({
      data: {
        recruiterId: profile.id,
        companyName: parsed.data.companyName,
        contactName: parsed.data.contactName || null,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        address: parsed.data.address ?? Prisma.JsonNull,
        taxId: parsed.data.taxId || null,
        website: parsed.data.website || null,
        notes: parsed.data.notes || null,
        preferredCurrency: parsed.data.preferredCurrency || "EUR",
        paymentTerms: parsed.data.paymentTerms || null,
        defaultVatRate: parsed.data.defaultVatRate ?? null,
      },
    });
    return NextResponse.json(client);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du client." }, { status: 500 });
  }
}
