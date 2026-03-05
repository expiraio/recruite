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
 * GET /api/cron/candidate-feedback-reminder
 * Sends a reminder to recruiters who have not sent feedback to the candidate 48h after the interview.
 * Only once per interview (candidateFeedbackReminderSentAt).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const cutoff48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const interviews = await prisma.interview.findMany({
    where: {
      scheduledAt: { lt: cutoff48h },
      candidateFeedbackSentAt: null,
      candidateFeedbackReminderSentAt: null,
      applicationId: { not: null },
    },
    include: {
      candidate: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
      recruiter: {
        include: {
          user: { select: { email: true } },
        },
      },
      application: {
        select: {
          jobOffer: { select: { id: true, title: true } },
        },
      },
    },
  });

  let sent = 0;
  for (const i of interviews) {
    const recruiterEmail = i.recruiter?.user?.email;
    if (!recruiterEmail?.trim()) continue;

    const candidateName =
      i.candidate?.firstName || i.candidate?.lastName
        ? [i.candidate.firstName, i.candidate.lastName].filter(Boolean).join(" ").trim()
        : "le candidat";
    const jobTitle = i.application?.jobOffer?.title ?? "le poste";
    const applicationsUrl = `${BASE_URL}/dashboard/applications`;

    const subject = `Rappel : envoyer le feedback au candidat — ${jobTitle}`;
    const body = `Bonjour,

Il y a plus de 48 heures, un entretien a eu lieu avec ${candidateName} pour le poste « ${jobTitle} ». Le candidat n’a pas encore reçu de feedback de votre part.

Merci de prendre quelques minutes pour rédiger et envoyer le feedback au candidat depuis la fiche candidat (section « Feedback au candidat ») :

${applicationsUrl}

Merci,
L'équipe recrutement`;

    const result = await sendEmail({
      to: recruiterEmail,
      subject,
      html: body.replace(/\n/g, "<br>\n"),
      text: body,
    });

    if (result.ok) {
      await prisma.interview.update({
        where: { id: i.id },
        data: { candidateFeedbackReminderSentAt: now },
      });
      sent++;
    }
  }

  return NextResponse.json({ ok: true, reminderSent: sent });
}
