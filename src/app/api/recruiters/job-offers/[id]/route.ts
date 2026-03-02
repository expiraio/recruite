import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).optional(),
  city: z.string().max(120).nullable().optional(),
  location: z.string().max(255).nullable().optional(),
  employmentType: z.string().max(50).nullable().optional(),
  seniority: z.string().max(50).nullable().optional(),
  workMode: z.enum(["remote", "hybrid", "onsite", "flexible"]).nullable().optional(),
  skillsKeywords: z.string().max(2000).nullable().optional(),
  salaryMin: z.number().int().min(0).nullable().optional(),
  salaryMax: z.number().int().min(0).nullable().optional(),
  benefits: z.string().max(2000).nullable().optional(),
  status: z.enum(["draft", "published", "closed"]).optional(),
  // Match Réel — Contexte du poste / équipe
  workStyle: z.enum(["solo", "team", "balanced"]).nullable().optional(),
  workEnvironment: z.enum(["startup", "structured", "balanced"]).nullable().optional(),
  autonomyNeed: z.enum(["high", "low", "balanced"]).nullable().optional(),
  workPace: z.enum(["deep", "fast", "balanced"]).nullable().optional(),
  scout: z.boolean().optional(),
  screeningQuestions: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1).max(500),
        type: z.enum(["yes_no", "multiple_choice"]),
        options: z.array(z.string().max(200)).optional(),
        knockoutValues: z.array(z.string().max(200)),
      })
    )
    .nullable()
    .optional(),
  pipelineStages: z
    .array(
      z.object({
        value: z.string().min(1).max(80),
        label: z.string().min(1).max(120),
        displayOrder: z.number().int().min(0),
      })
    )
    .nullable()
    .optional(),
  anonymousUntilStage: z.string().max(80).nullable().optional(),
  schedulingLinkUrl: z.string().url().max(2000).nullable().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id, recruiterId: profile.id },
      include: {
        company: { select: { id: true, companyName: true, companyWebsite: true, description: true, logoUrl: true } },
        _count: { select: { applications: true } },
      },
    });
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(offer);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

/**
 * PATCH /api/recruiters/job-offers/[id]
 * Update or publish/close.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

    const data: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === "published" && offer.status !== "published") {
      data.publishedAt = new Date();
    }

    const updated = await prisma.jobOffer.update({
      where: { id },
      data,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

/**
 * DELETE /api/recruiters/job-offers/[id]
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.jobOffer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
