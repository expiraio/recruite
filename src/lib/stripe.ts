import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;
if (!secretKey && process.env.NODE_ENV === "production") {
  console.warn("STRIPE_SECRET_KEY is not set; billing will be disabled.");
}

export const stripe = secretKey ? new Stripe(secretKey) : null;

export const STRIPE_PRICE_ID_PRO = process.env.STRIPE_PRICE_ID_PRO ?? null;
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? null;

export function isStripeEnabled(): boolean {
  return Boolean(stripe && STRIPE_PRICE_ID_PRO);
}
