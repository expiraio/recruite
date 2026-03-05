import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { randomBytes } from "crypto";

const createSchema = z.object({
  candidateId: z.string().min(1, "candidateId requis"),
  jobOfferId: z.string().min(1).optional(),
  bountyId: z.string().min(1).optional(),
}).refine((d) => (d.jobOfferId?.trim()?.length ?? 0) > 0 || (d.bountyId?.trim()?.length ?? 0) > 0, {
  message: "Choisissez une offre ou un bounty",
  path: ["jobOfferId"],
});

/**
 * GET /api/scout/referrals
 * List referrals for the current user (as scout).
 */
export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const list = await prisma.talentReferral.findMany({
      where: { scoutId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, currentTitle: true } },
        jobOffer: { select: { id: true, title: true, status: true } },
        bounty: { select: { id: true, title: true, rewardCents: true, escrowStatus: true } },
      },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/scout/referrals
 * Create a referral (pending candidate consent). Generates consent token.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.message || parsed.error.issues.map((e: { message?: string }) => e.message).filter(Boolean).join("; ") || "Données invalides";
      return NextResponse.json({ error: "Validation échouée", details: parsed.error.flatten(), message: msg }, { status: 400 });
    }

    const { candidateId: rawCandidateId, jobOfferId: rawJobOfferId, bountyId: rawBountyId } = parsed.data;
    const candidateId = rawCandidateId.trim();
    const jobOfferId = rawJobOfferId?.trim() || null;
    const bountyId = rawBountyId?.trim() || null;
    if (!jobOfferId && !bountyId) return NextResponse.json({ error: "Choisissez une offre ou un bounty" }, { status: 400 });

    // No self-referral: scout must not be the candidate
    const candidate = await prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      select: { userId: true },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    if (candidate.userId === userId) return NextResponse.json({ error: "Self-referral is not allowed" }, { status: 400 });

    if (jobOfferId) {
      const existing = await prisma.talentReferral.findFirst({
        where: { candidateId, jobOfferId },
      });
      if (existing) return NextResponse.json({ error: "This candidate is already referred for this job offer" }, { status: 409 });
    }
    if (bountyId) {
      const existing = await prisma.talentReferral.findFirst({
        where: { candidateId, bountyId },
      });
      if (existing) return NextResponse.json({ error: "This candidate is already referred for this bounty" }, { status: 409 });
    }

    const consentToken = randomBytes(24).toString("hex");
    const consentTokenExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h

    const referral = await prisma.talentReferral.create({
      data: {
        scoutId: userId,
        candidateId,
        jobOfferId: jobOfferId ?? null,
        bountyId: bountyId ?? null,
        status: "pending_consent",
        consentToken,
        consentTokenExpiresAt,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true } },
        jobOffer: { select: { id: true, title: true } },
        bounty: { select: { id: true, title: true, rewardCents: true } },
      },
    });

    // Ensure scout profile exists (create on first referral)
    await prisma.scoutProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    return NextResponse.json({
      ...referral,
      consentLink: `${process.env.NEXTAUTH_URL ?? ""}/talent-broker/consent?token=${consentToken}`,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
