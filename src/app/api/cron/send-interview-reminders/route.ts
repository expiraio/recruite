import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail } from "@/lib/email-templates";
import { sendSms } from "@/lib/sms";
import { pushToUser } from "@/lib/notification-bus";

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/** Window: 24h reminder if scheduledAt in [now+23h30, now+24h30]; 1h reminder if in [now+50min, now+70min]. */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const in24hStart = new Date(now.getTime() + (23.5 * 60 * 60 * 1000));
  const in24hEnd = new Date(now.getTime() + (24.5 * 60 * 60 * 1000));
  const in1hStart = new Date(now.getTime() + (50 * 60 * 1000));
  const in1hEnd = new Date(now.getTime() + (70 * 60 * 1000));

  let sent24 = 0;
  let sent1h = 0;

  for (const kind of ["24h", "1h"] as const) {
    const [windowStart, windowEnd] = kind === "24h" ? [in24hStart, in24hEnd] : [in1hStart, in1hEnd];
    const sentField = kind === "24h" ? "reminder24hSentAt" : "reminder1hSentAt";
    const templateType = kind === "24h" ? "interview_reminder_24h" : "interview_reminder_1h";

    const interviews = await prisma.interview.findMany({
      where: {
        status: "scheduled",
        scheduledAt: { gte: windowStart, lte: windowEnd },
        [sentField]: null,
      },
      include: {
        candidate: {
          include: {
            user: { select: { id: true, email: true } },
            firstName: true,
            phone: true,
          },
        },
        recruiter: {
          include: { user: { select: { id: true, email: true } } },
        },
      },
    });

    for (const i of interviews) {
      const candidateUserId = i.candidate.user.id;
      const recruiterUserId = i.recruiter.user.id;
      const candidateEmail = i.candidate.user.email;
      const recruiterEmail = i.recruiter.user.email;
      const scheduledAtStr = i.scheduledAt.toLocaleString("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      const firstName = [i.candidate.firstName].filter(Boolean).join(" ").trim() || "Candidat";
      const meetingUrlPhrase = i.meetingUrl
        ? `\n\nLien de réunion : ${i.meetingUrl}`
        : "";
      const dashboardUrl = `Voir le tableau de bord : ${BASE_URL}/dashboard`;

      if (candidateEmail) {
        const { subject, html, text } = renderCandidateEmail(templateType, {
          firstName,
          interviewTitle: i.title,
          scheduledAt: scheduledAtStr,
          meetingUrlPhrase,
          dashboardUrl,
        });
        await sendEmail({ to: candidateEmail, subject, html, text });
      }
      if (i.candidate.phone?.trim()) {
        const smsBody =
          kind === "24h"
            ? `Rappel CVthèque : entretien « ${i.title} » demain à ${scheduledAtStr}. ${i.meetingUrl ? i.meetingUrl : ""}`
            : `Rappel CVthèque : entretien « ${i.title} » dans 1h (${scheduledAtStr}). ${i.meetingUrl ? i.meetingUrl : ""}`;
        await sendSms(i.candidate.phone.trim(), smsBody.slice(0, 160));
      }
      if (recruiterEmail) {
        const title = kind === "24h" ? "Rappel J-1" : "Rappel 1h";
        const body = `Entretien « ${i.title} » prévu le ${scheduledAtStr}.`;
        await sendEmail({
          to: recruiterEmail,
          subject: `${title} : ${i.title}`,
          html: `<p>${body}</p><p><a href="${BASE_URL}/dashboard">Voir le tableau de bord</a></p>`,
          text: `${body} Voir : ${BASE_URL}/dashboard`,
        });
      }

      pushToUser(candidateUserId, "interview_reminder", {
        interviewId: i.id,
        kind,
        title: i.title,
        scheduledAt: i.scheduledAt.toISOString(),
      });
      pushToUser(recruiterUserId, "interview_reminder", {
        interviewId: i.id,
        kind,
        title: i.title,
        scheduledAt: i.scheduledAt.toISOString(),
      });

      await prisma.interview.update({
        where: { id: i.id },
        data: { [sentField]: now },
      });

      if (kind === "24h") sent24++;
      else sent1h++;
    }
  }

  return NextResponse.json({
    ok: true,
    reminder24hSent: sent24,
    reminder1hSent: sent1h,
  });
}
