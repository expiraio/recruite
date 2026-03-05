import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { stripe, isStripeEnabled } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export type InvoiceItem = {
  id: string;
  source: "stripe" | "platform";
  number: string | null;
  amountPaid: number;
  amountCents?: number;
  created: number;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
  status: string;
  paidAt?: string | null;
  description?: string | null;
};

/** List invoices: Stripe (paid) + platform-issued for current recruiter. */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const recruiterId = profile.id;

    const [stripeInvoices, platformInvoices] = await Promise.all([
      (async (): Promise<InvoiceItem[]> => {
        const customerId = (profile as { stripeCustomerId?: string | null }).stripeCustomerId;
        if (!isStripeEnabled() || !stripe || !customerId) return [];
        const list = await stripe.invoices.list({
          customer: customerId,
          limit: 24,
          status: "paid",
        });
        return (list.data ?? []).map((inv) => ({
          id: inv.id,
          source: "stripe" as const,
          number: inv.number ?? null,
          amountPaid: inv.amount_paid ?? 0,
          created: inv.created ?? 0,
          hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
          invoicePdf: inv.invoice_pdf ?? null,
          status: inv.status ?? "unknown",
        }));
      })(),
      prisma.invoice.findMany({
        where: { recruiterId, status: { in: ["sent", "paid"] } },
        orderBy: { createdAt: "desc" },
        take: 24,
      }).then((list) =>
        list.map((inv) => ({
          id: inv.id,
          source: "platform" as const,
          number: inv.number,
          amountPaid: inv.status === "paid" ? inv.amountCents : 0,
          amountCents: inv.amountCents,
          created: Math.floor(inv.createdAt.getTime() / 1000),
          hostedInvoiceUrl: null as string | null,
          invoicePdf: null as string | null,
          status: inv.status,
          paidAt: inv.paidAt?.toISOString() ?? null,
          description: inv.description,
        }))
      ),
    ]);

    const invoices: InvoiceItem[] = [
      ...stripeInvoices,
      ...platformInvoices.map((p) => ({
        ...p,
        amountPaid: p.amountPaid || p.amountCents || 0,
      })),
    ].sort((a, b) => b.created - a.created);

    return NextResponse.json({ invoices });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des factures." }, { status: 500 });
  }
}
