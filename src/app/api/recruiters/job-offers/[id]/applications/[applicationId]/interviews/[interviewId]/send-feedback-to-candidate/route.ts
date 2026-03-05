import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";

/**
 * POST .../interviews/[interviewId]/send-feedback-to-candidate
 * Send the recruiter's feedback to the candidate by email and set candidateFeedbackSentAt.
 */
export async function POST(
  _request: Request,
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
        application: { jobOfferId },
      },
      include: {
        candidate: {
          include: {
            user: { select: { email: true } },
          },
        },
        application: {
          select: {
            jobOffer: { select: { title: true } },
          },
        },
      },
    });
    if (!interview) return NextResponse.json({ error: "Entretien introuvable." }, { status: 404 });
    if (interview.candidateFeedbackSentAt) {
      return NextResponse.json({ error: "Le feedback a déjà été envoyé au candidat." }, { status: 400 });
    }

    const feedbackText = interview.recruiterFeedbackToCandidate?.trim();
    if (!feedbackText) {
      return NextResponse.json({ error: "Please add feedback text before sending" }, { status: 400 });
    }

    const candidateEmail = interview.candidate?.user?.email;
    if (!candidateEmail) {
      return NextResponse.json({ error: "Email du candidat introuvable." }, { status: 400 });
    }

    const candidateName =
      interview.candidate?.firstName || interview.candidate?.lastName
        ? [interview.candidate.firstName, interview.candidate.lastName].filter(Boolean).join(" ").trim()
        : "Candidat";
    const jobTitle = interview.application?.jobOffer?.title ?? offer.title ?? "votre candidature";

    const subject = `Feedback après votre entretien — ${jobTitle}`;
    const textBody = `Bonjour ${candidateName},

Suite à votre entretien pour le poste « ${jobTitle} », voici le feedback de notre équipe :

---
${feedbackText}
---

Merci pour votre intérêt et à bientôt.

L'équipe recrutement`;
    const htmlBody = textBody.replace(/\n/g, "<br>\n").replace(/---<br>\n/g, "<hr>\n").replace(/<br>\n---/g, "</p><hr>");

    const result = await sendEmail({
      to: candidateEmail,
      subject,
      html: htmlBody,
      text: textBody,
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Erreur lors de l'envoi de l'email. Réessayez.", detail: result.error }, { status: 500 });
    }

    await prisma.interview.update({
      where: { id: interviewId },
      data: { candidateFeedbackSentAt: new Date() },
    });

    return NextResponse.json({ ok: true, sentAt: new Date().toISOString() });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'envoi du feedback au candidat. Réessayez." }, { status: 500 });
  }
}
