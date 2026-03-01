import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { stripe, isStripeEnabled, STRIPE_PRICE_ID_PRO } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    if (!isStripeEnabled() || !STRIPE_PRICE_ID_PRO) {
      return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const planId = typeof body.planId === "string" ? body.planId : "pro";
    if (planId !== "pro") {
      return NextResponse.json({ error: "Invalid plan. Only 'pro' is available for checkout." }, { status: 400 });
    }

    const origin = request.headers.get("origin") || request.headers.get("referer") || "";
    const baseUrl = origin.split("/").slice(0, 3).join("/") || process.env.NEXTAUTH_URL || "http://localhost:3000";
    const successUrl = `${baseUrl}/dashboard/plans?success=true`;
    const cancelUrl = `${baseUrl}/dashboard/plans?canceled=true`;

    const profileWithStripe = profile as { id: string; userId: string; stripeCustomerId?: string | null; subscriptionStatus?: string };
    let customerId = profileWithStripe.stripeCustomerId ?? null;
    if (!customerId && stripe) {
      const user = await prisma.user.findUnique({
        where: { id: profileWithStripe.userId },
        select: { email: true },
      });
      const customer = await stripe.customers.create({
        email: user?.email ?? undefined,
        metadata: { recruiterProfileId: profileWithStripe.id },
      });
      customerId = customer.id;
      await prisma.recruiterProfile.update({
        where: { id: profileWithStripe.id },
        data: { stripeCustomerId: customerId } as Record<string, unknown>,
      });
    }

    if (!stripe || !customerId) {
      return NextResponse.json({ error: "Unable to create checkout" }, { status: 500 });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: STRIPE_PRICE_ID_PRO, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { recruiterProfileId: profile.id },
      subscription_data: {
        metadata: { recruiterProfileId: profile.id },
        trial_period_days: (profileWithStripe as { stripeSubscriptionId?: string | null }).stripeSubscriptionId ? 0 : 14,
      },
      allow_promotion_codes: true,
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Checkout failed" }, { status: 500 });
  }
}
