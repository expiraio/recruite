import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getNextInvoiceNumber, createPlatformInvoice } from "@/lib/invoice-utils";

const J90_DAYS = 90;

/**
 * Pays J+90 commission to scouts: referrals hired at least 90 days ago get
 * commissionFullCents added to scout totalEarnedCents, referral marked paid_full.
 * Call from cron (e.g. daily). Secured by CRON_SECRET.
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "CRON_SECRET not configured" },
        { status: 500 }
      );
    }
    const authHeader = request.headers.get("authorization");
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    const headerSecret = request.headers.get("x-cron-secret");
    const provided = bearer ?? headerSecret;
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - J90_DAYS);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const due = await db.talentReferral.findMany({
      where: {
        status: "hired",
        hiredAt: { lte: cutoff, not: null },
        paidAt: null,
        commissionFullCents: { gt: 0 },
      },
      include: { scout: true },
    });

    let paid = 0;
    for (const ref of due) {
      const scoutId = ref.scoutId;
      const cents = ref.commissionFullCents ?? 0;
      if (cents <= 0) continue;

      const now = new Date();
      await db.talentReferral.update({
        where: { id: ref.id },
        data: { paidAt: now, status: "paid_full" },
      });

      const profile = await db.scoutProfile.findUnique({
        where: { userId: scoutId },
      });
      if (profile) {
        await db.scoutProfile.update({
          where: { id: profile.id },
          data: { totalEarnedCents: profile.totalEarnedCents + cents },
        });
      } else {
        await db.scoutProfile.create({
          data: { userId: scoutId, totalEarnedCents: cents },
        });
      }

      await prisma.notification.create({
        data: {
          userId: scoutId,
          type: "talent_referral_commission_paid",
          title: "Commission J+90 versée",
          body: `Votre commission de ${(cents / 100).toFixed(2)} € pour un recrutement a été créditée (période d'essai validée).`,
          link: "/dashboard/talent-broker",
        },
      });
      try {
        const number = await getNextInvoiceNumber();
        await createPlatformInvoice({
          number,
          recipientUserId: scoutId,
          amountCents: cents,
          type: "scout_payout",
          status: "paid",
          description: "Commission J+90 Talent Broker (période d'essai validée)",
          paidAt: now,
        });
      } catch (e) {
        console.error("Failed to create scout commission invoice:", e);
      }
      paid++;
    }

    return NextResponse.json({
      ok: true,
      due: due.length,
      paid,
      message: `${paid} commission(s) J+90 payée(s).`,
    });
  } catch (e) {
    console.error("Commission J+90 error:", e);
    return NextResponse.json(
      { error: "Failed to pay J+90 commissions" },
      { status: 500 }
    );
  }
}
