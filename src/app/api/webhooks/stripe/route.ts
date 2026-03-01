import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe, STRIPE_WEBHOOK_SECRET, isStripeEnabled } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getNextInvoiceNumber, createPlatformInvoice } from "@/lib/invoice-utils";

const PRO_CONTACT_LIMIT = 50;
const STARTER_CONTACT_LIMIT = 5;

export async function POST(request: Request) {
  if (!isStripeEnabled() || !STRIPE_WEBHOOK_SECRET || !stripe) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const headersList = await headers();
  const sig = headersList.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: { type: string; data?: { object?: Record<string, unknown> } };
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET) as unknown as typeof event;
  } catch (err) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data?.object as {
          subscription?: string;
          customer?: string;
          metadata?: { recruiterProfileId?: string };
        };
        const recruiterProfileId = session.metadata?.recruiterProfileId;
        if (!recruiterProfileId || !session.subscription) break;

        const subscription = await stripe.subscriptions.retrieve(session.subscription) as { current_period_end?: number };
        const currentPeriodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null;

        await prisma.recruiterProfile.update({
          where: { id: recruiterProfileId },
          data: {
            stripeCustomerId: (session.customer as string) ?? undefined,
            stripeSubscriptionId: session.subscription,
            subscriptionPlan: "pro",
            subscriptionStatus: "active",
            subscriptionStartDate: new Date(),
            subscriptionEndDate: currentPeriodEnd,
            cancelAtPeriodEnd: false,
            monthlyContactLimit: PRO_CONTACT_LIMIT,
          },
        });
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data?.object as {
          id: string;
          status?: string;
          cancel_at_period_end?: boolean;
          current_period_end?: number;
          metadata?: { recruiterProfileId?: string };
        };
        const recruiterProfileId = sub.metadata?.recruiterProfileId;
        if (!recruiterProfileId) break;

        const profile = await prisma.recruiterProfile.findUnique({
          where: { id: recruiterProfileId },
          select: { id: true },
        });
        if (!profile) break;

        if (event.type === "customer.subscription.deleted" || sub.status === "canceled") {
          await prisma.recruiterProfile.update({
            where: { id: recruiterProfileId },
            data: {
              subscriptionPlan: "starter",
              subscriptionStatus: "canceled",
              subscriptionEndDate: new Date(),
              stripeSubscriptionId: null,
              cancelAtPeriodEnd: false,
              monthlyContactLimit: STARTER_CONTACT_LIMIT,
            },
          });
        } else {
          const currentPeriodEnd = sub.current_period_end
            ? new Date(sub.current_period_end * 1000)
            : null;
          const status =
            sub.status === "active"
              ? "active"
              : sub.status === "past_due"
                ? "past_due"
                : sub.status === "canceled"
                  ? "canceled"
                  : "paused";
          await prisma.recruiterProfile.update({
            where: { id: recruiterProfileId },
            data: {
              subscriptionStatus: status,
              subscriptionEndDate: currentPeriodEnd,
              cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
            },
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const inv = event.data?.object as {
          id?: string;
          customer?: string;
          amount_paid?: number;
          subscription?: string;
          number?: string | null;
          description?: string | null;
        };
        if (!inv?.customer || inv.amount_paid == null) break;
        const recruiter = await prisma.recruiterProfile.findFirst({
          where: { stripeCustomerId: inv.customer as string },
          select: { id: true },
        });
        if (!recruiter) break;
        try {
          const number = await getNextInvoiceNumber();
          await createPlatformInvoice({
            number,
            recruiterId: recruiter.id,
            amountCents: inv.amount_paid,
            type: "subscription",
            status: "paid",
            description: inv.description ?? `Abonnement CVthèque${inv.number ? ` — Facture ${inv.number}` : ""}`,
            stripeInvoiceId: inv.id ?? null,
            paidAt: new Date(),
          });
        } catch (e) {
          console.error("Failed to create platform invoice for Stripe payment:", e);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data?.object as { subscription?: string };
        if (invoice.subscription && stripe) {
          const sub = await stripe.subscriptions.retrieve(invoice.subscription as string);
          const recruiterProfileId = sub.metadata?.recruiterProfileId;
          if (recruiterProfileId) {
            await prisma.recruiterProfile.update({
              where: { id: recruiterProfileId },
              data: { subscriptionStatus: "past_due" },
            });
            // Dunning email: ask to update payment method
            const profile = await prisma.recruiterProfile.findUnique({
              where: { id: recruiterProfileId },
              select: { userId: true },
            });
            if (profile) {
              const user = await prisma.user.findUnique({
                where: { id: profile.userId },
                select: { email: true },
              });
              if (user?.email) {
                await sendEmail({
                  to: user.email,
                  subject: "CVthèque – Échec de paiement",
                  html: `<p>Le dernier prélèvement de votre abonnement CVthèque a échoué.</p><p>Veuillez <a href="${process.env.NEXTAUTH_URL ?? "https://app.example.com"}/dashboard/plans">mettre à jour votre moyen de paiement</a> pour éviter l’interruption de votre accès.</p><p>Cordialement,<br/>L’équipe CVthèque</p>`,
                  text: "Le dernier prélèvement de votre abonnement CVthèque a échoué. Veuillez mettre à jour votre moyen de paiement depuis votre tableau de bord (Plans) pour éviter l'interruption de votre accès.",
                });
              }
            }
          }
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error("Stripe webhook error:", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
