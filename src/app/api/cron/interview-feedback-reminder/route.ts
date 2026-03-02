import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * GET /api/cron/interview-feedback-reminder
 * Sends a reminder email to interviewers who have not submitted feedback 48h after the interview.
 * Only for tokens with invitedEmail; each token is reminded at most once (feedbackReminderSentAt).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const cutoff48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const tokens = await prisma.interviewFeedbackToken.findMany({
    where: {
      submittedAt: null,
      feedbackReminderSentAt: null,
      invitedEmail: { not: null },
      expiresAt: { gt: now },
      interview: {
        scheduledAt: { lt: cutoff48h },
        status: "scheduled",
      },
    },
    include: {
      interview: {
        include: {
          application: {
            include: {
              candidate: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
              jobOffer: { select: { title: true } },
            },
          },
        },
      },
    },
  });

  let sent = 0;
  for (const t of tokens) {
    const email = t.invitedEmail!.trim();
    if (!email) continue;

    const app = t.interview.application;
    const candidateName =
      app?.candidate?.firstName || app?.candidate?.lastName
        ? [app.candidate.firstName, app.candidate.lastName].filter(Boolean).join(" ").trim()
        : "le candidat";
    const jobTitle = app?.jobOffer?.title ?? "le poste";
    const feedbackUrl = `${BASE_URL}/interview-feedback/${t.token}`;

    const subject = `Rappel : merci de déposer votre feedback d'entretien — ${jobTitle}`;
    const body = `Bonjour,

Il y a plus de 48 heures, vous avez participé à un entretien avec ${candidateName} pour le poste « ${jobTitle} ». Nous n'avons pas encore reçu votre feedback.

Merci de prendre quelques minutes pour remplir le formulaire de feedback (sans compte requis) :

${feedbackUrl}

Ce lien reste valide jusqu'au ${t.expiresAt.toLocaleDateString("fr-FR")}.

Merci,
L'équipe recrutement`;

    const result = await sendEmail({
      to: email,
      subject,
      html: body.replace(/\n/g, "<br>\n"),
      text: body,
    });

    if (result.ok) {
      await prisma.interviewFeedbackToken.update({
        where: { id: t.id },
        data: { feedbackReminderSentAt: now },
      });
      sent++;
    }
  }

  return NextResponse.json({ ok: true, reminderSent: sent });
}
