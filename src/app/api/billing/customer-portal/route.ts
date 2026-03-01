import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { stripe, isStripeEnabled } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    if (!isStripeEnabled()) {
      return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
    }
    const customerId = (profile as { stripeCustomerId?: string | null }).stripeCustomerId;
    if (!customerId || !stripe) {
      return NextResponse.json({ error: "No billing account" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const returnUrl = typeof body.returnUrl === "string" ? body.returnUrl : undefined;
    const origin = request.headers.get("origin") || request.headers.get("referer") || "";
    const baseUrl = origin.split("/").slice(0, 3).join("/") || process.env.NEXTAUTH_URL || "http://localhost:3000";
    const defaultReturn = `${baseUrl}/dashboard/plans`;

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl || defaultReturn,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Portal failed" }, { status: 500 });
  }
}
