import { prisma } from "@/lib/prisma";

/**
 * Generate next platform invoice number: INV-YYYY-NNNNN.
 */
export async function getNextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const last = await prisma.invoice.findFirst({
    where: { number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const nextNum = last ? parseInt(last.number.replace(prefix, ""), 10) + 1 : 1;
  return `${prefix}${String(nextNum).padStart(5, "0")}`;
}

export type CreatePlatformInvoiceParams = {
  number: string;
  amountCents: number;
  currency?: string;
  type: "subscription" | "bounty" | "scout_payout" | "candidate_bonus" | "credit" | "other";
  status?: "draft" | "sent" | "paid";
  description?: string | null;
  stripeInvoiceId?: string | null;
  paidAt?: Date | null;
  recruiterId?: string | null;
  recipientUserId?: string | null;
};

/**
 * Create a platform invoice. Caller must ensure either recruiterId or recipientUserId is set.
 */
export async function createPlatformInvoice(params: CreatePlatformInvoiceParams) {
  const {
    number,
    amountCents,
    currency = "EUR",
    type,
    status = "paid",
    description = null,
    stripeInvoiceId = null,
    paidAt = new Date(),
    recruiterId = null,
    recipientUserId = null,
  } = params;

  return prisma.invoice.create({
    data: {
      number,
      recruiterId,
      recipientUserId,
      amountCents,
      currency,
      type,
      status,
      description,
      stripeInvoiceId,
      paidAt: status === "paid" ? paidAt : null,
    },
  });
}
