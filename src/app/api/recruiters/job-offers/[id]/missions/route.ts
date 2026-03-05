import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  title: z.string().min(1, "Titre requis").max(200),
  description: z.string().min(1, "Description requise").max(10000),
  type: z.enum(["code", "design", "other"]),
  estimatedHours: z.number().int().min(1).max(24),
  rewardCents: z.number().int().min(500).max(50000), // 5€ to 500€
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * GET /api/recruiters/job-offers/[id]/missions
 * List pre-hire missions for this offer (recruiter only).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const missions = await prisma.preHireMission.findMany({
      where: { jobOfferId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { submissions: true } } },
    });
    return NextResponse.json({ missions });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/missions
 * Create a pre-hire mission (recruiter only).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const deadline = new Date(parsed.data.deadline);
    if (isNaN(deadline.getTime()) || deadline <= new Date()) {
      return NextResponse.json({ error: "La date limite doit être dans le futur" }, { status: 400 });
    }

    const mission = await prisma.preHireMission.create({
      data: {
        jobOfferId,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        type: parsed.data.type,
        estimatedHours: parsed.data.estimatedHours,
        rewardCents: parsed.data.rewardCents,
        deadline,
        status: "open",
      },
    });
    return NextResponse.json(mission);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
