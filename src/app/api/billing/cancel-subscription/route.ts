import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { stripe, isStripeEnabled } from "@/lib/stripe";

/** Set subscription to cancel at period end (or cancel immediately if body.cancelNow === true). */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    if (!isStripeEnabled()) {
      return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
    }
    const subId = (profile as { stripeSubscriptionId?: string | null }).stripeSubscriptionId;
    if (!subId || !stripe) {
      return NextResponse.json({ error: "No active subscription" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const cancelNow = body.cancelNow === true;

    if (cancelNow) {
      await stripe.subscriptions.cancel(subId);
      await prisma.recruiterProfile.update({
        where: { id: profile.id },
        data: {
          subscriptionStatus: "canceled",
          subscriptionPlan: "starter",
          subscriptionEndDate: new Date(),
          stripeSubscriptionId: null,
          cancelAtPeriodEnd: false,
          monthlyContactLimit: 5,
        } as Record<string, unknown>,
      });
      return NextResponse.json({ canceled: true });
    }

    await stripe.subscriptions.update(subId, {
      cancel_at_period_end: true,
    });
    await prisma.recruiterProfile.update({
      where: { id: profile.id },
      data: { cancelAtPeriodEnd: true } as Record<string, unknown>,
    });
    return NextResponse.json({ cancelAtPeriodEnd: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Cancel failed" }, { status: 500 });
  }
}
