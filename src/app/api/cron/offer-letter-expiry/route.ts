import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail } from "@/lib/email-templates";

const CRON_SECRET = process.env.CRON_SECRET;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * Cron: 1) Mark offer letters as expired when expiresAt has passed.
 *       2) Send J-1 reminder to candidates whose offer expires in the next 24h (once per letter).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // 1) Mark as expired
  const expired = await prisma.offerLetter.updateMany({
    where: {
      status: "sent",
      expiresAt: { lt: now },
    },
    data: { status: "expired" },
  });

  // 2) J-1 reminder: expires between now and now+24h, reminder not yet sent
  const lettersToRemind = await prisma.offerLetter.findMany({
    where: {
      status: "sent",
      viewToken: { not: null },
      expiresAt: { gte: now, lte: in24h },
      expiryReminderSentAt: null,
    },
    include: {
      application: {
        include: {
          candidate: {
            select: {
              firstName: true,
              lastName: true,
              user: { select: { email: true } },
            },
          },
          jobOffer: {
            select: { title: true, company: { select: { companyName: true } } },
          },
        },
      },
    },
  });

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  let remindersSent = 0;

  for (const letter of lettersToRemind) {
    if (!letter.viewToken) continue;
    const email = letter.application.candidate?.user?.email;
    if (!email) continue;

    const viewUrl = `${baseUrl}/offer/${letter.viewToken}`;
    const firstName = [letter.application.candidate.firstName, letter.application.candidate.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || "Candidat";
    const companyName = letter.application.jobOffer?.company?.companyName;
    const companyPhrase = companyName?.trim() ? ` chez ${companyName.trim()}` : "";

    const { subject, html, text } = renderCandidateEmail("offer_expiry_reminder", {
      firstName,
      jobTitle: letter.application.jobOffer.title,
      companyName: companyPhrase,
      offerLetterUrl: viewUrl,
    });

    const result = await sendEmail({ to: email, subject, html, text });
    if (result.ok) {
      await prisma.offerLetter.update({
        where: { id: letter.id },
        data: { expiryReminderSentAt: new Date() },
      });
      remindersSent++;
    }
  }

  return NextResponse.json({
    ok: true,
    markedExpired: expired.count,
    remindersSent,
  });
}
