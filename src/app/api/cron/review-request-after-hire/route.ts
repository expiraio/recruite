import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

const CRON_SECRET = process.env.CRON_SECRET;
const REVIEW_REQUEST_DAYS_MIN = 28;
const REVIEW_REQUEST_DAYS_MAX = 31;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * Cron: send "leave a review" (Glassdoor/employer review) email to candidates
 * hired ~30 days ago. Uses company glassdoorUrl when set. Sets reviewRequestSentAt.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const minDate = new Date(now);
  minDate.setDate(minDate.getDate() - REVIEW_REQUEST_DAYS_MAX);
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() - REVIEW_REQUEST_DAYS_MIN);

  const applications = await prisma.jobApplication.findMany({
    where: {
      pipelineStage: "hired",
      hiredAt: { not: null, gte: minDate, lte: maxDate },
      reviewRequestSentAt: null,
    },
    select: {
      id: true,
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
          companyId: true,
          company: { select: { companyName: true, glassdoorUrl: true } },
        },
      },
    },
  });

  let sent = 0;
  for (const app of applications) {
    const email = app.candidate?.user?.email;
    if (!email) continue;

    const firstName = [app.candidate.firstName, app.candidate.lastName].filter(Boolean).join(" ").trim() || "Candidat";
    const companyName = app.jobOffer.company?.companyName?.trim() ?? "";
    const reviewUrl = app.jobOffer.company?.glassdoorUrl?.trim() || null;
    const reviewUrlPhrase = reviewUrl
      ? `Vous pouvez partager votre expérience sur notre page avis : ${reviewUrl}`
      : "Vous pouvez partager votre expérience sur les plateformes d'avis (Glassdoor, Indeed, etc.).";

    const subject = `Partagez votre expérience — ${companyName || app.jobOffer.title}`;
    const body = `Bonjour ${firstName},

Vous avez rejoint ${companyName ? `l'équipe ${companyName}` : "notre équipe"} il y a environ un mois pour le poste « ${app.jobOffer.title} ». Votre avis compte : il aide les futurs candidats et nous permet d'améliorer notre expérience recrutement.

${reviewUrlPhrase}

Merci,
L'équipe recrutement`;

    const result = await sendEmail({
      to: email,
      subject,
      html: body.replace(/\n/g, "<br>\n"),
      text: body,
    });

    if (result.ok) {
      await prisma.jobApplication.update({
        where: { id: app.id },
        data: { reviewRequestSentAt: new Date() },
      });
      sent++;
    }
  }

  return NextResponse.json({ ok: true, reviewRequestsSent: sent });
}
