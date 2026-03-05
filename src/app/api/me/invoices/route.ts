import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { InvoiceStatus, InvoiceType } from "@prisma/client";

const VALID_TYPES = ["subscription", "bounty", "scout_payout", "candidate_bonus", "credit", "other"] as const;

/**
 * GET /api/me/invoices
 * List platform invoices where the current user is the recipient (scout payouts, candidate bonus).
 * Query: type, year (filter by invoice year from createdAt or paidAt).
 * Returns summary: totalAmountCents, totalCount for the filtered set.
 */
export async function GET(request: Request) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const yearParam = searchParams.get("year");

    const typeFilter = typeParam && VALID_TYPES.includes(typeParam as (typeof VALID_TYPES)[number]) ? typeParam : undefined;
    const year = yearParam && /^\d{4}$/.test(yearParam) ? parseInt(yearParam, 10) : undefined;
    const startOfYear = year !== undefined ? new Date(year, 0, 1) : undefined;
    const endOfYear = year !== undefined ? new Date(year + 1, 0, 1) : undefined;

    const where = {
      recipientUserId: userId,
      status: { in: [InvoiceStatus.sent, InvoiceStatus.paid] },
      ...(typeFilter ? { type: typeFilter as InvoiceType } : {}),
      ...(startOfYear && endOfYear
        ? {
            OR: [
              { createdAt: { gte: startOfYear, lt: endOfYear } },
              { paidAt: { gte: startOfYear, lt: endOfYear } },
            ],
          }
        : {}),
    };

    const [invoices, agg] = await Promise.all([
      prisma.invoice.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.invoice.aggregate({
        where,
        _sum: { amountCents: true },
        _count: true,
      }),
    ]);

    return NextResponse.json({
      invoices: invoices.map((inv) => ({
        id: inv.id,
        number: inv.number,
        amountCents: inv.amountCents,
        currency: inv.currency,
        status: inv.status,
        type: inv.type,
        description: inv.description,
        paidAt: inv.paidAt?.toISOString() ?? null,
        createdAt: inv.createdAt.toISOString(),
      })),
      summary: {
        totalAmountCents: agg._sum.amountCents ?? 0,
        totalCount: agg._count,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des reçus." }, { status: 500 });
  }
}
