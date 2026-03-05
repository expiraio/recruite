import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

async function generateInvoiceNumber(recruiterId: string): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `FACT-${year}-`;
  const existing = await prisma.devisInvoice.findMany({
    where: { recruiterId, number: { startsWith: prefix } },
    select: { number: true },
    orderBy: { number: "desc" },
    take: 1,
  });
  const nextNum = existing.length === 0 ? 1 : parseInt(existing[0].number.slice(prefix.length), 10) + 1;
  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

/**
 * POST /api/recruiters/devis/[id]/convert-to-invoice
 * Creates a DevisInvoice from an accepted devis. Idempotent: if invoice already exists, returns it.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const devis = await prisma.devis.findFirst({
      where: { id, recruiterId: profile.id },
      include: { invoice: true },
    });
    if (!devis) return NextResponse.json({ error: "Devis introuvable." }, { status: 404 });
    if (devis.status !== "accepted") {
      return NextResponse.json(
        { error: "Seul un devis accepté peut être converti en facture." },
        { status: 400 }
      );
    }
    if (devis.invoice) {
      return NextResponse.json({ id: devis.invoice.id, number: devis.invoice.number });
    }
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + 30); // default 30 days
    const number = await generateInvoiceNumber(profile.id);
    const invoice = await prisma.devisInvoice.create({
      data: {
        devisId: devis.id,
        recruiterId: profile.id,
        clientId: devis.clientId,
        number,
        totalHtCents: devis.totalHtCents ?? devis.totalCents,
        totalTvaCents: devis.totalTvaCents ?? 0,
        totalCents: devis.totalCents,
        currency: devis.currency,
        dueAt,
        lineItems: Array.isArray(devis.lineItems) ? devis.lineItems : [],
      },
    });
    return NextResponse.json({ id: invoice.id, number: invoice.number });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors de la conversion en facture." },
      { status: 500 }
    );
  }
}
