import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const createSchema = z.object({
  jobOfferId: z.string().cuid().optional(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  rewardCents: z.number().int().min(1000), // min 10€
  deadline: z.string().optional(), // ISO date or datetime
});

/**
 * GET /api/recruiters/bounties
 * List bounties for the current recruiter.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const list = await prisma.bounty.findMany({
      where: { recruiterId: profile.id },
      orderBy: { createdAt: "desc" },
      include: {
        jobOffer: { select: { id: true, title: true, status: true } },
        _count: { select: { talentReferrals: true } },
      },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/bounties
 * Create a bounty (draft by default; escrow in Phase 2).
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });

    const { jobOfferId, title, description, rewardCents, deadline } = parsed.data;

    if (jobOfferId) {
      const offer = await prisma.jobOffer.findFirst({
        where: { id: jobOfferId, recruiterId: profile.id },
      });
      if (!offer) return NextResponse.json({ error: "Job offer not found or not yours" }, { status: 404 });
    }

    const bounty = await prisma.bounty.create({
      data: {
        recruiterId: profile.id,
        jobOfferId: jobOfferId ?? null,
        title,
        description: description ?? null,
        rewardCents,
        deadline: deadline ? new Date(deadline) : null,
        escrowStatus: "draft",
      },
      include: {
        jobOffer: { select: { id: true, title: true } },
      },
    });
    return NextResponse.json(bounty);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
