import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { stripe, isStripeEnabled } from "@/lib/stripe";

const REFUND_REASONS = ["duplicate", "fraudulent", "requested_by_customer"] as const;

/**
 * POST: Create a manual refund (admin only).
 * Body: { chargeId: string, amount?: number, reason?: string }
 * - chargeId: Stripe charge ID (e.g. ch_xxx)
 * - amount: optional, in cents; if omitted, full refund
 * - reason: optional, one of duplicate | fraudulent | requested_by_customer
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    if (!isStripeEnabled() || !stripe) {
      return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const chargeId = typeof body.chargeId === "string" ? body.chargeId.trim() : "";
    if (!chargeId || !chargeId.startsWith("ch_")) {
      return NextResponse.json(
        { error: "Invalid chargeId. Provide a Stripe charge ID (ch_...)." },
        { status: 400 }
      );
    }

    const amount = typeof body.amount === "number" && body.amount > 0 ? Math.round(body.amount) : undefined;
    const reason =
      typeof body.reason === "string" && REFUND_REASONS.includes(body.reason as (typeof REFUND_REASONS)[number])
        ? (body.reason as (typeof REFUND_REASONS)[number])
        : undefined;

    const refund = await stripe.refunds.create({
      charge: chargeId,
      amount,
      reason,
    });

    return NextResponse.json({
      id: refund.id,
      amount: refund.amount,
      status: refund.status,
    });
  } catch (e: unknown) {
    if (e instanceof Response) return e;
    const err = e as { type?: string; message?: string };
    const message =
      err.type === "StripeInvalidRequestError"
        ? err.message ?? "Invalid request"
        : "Refund failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
