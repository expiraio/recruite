import { NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { stripe, isStripeEnabled } from "@/lib/stripe";

/** Get default payment method (card last4, brand) for display. Update/remove via Customer Portal. */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const customerId = (profile as { stripeCustomerId?: string | null }).stripeCustomerId;
    if (!isStripeEnabled() || !stripe || !customerId) {
      return NextResponse.json({ paymentMethod: null });
    }

    const customer = await stripe.customers.retrieve(customerId);
    if (customer.deleted || !("invoice_settings" in customer)) {
      return NextResponse.json({ paymentMethod: null });
    }

    const defaultPaymentMethodId =
      typeof customer.invoice_settings?.default_payment_method === "string"
        ? customer.invoice_settings.default_payment_method
        : customer.invoice_settings?.default_payment_method?.id ?? null;

    if (!defaultPaymentMethodId) {
      return NextResponse.json({ paymentMethod: null });
    }

    const pm = await stripe.paymentMethods.retrieve(defaultPaymentMethodId);
    const card = pm.card;
    if (!card) {
      return NextResponse.json({ paymentMethod: null });
    }

    return NextResponse.json({
      paymentMethod: {
        brand: card.brand ?? "card",
        last4: card.last4 ?? "****",
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ paymentMethod: null });
  }
}
