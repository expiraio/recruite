import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendSlackNotification } from "@/lib/pipeline-automations";

const CRON_SECRET = process.env.CRON_SECRET;
const DEFAULT_STALE_DAYS = 5;
const NOTIFICATION_TYPE = "stale_applications";
const STALE_STALE_TYPE = "stage_stale_alert";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

type StaleAutomationConfig = { daysThreshold?: number; webhookUrl?: string };

/**
 * Cron: (1) Run stage_stale automations (configurable days per stage per offer);
 *       in-app notification or Slack (action notify_slack + config.webhookUrl);
 *       (2) Global fallback: alert recruiters with applications in non-terminal stage
 *       for more than DEFAULT_STALE_DAYS days (only for offers that have no stage_stale automation).
 * At most one notification per recruiter per day per type (in-app); Slack is sent each run when stale.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let sent = 0;

  // 1) Stage-stale automations: triggerType = stage_stale, config.daysThreshold (default 5)
  const stageStaleAutomations = await prisma.pipelineAutomation.findMany({
    where: { triggerType: "stage_stale" },
    include: { jobOffer: { select: { recruiterId: true, title: true } } },
  });

  const offerIdsWithStageStale = new Set(stageStaleAutomations.map((a) => a.jobOfferId));

  for (const auto of stageStaleAutomations) {
    const config = (auto.config as StaleAutomationConfig) || {};
    const days = Math.max(1, Number(config.daysThreshold) || DEFAULT_STALE_DAYS);
    const threshold = new Date(now);
    threshold.setDate(threshold.getDate() - days);

    const staleApps = await prisma.jobApplication.findMany({
      where: {
        jobOfferId: auto.jobOfferId,
        pipelineStage: auto.sourceStage,
        OR: [
          { pipelineStageEnteredAt: { lte: threshold } },
          { pipelineStageEnteredAt: null, createdAt: { lte: threshold } },
        ],
      },
      select: { id: true },
    });

    if (staleApps.length === 0) continue;

    const stageLabel =
      auto.sourceStage === "viewed"
        ? "Vue"
        : auto.sourceStage === "shortlisted"
          ? "Présélection"
          : auto.sourceStage === "interview"
            ? "Entretien"
            : auto.sourceStage === "offer"
              ? "Offre"
              : auto.sourceStage;
    const message = `${staleApps.length} candidature(s) en étape « ${stageLabel} » depuis ${days} jour(s) ou plus pour l'offre « ${auto.jobOffer?.title ?? "Poste"} ». Pensez à les relancer ou clôturer.`;

    if (auto.action === "notify_slack" && config.webhookUrl?.trim()) {
      await sendSlackNotification(config.webhookUrl.trim(), message).catch(() => {});
      sent++;
    } else {
      if (!auto.jobOffer?.recruiterId) continue;
      const recruiter = await prisma.recruiterProfile.findUnique({
        where: { id: auto.jobOffer.recruiterId },
        select: { userId: true },
      });
      if (!recruiter?.userId) continue;

      const alreadySent = await prisma.notification.findFirst({
        where: {
          userId: recruiter.userId,
          type: STALE_STALE_TYPE,
          relatedId: auto.jobOfferId,
          createdAt: { gte: todayStart },
        },
      });
      if (alreadySent) continue;

      await prisma.notification.create({
        data: {
          userId: recruiter.userId,
          type: STALE_STALE_TYPE,
          title: "Candidatures en attente",
          body: message,
          link: `/dashboard/offers/${auto.jobOfferId}`,
          relatedId: auto.jobOfferId,
        },
      });
      sent++;
    }
  }

  // 2) Global fallback: applications in non-terminal stage for DEFAULT_STALE_DAYS+ days (offers without stage_stale only)
  const globalThreshold = new Date(now);
  globalThreshold.setDate(globalThreshold.getDate() - DEFAULT_STALE_DAYS);

  const staleApplications = await prisma.jobApplication.findMany({
    where: {
      pipelineStage: { notIn: ["hired", "rejected"] },
      jobOfferId: { notIn: [...offerIdsWithStageStale] },
      jobOffer: { recruiterId: { not: null } },
      OR: [
        { pipelineStageEnteredAt: { lte: globalThreshold } },
        { pipelineStageEnteredAt: null, createdAt: { lte: globalThreshold } },
      ],
    },
    select: { jobOfferId: true, jobOffer: { select: { recruiterId: true } } },
  });

  const recruiterCounts = new Map<string, number>();
  for (const app of staleApplications) {
    const rid = app.jobOffer?.recruiterId;
    if (rid) recruiterCounts.set(rid, (recruiterCounts.get(rid) ?? 0) + 1);
  }

  for (const [recruiterId, count] of recruiterCounts) {
    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { id: recruiterId },
      select: { userId: true },
    });
    if (!recruiter?.userId) continue;

    const alreadySent = await prisma.notification.findFirst({
      where: {
        userId: recruiter.userId,
        type: NOTIFICATION_TYPE,
        createdAt: { gte: todayStart },
      },
    });
    if (alreadySent) continue;

    await prisma.notification.create({
      data: {
        userId: recruiter.userId,
        type: NOTIFICATION_TYPE,
        title: "Candidatures en attente",
        body: `Vous avez ${count} candidature(s) sans mise à jour depuis ${DEFAULT_STALE_DAYS} jours. Pensez à les relancer ou clôturer.`,
        link: "/dashboard/applications",
      },
    });
    sent++;
  }

  return NextResponse.json({ ok: true, recruitersNotified: sent });
}
