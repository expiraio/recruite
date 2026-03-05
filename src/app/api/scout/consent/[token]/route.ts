import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/scout/consent/[token]
 * Resolve consent token to show referral summary (for consent page).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const referral = await prisma.talentReferral.findUnique({
      where: { consentToken: token },
      select: {
        id: true,
        status: true,
        consentTokenExpiresAt: true,
        jobOffer: { select: { title: true, company: { select: { companyName: true } } } },
        bounty: { select: { title: true, rewardCents: true } },
      },
    });
    if (!referral) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });
    if (referral.status !== "pending_consent") return NextResponse.json({ error: "Already answered" }, { status: 400 });
    if (referral.consentTokenExpiresAt && referral.consentTokenExpiresAt < new Date()) return NextResponse.json({ error: "Link expired" }, { status: 400 });

    return NextResponse.json({
      jobTitle: referral.jobOffer?.title ?? referral.bounty?.title,
      companyName: referral.jobOffer?.company?.companyName ?? null,
      rewardCents: referral.bounty?.rewardCents ?? null,
      expiresAt: referral.consentTokenExpiresAt,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
