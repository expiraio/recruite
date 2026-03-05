import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/public/offer-letter/[token]
 * Return offer letter content by view token (for candidate view, no auth).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { viewToken: token },
      include: {
        application: {
          include: {
            candidate: { select: { firstName: true, lastName: true } },
            jobOffer: {
              select: { title: true },
              include: { company: { select: { companyName: true } } },
            },
          },
        },
      },
    });

    if (!letter) return NextResponse.json({ error: "Lettre d'offre introuvable." }, { status: 404 });
    if (letter.status === "withdrawn") return NextResponse.json({ error: "Lettre d'offre introuvable." }, { status: 404 });
    if (letter.status === "expired" || (letter.expiresAt && letter.expiresAt < new Date())) {
      return NextResponse.json({ error: "expired", message: "Cette offre a expiré." }, { status: 410 });
    }

    return NextResponse.json({
      bodyHtml: letter.bodyHtml,
      jobTitle: letter.application.jobOffer.title,
      companyName: letter.application.jobOffer.company?.companyName ?? null,
      candidateName: `${letter.application.candidate.firstName} ${letter.application.candidate.lastName}`.trim(),
      expiresAt: letter.expiresAt,
      status: letter.status,
      signedAt: letter.signedAt?.toISOString() ?? null,
    });
  } catch (e) {
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/public/offer-letter/[token]
 * Candidate accepts the offer (simple e-sign flow); sets status to signed and signedAt.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: "Lien introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { viewToken: token },
    });

    if (!letter) return NextResponse.json({ error: "Lettre d'offre introuvable." }, { status: 404 });
    if (letter.status === "withdrawn") return NextResponse.json({ error: "Lettre d'offre introuvable." }, { status: 404 });
    if (letter.status === "expired" || (letter.expiresAt && letter.expiresAt < new Date())) {
      return NextResponse.json({ error: "expired", message: "Cette offre a expiré." }, { status: 410 });
    }
    if (letter.status !== "sent") {
      return NextResponse.json(
        { error: "invalid_state", message: "Cette offre n'est plus en attente d'acceptation." },
        { status: 400 }
      );
    }

    const now = new Date();
    await prisma.offerLetter.update({
      where: { id: letter.id },
      data: { status: "signed", signedAt: now },
    });

    // Notify the job offer owner (recruiter) that the candidate accepted the offer
    const app = await prisma.jobApplication.findUnique({
      where: { id: letter.applicationId },
      include: {
        candidate: { select: { firstName: true, lastName: true } },
        jobOffer: { select: { id: true, recruiterId: true, title: true } },
      },
    });
    if (app?.jobOffer) {
      const recruiter = await prisma.recruiterProfile.findUnique({
        where: { id: app.jobOffer.recruiterId },
        select: { userId: true },
      });
      const candidateName = `${app.candidate.firstName} ${app.candidate.lastName}`.trim() || "Le candidat";
      if (recruiter?.userId) {
        await prisma.notification.create({
          data: {
            userId: recruiter.userId,
            type: "offer_signed",
            title: "Offre acceptée",
            body: `${candidateName} a accepté l'offre pour le poste « ${app.jobOffer.title} ».`,
            link: `/dashboard/offers/${app.jobOffer.id}`,
            relatedId: letter.applicationId,
          },
        });
      }
    }

    return NextResponse.json({ ok: true, signedAt: now.toISOString() });
  } catch (e) {
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
