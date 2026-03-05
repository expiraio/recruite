import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { replaceOutreachPlaceholders } from "@/lib/outreach-placeholders";
import { createUnsubscribeToken } from "@/lib/outreach-unsubscribe";

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "http://localhost:3000";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * Cron: send due outreach sequence steps.
 * Finds recipients with status=active, nextStepAt <= now, sends the current step email,
 * records event, advances to next step or marks completed.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const recipients = await prisma.outreachRecipient.findMany({
    where: {
      status: "active",
      nextStepAt: { not: null, lte: now },
    },
    include: {
      sequence: {
        include: {
          steps: { orderBy: { stepOrder: "asc" } },
          jobOffer: { select: { title: true, company: { select: { companyName: true } } } },
        },
      },
      candidate: {
        select: {
          firstName: true,
          lastName: true,
          user: { select: { email: true } },
        },
      },
    },
  });

  let sent = 0;
  for (const rec of recipients) {
    const step = rec.sequence.steps[rec.currentStepIndex];
    if (!step) {
      await prisma.outreachRecipient.update({
        where: { id: rec.id },
        data: { status: "completed", nextStepAt: null },
      });
      continue;
    }
    const email = rec.candidate?.user?.email;
    if (!email) continue;

    const firstName = rec.candidate.firstName ?? "";
    const lastName = rec.candidate.lastName ?? "";
    const jobTitle = rec.sequence.jobOffer?.title ?? "";
    const companyName = rec.sequence.jobOffer?.company?.companyName ?? "";

    const subject = replaceOutreachPlaceholders(step.subject, {
      firstName,
      lastName,
      jobTitle,
      companyName,
    });
    const body = replaceOutreachPlaceholders(step.body, {
      firstName,
      lastName,
      jobTitle,
      companyName,
    });
    const html = body.replace(/\n/g, "<br>\n");

    const result = await sendEmail({ to: email, subject, html, text: body });
    if (!result.ok) continue;

    const nextStep = rec.sequence.steps[rec.currentStepIndex + 1];
    let nextStepAt: Date | null = null;
    let newStatus = rec.status;
    if (nextStep) {
      nextStepAt = new Date(now);
      nextStepAt.setDate(nextStepAt.getDate() + nextStep.delayDays);
    } else {
      newStatus = "completed";
    }

    await prisma.$transaction([
      prisma.outreachEvent.create({
        data: {
          recipientId: rec.id,
          stepIndex: rec.currentStepIndex,
          type: "sent",
        },
      }),
      prisma.outreachRecipient.update({
        where: { id: rec.id },
        data: {
          lastSentAt: now,
          currentStepIndex: rec.currentStepIndex + 1,
          nextStepAt,
          status: newStatus,
        },
      }),
    ]);
    sent++;
  }

  return NextResponse.json({ ok: true, stepsSent: sent });
}
