import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  startAt: z.string().min(1),
  endAt: z.string().min(1),
});

/**
 * GET /api/recruiters/job-offers/[id]/slots
 * List interview slots for this offer (recruiter = offer owner).
 * Query: from=ISO (default: now), days=14 — only slots with startAt >= from and startAt < from+days.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const url = request.url ? new URL(request.url) : null;
    const fromParam = url?.searchParams.get("from");
    const daysParam = url?.searchParams.get("days");
    const from = fromParam ? new Date(fromParam) : new Date();
    const days = Math.min(90, Math.max(1, parseInt(daysParam ?? "14", 10) || 14));
    const to = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);

    const slots = await prisma.interviewSlot.findMany({
      where: {
        recruiterProfileId: profile.id,
        jobOfferId,
        startAt: { gte: from, lt: to },
      },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        interviewId: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      slots: slots.map((s) => ({
        ...s,
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
        createdAt: s.createdAt.toISOString(),
        booked: !!s.interviewId,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'ajout ou de la suppression du créneau. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/slots
 * Create one or more interview slots for this offer.
 * Body: { startAt, endAt } (one slot) or { slots: [{ startAt, endAt }, ...] } (multiple).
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
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));

    let toCreate: { startAt: string; endAt: string }[];
    if (Array.isArray(body.slots) && body.slots.length > 0) {
      const parsed = z.array(postSchema).safeParse(body.slots);
      if (!parsed.success) {
        return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
      }
      toCreate = parsed.data;
    } else {
      const parsed = postSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
      }
      toCreate = [parsed.data];
    }

    const created = await prisma.$transaction(
      toCreate.map(({ startAt, endAt }) => {
        const start = new Date(startAt);
        const end = new Date(endAt);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          throw new Error("Invalid date");
        }
        if (end.getTime() <= start.getTime()) {
          throw new Error("endAt must be after startAt");
        }
        return prisma.interviewSlot.create({
          data: {
            recruiterProfileId: profile.id,
            jobOfferId,
            startAt: start,
            endAt: end,
          },
          select: {
            id: true,
            startAt: true,
            endAt: true,
            createdAt: true,
          },
        });
      })
    );

    return NextResponse.json({
      slots: created.map((s) => ({
        ...s,
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
        createdAt: s.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof Error && e.message.includes("Invalid date")) {
      return NextResponse.json({ error: "Dates invalides" }, { status: 400 });
    }
    if (e instanceof Error && e.message.includes("endAt")) {
      return NextResponse.json({ error: "La fin doit être après le début" }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur lors de l'ajout ou de la suppression du créneau. Réessayez." }, { status: 500 });
  }
}
