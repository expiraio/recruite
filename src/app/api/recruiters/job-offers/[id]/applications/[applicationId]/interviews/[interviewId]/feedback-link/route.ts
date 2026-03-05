import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  expiresInDays: z.number().int().min(1).max(30).default(7),
  invitedEmail: z.string().email().max(255).optional().or(z.literal("")),
});

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/interviews/[interviewId]/feedback-link
 * List feedback links (tokens) for this interview.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string; interviewId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId, interviewId } = await params;

    const interview = await prisma.interview.findFirst({
      where: {
        id: interviewId,
        applicationId,
        recruiterProfileId: profile.id,
      },
    });
    if (!interview) return NextResponse.json({ error: "Entretien introuvable." }, { status: 404 });

    const tokens = await prisma.interviewFeedbackToken.findMany({
      where: { interviewId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        token: true,
        expiresAt: true,
        invitedEmail: true,
        submittedAt: true,
        createdAt: true,
      },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    return NextResponse.json(
      tokens.map((t) => ({
        id: t.id,
        url: `${baseUrl}/interview-feedback/${t.token}`,
        expiresAt: t.expiresAt.toISOString(),
        invitedEmail: t.invitedEmail,
        submittedAt: t.submittedAt?.toISOString() ?? null,
        createdAt: t.createdAt.toISOString(),
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du lien de feedback. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/interviews/[interviewId]/feedback-link
 * Create a tokenized feedback link for an external interviewer (e.g. manager). No ATS account required.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string; interviewId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId, interviewId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const interview = await prisma.interview.findFirst({
      where: {
        id: interviewId,
        applicationId,
        recruiterProfileId: profile.id,
      },
      include: {
        application: { select: { id: true, jobOfferId: true } },
      },
    });
    if (!interview || !interview.application) {
      return NextResponse.json({ error: "Interview not found or not linked to this application" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parsed.data.expiresInDays);
    const invitedEmail = parsed.data.invitedEmail?.trim() || null;
    const token = randomBytes(32).toString("hex");

    const feedbackToken = await prisma.interviewFeedbackToken.create({
      data: {
        interviewId: interview.id,
        token,
        expiresAt,
        invitedEmail,
      },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const url = `${baseUrl}/interview-feedback/${feedbackToken.token}`;

    return NextResponse.json({
      id: feedbackToken.id,
      token: feedbackToken.token,
      url,
      expiresAt: feedbackToken.expiresAt.toISOString(),
      invitedEmail: feedbackToken.invitedEmail,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du lien de feedback. Réessayez." }, { status: 500 });
  }
}
