import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { sendEmail } from "@/lib/email";

const DEFAULT_EXPIRY_DAYS = 5;

/**
 * Mark offer letter as sent, set view token and expiry, and send email to candidate.
 * Letter must be in draft or pending_approval. Used by POST offer-letter (send) and approval respond.
 */
export async function sendOfferLetterToCandidate(
  letterId: string,
  baseUrl: string,
  options?: { bodyHtml?: string }
): Promise<{ viewToken: string }> {
  const letter = await prisma.offerLetter.findUnique({
    where: { id: letterId },
    include: {
      application: {
        include: {
          candidate: { include: { user: { select: { email: true } } } },
          jobOffer: {
            select: { title: true },
            include: { company: { select: { companyName: true } } },
          },
        },
      },
    },
  });
  if (!letter || (letter.status !== "draft" && letter.status !== "pending_approval")) {
    throw new Error("Letter not found or not in a sendable state");
  }

  const viewToken = randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  await prisma.offerLetter.update({
    where: { id: letterId },
    data: {
      status: "sent",
      viewToken,
      sentAt: now,
      expiresAt,
      ...(options?.bodyHtml != null && { bodyHtml: options.bodyHtml }),
    },
  });

  const app = letter.application;
  const companyName = app.jobOffer.company?.companyName ?? "L'entreprise";
  const viewUrl = `${baseUrl}/offer/${viewToken}`;
  const candidateEmail = app.candidate.user?.email;
  if (candidateEmail) {
    await sendEmail({
      to: candidateEmail,
      subject: `Votre offre — ${app.jobOffer.title}`,
      html: `
        <p>Bonjour ${app.candidate.firstName} ${app.candidate.lastName},</p>
        <p>${companyName} vous envoie une lettre d'offre pour le poste « ${app.jobOffer.title} ».</p>
        <p><a href="${viewUrl}">Voir la lettre d'offre</a></p>
        <p>Ce lien est personnel et expire dans ${DEFAULT_EXPIRY_DAYS} jours.</p>
      `,
    });
  }

  return { viewToken };
}
