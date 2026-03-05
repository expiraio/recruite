import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import { replaceOfferLetterPlaceholders } from "@/lib/offer-letter-templates";

const postSchema = z.object({
  bodyHtml: z.string().min(1),
  sendEmail: z.boolean().optional(),
});

const DEFAULT_EXPIRY_DAYS = 5;

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter
 * Get the offer letter for this application (if any).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
      include: {
        onboardingChecklistItems: { orderBy: { displayOrder: "asc" } },
        currentApproval: {
          include: {
            submittedBy: { select: { id: true, firstName: true, lastName: true } },
            steps: {
              orderBy: { stepOrder: "asc" },
              include: { approver: { select: { id: true, firstName: true, lastName: true } } },
            },
          },
        },
      },
    });
    if (!letter) return NextResponse.json({ letter: null });

    return NextResponse.json({
      letter: {
        id: letter.id,
        status: letter.status,
        bodyHtml: letter.bodyHtml,
        sentAt: letter.sentAt,
        signedAt: letter.signedAt,
        expiresAt: letter.expiresAt,
        handoffUrl: letter.handoffUrl,
        startDate: letter.startDate,
        createdAt: letter.createdAt,
        onboardingChecklistItems: letter.onboardingChecklistItems.map((i) => ({
          id: i.id,
          role: i.role,
          label: i.label,
          done: i.done,
          displayOrder: i.displayOrder,
        })),
        currentApproval: letter.currentApproval
          ? {
              id: letter.currentApproval.id,
              status: letter.currentApproval.status,
              submittedAt: letter.currentApproval.submittedAt,
              submittedBy: letter.currentApproval.submittedBy,
              steps: letter.currentApproval.steps.map((s) => ({
                id: s.id,
                stepOrder: s.stepOrder,
                approver: s.approver,
                status: s.status,
                commentedAt: s.commentedAt,
                comment: s.comment,
              })),
            }
          : null,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de la lettre d'offre. Réessayez." }, { status: 500 });
  }
}

const patchSchema = z.object({
  handoffUrl: z.union([z.string().url().max(2000), z.literal("")]).nullable().optional(),
  startDate: z.string().max(10).nullable().optional(), // YYYY-MM-DD
});

/**
 * PATCH /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter
 * Update offer letter metadata (e.g. handoff URL to onboarding).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
    });
    if (!letter) return NextResponse.json({ error: "Lettre d'offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });

    const handoffUrl = parsed.data.handoffUrl === "" || parsed.data.handoffUrl === null ? null : parsed.data.handoffUrl ?? undefined;
    const startDate = parsed.data.startDate === "" || parsed.data.startDate === null ? null : parsed.data.startDate != null ? new Date(parsed.data.startDate) : undefined;
    const updated = await prisma.offerLetter.update({
      where: { id: letter.id },
      data: {
        ...(handoffUrl !== undefined && { handoffUrl }),
        ...(startDate !== undefined && { startDate }),
      },
    });

    return NextResponse.json({
      letter: {
        id: updated.id,
        status: updated.status,
        handoffUrl: updated.handoffUrl,
        startDate: updated.startDate,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de la lettre d'offre. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter
 * Create or update offer letter. If sendEmail: true, generate token, set sent, and email candidate.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
      include: { company: true },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobOfferId },
      include: {
        candidate: { include: { user: { select: { email: true } } } },
        jobOffer: { select: { title: true } },
      },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });

    const sendEmailToCandidate = parsed.data.sendEmail === true;
    const companyName = offer.company?.companyName ?? "L'entreprise";

    let letter = await prisma.offerLetter.findUnique({
      where: { applicationId },
    });

    if (letter) {
      if (letter.status !== "draft" && sendEmailToCandidate) {
        return NextResponse.json({ error: "Letter already sent" }, { status: 400 });
      }
      if (letter.status === "pending_approval") {
        return NextResponse.json({ error: "La lettre est en attente d'approbation." }, { status: 400 });
      }
      letter = await prisma.offerLetter.update({
        where: { id: letter.id },
        data: sendEmailToCandidate
          ? {
              bodyHtml: parsed.data.bodyHtml,
              status: "sent",
              viewToken: randomBytes(32).toString("hex"),
              sentAt: new Date(),
              expiresAt: new Date(Date.now() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
            }
          : { bodyHtml: parsed.data.bodyHtml },
      });
    } else {
      letter = await prisma.offerLetter.create({
        data: {
          applicationId,
          bodyHtml: parsed.data.bodyHtml,
          ...(sendEmailToCandidate
            ? {
                status: "sent" as const,
                viewToken: randomBytes(32).toString("hex"),
                sentAt: new Date(),
                expiresAt: new Date(Date.now() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
              }
            : {}),
        },
      });
    }

    if (sendEmailToCandidate && letter.viewToken) {
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
        (typeof request.url === "string" ? new URL(request.url).origin : "");
      const viewUrl = `${baseUrl}/offer/${letter.viewToken}`;
      const candidateEmail = app.candidate.user?.email;
      if (candidateEmail) {
        await sendEmail({
          to: candidateEmail,
          subject: `Votre offre — ${app.jobOffer.title}`,
          html: `
            <p>Bonjour ${app.candidate.firstName} ${app.candidate.lastName},</p>
            <p>${companyName} vous envoie une lettre d'offre pour le poste « ${app.jobOffer.title } ».</p>
            <p><a href="${viewUrl}">Voir la lettre d'offre</a></p>
            <p>Ce lien est personnel et expire dans ${DEFAULT_EXPIRY_DAYS} jours.</p>
          `,
        });
      }
    }

    return NextResponse.json({
      letter: {
        id: letter.id,
        status: letter.status,
        bodyHtml: letter.bodyHtml,
        sentAt: letter.sentAt,
        expiresAt: letter.expiresAt,
        handoffUrl: letter.handoffUrl,
        startDate: letter.startDate,
        createdAt: letter.createdAt,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de la lettre d'offre. Réessayez." }, { status: 500 });
  }
}
