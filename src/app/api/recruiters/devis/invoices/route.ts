import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/devis/invoices
 * List invoices for the recruiter.
 * Query: page (optional, 1-based), pageSize (optional, default 50).
 * If page/pageSize are provided, returns { items, total }. Otherwise returns the full array (backward compatible).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get("page");
    const pageSizeParam = searchParams.get("pageSize");
    const usePagination = pageParam != null && pageSizeParam != null;
    const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(pageSizeParam ?? "50", 10) || 50));
    const skip = usePagination ? (page - 1) * pageSize : 0;
    const take = usePagination ? pageSize : undefined;

    const where = { recruiterId: profile.id };

    if (usePagination) {
      const [items, total] = await Promise.all([
        prisma.devisInvoice.findMany({
          where,
          include: { devis: { select: { id: true, reference: true, clientName: true } } },
          orderBy: { createdAt: "desc" },
          skip,
          take,
        }),
        prisma.devisInvoice.count({ where }),
      ]);
      return NextResponse.json({ items, total });
    }

    const invoices = await prisma.devisInvoice.findMany({
      where,
      include: { devis: { select: { id: true, reference: true, clientName: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(invoices);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}
