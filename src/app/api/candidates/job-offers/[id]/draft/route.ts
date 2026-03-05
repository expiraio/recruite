import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const payloadSchema = z.object({
  message: z.string().max(2000).optional(),
  blindMode: z.boolean().optional(),
  screeningAnswers: z.record(z.string(), z.string()).optional(),
  diversityConsent: z.boolean().optional(),
  gender: z.enum(["male", "female", "non_binary", "prefer_not_to_say"]).optional(),
  applicationSource: z.string().max(100).optional(),
  utmSource: z.string().max(200).optional(),
  utmMedium: z.string().max(200).optional(),
  utmCampaign: z.string().max(200).optional(),
  referralCode: z.string().max(32).optional(),
});

/**
 * GET /api/candidates/job-offers/[id]/draft
 * Return the application draft for this offer (candidate only).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, status: "published" },
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const draft = await prisma.applicationDraft.findUnique({
      where: {
        candidateId_jobOfferId: { candidateId: profile.id, jobOfferId },
      },
      select: { payload: true, updatedAt: true },
    });
    if (!draft) return NextResponse.json({ draft: null });
    return NextResponse.json({
      draft: {
        payload: draft.payload as Record<string, unknown>,
        updatedAt: draft.updatedAt.toISOString(),
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'enregistrement du brouillon. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/candidates/job-offers/[id]/draft
 * Save or update application draft (candidate only).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, status: "published" },
      select: { id: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });

    const payload = parsed.data as Record<string, unknown>;
    const jsonPayload = payload as Prisma.InputJsonValue;
    const draft = await prisma.applicationDraft.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: profile.id, jobOfferId },
      },
      create: {
        candidateId: profile.id,
        jobOfferId,
        payload: jsonPayload,
      },
      update: { payload: jsonPayload },
      select: { id: true, updatedAt: true },
    });
    return NextResponse.json({ ok: true, updatedAt: draft.updatedAt.toISOString() });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'enregistrement du brouillon. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/candidates/job-offers/[id]/draft
 * Remove application draft (candidate only).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    await prisma.applicationDraft.deleteMany({
      where: {
        candidateId: profile.id,
        jobOfferId,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'enregistrement du brouillon. Réessayez." }, { status: 500 });
  }
}
