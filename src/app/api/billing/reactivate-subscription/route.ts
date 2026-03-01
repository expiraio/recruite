import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { stripe, isStripeEnabled } from "@/lib/stripe";

/** Clear cancel_at_period_end so the subscription renews. */
export async function POST() {
  try {
    const { profile } = await requireRecruiter();
    if (!isStripeEnabled()) {
      return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
    }
    const subId = (profile as { stripeSubscriptionId?: string | null }).stripeSubscriptionId;
    if (!subId || !stripe) {
      return NextResponse.json({ error: "No subscription" }, { status: 400 });
    }

    await stripe.subscriptions.update(subId, {
      cancel_at_period_end: false,
    });
    await prisma.recruiterProfile.update({
      where: { id: profile.id },
      data: { cancelAtPeriodEnd: false } as Record<string, unknown>,
    });
    return NextResponse.json({ reactivated: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Reactivate failed" }, { status: 500 });
  }
}
