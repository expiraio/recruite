import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail } from "@/lib/email-templates";

const CRON_SECRET = process.env.CRON_SECRET;
const NPS_REMINDER_DAYS_MIN = 28;
const NPS_REMINDER_DAYS_MAX = 31;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * Cron: send NPS reminder email to candidates who were hired ~30 days ago
 * and haven't submitted NPS yet. Sets npsReminderSentAt so we don't send twice.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const minDate = new Date(now);
  minDate.setDate(minDate.getDate() - NPS_REMINDER_DAYS_MAX);
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() - NPS_REMINDER_DAYS_MIN);

  const applications = await prisma.jobApplication.findMany({
    where: {
      pipelineStage: "hired",
      hiredAt: { not: null, gte: minDate, lte: maxDate },
      npsReminderSentAt: null,
      npsResponses: { none: {} },
    },
    select: {
      id: true,
      candidateId: true,
      jobOfferId: true,
      candidate: {
        select: {
          firstName: true,
          lastName: true,
          user: { select: { email: true } },
        },
      },
      jobOffer: {
        select: {
          title: true,
          company: { select: { companyName: true } },
        },
      },
    },
  });

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  const applicationsUrl = baseUrl ? `${baseUrl}/dashboard/applications` : "/dashboard/applications";

  let sent = 0;
  for (const app of applications) {
    const email = app.candidate?.user?.email;
    if (!email) continue;

    const firstName = [app.candidate.firstName, app.candidate.lastName].filter(Boolean).join(" ").trim() || "Candidat";
    const companyName = app.jobOffer.company?.companyName;
    const companyPhrase = companyName?.trim() ? ` chez ${companyName.trim()}` : "";

    const { subject, html, text } = renderCandidateEmail("nps_after_hire_reminder", {
      firstName,
      jobTitle: app.jobOffer.title,
      companyName: companyPhrase,
      applicationsUrl,
    });

    const result = await sendEmail({ to: email, subject, html, text });
    if (result.ok) {
      await prisma.jobApplication.update({
        where: { id: app.id },
        data: { npsReminderSentAt: new Date() },
      });
      sent++;
    }
  }

  return NextResponse.json({ ok: true, remindersSent: sent });
}
