import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CRON_SECRET = process.env.CRON_SECRET;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/** Return date at midnight UTC for startDate comparison. */
function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setUTCHours(0, 0, 0, 0);
  out.setUTCDate(out.getUTCDate() + days);
  return out;
}

/**
 * Cron: Send start-date reminders to recruiters when OfferLetter.startDate is in 7, 3, or 1 day.
 * Creates in-app notification for the job offer owner. One reminder per letter per threshold (J-7, J-3, J-1).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const targetJ7 = addDays(today, 7);
  const targetJ3 = addDays(today, 3);
  const targetJ1 = addDays(today, 1);

  let remindersSent = 0;

  const runReminder = async (
    targetDate: Date,
    days: number,
    sentField: "startDateReminderJ7SentAt" | "startDateReminderJ3SentAt" | "startDateReminderJ1SentAt"
  ) => {
    const letters = await prisma.offerLetter.findMany({
      where: {
        startDate: targetDate,
        status: { in: ["sent", "signed"] },
        [sentField]: null,
      },
      include: {
        application: {
          include: {
            candidate: { select: { firstName: true, lastName: true } },
            jobOffer: { select: { title: true, recruiterId: true } },
          },
        },
      },
    });

    for (const letter of letters) {
      const recruiterId = letter.application?.jobOffer?.recruiterId;
      if (!recruiterId) continue;

      const recruiter = await prisma.recruiterProfile.findUnique({
        where: { id: recruiterId },
        select: { userId: true },
      });
      if (!recruiter?.userId) continue;

      const candidateName = [
        letter.application.candidate?.firstName,
        letter.application.candidate?.lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .trim() || "Le candidat";
      const jobTitle = letter.application.jobOffer?.title ?? "le poste";
      const startDateStr = letter.startDate
        ? new Date(letter.startDate).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "";

      await prisma.notification.create({
        data: {
          userId: recruiter.userId,
          type: "start_date_reminder",
          title: "Date de démarrage approchante",
          body: `Le démarrage de ${candidateName} pour « ${jobTitle} » est dans ${days} jour(s) (${startDateStr}).`,
          link: "/dashboard/applications",
          relatedId: letter.applicationId,
        },
      });

      await prisma.offerLetter.update({
        where: { id: letter.id },
        data: { [sentField]: new Date() },
      });
      remindersSent++;
    }
  };

  await runReminder(targetJ7, 7, "startDateReminderJ7SentAt");
  await runReminder(targetJ3, 3, "startDateReminderJ3SentAt");
  await runReminder(targetJ1, 1, "startDateReminderJ1SentAt");

  return NextResponse.json({ ok: true, remindersSent });
}
