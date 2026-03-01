import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/me/invoices
 * List platform invoices where the current user is the recipient (scout payouts, candidate bonus).
 * For recruiters: use /api/billing/invoices for subscription + platform invoices (recruiterId).
 */
export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const invoices = await prisma.invoice.findMany({
      where: { recipientUserId: userId, status: { in: ["sent", "paid"] } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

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
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed to list invoices" }, { status: 500 });
  }
}
