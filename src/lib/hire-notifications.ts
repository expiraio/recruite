import { prisma } from "@/lib/prisma";

const NOTIFICATION_TYPE = "hire";

export type NotifyRecruitersOnHireParams = {
  jobOfferId: string;
  applicationId: string;
  companyId: string | null;
  offerOwnerRecruiterId: string;
  candidateName: string;
  jobTitle: string;
};

/**
 * Create in-app notifications for company recruiters who opted in to "notify on hire".
 * Skips the offer owner (they just performed the action).
 * Uses a single createMany when multiple recipients to reduce DB round-trips.
 */
export async function notifyRecruitersOnHire(params: NotifyRecruitersOnHireParams): Promise<void> {
  const { jobOfferId, applicationId, companyId, offerOwnerRecruiterId, candidateName, jobTitle } = params;
  if (!companyId) return;

  const recruiters = await prisma.recruiterProfile.findMany({
    where: {
      companyId,
      id: { not: offerOwnerRecruiterId },
    },
    select: { userId: true, notificationSettings: true },
  });

  const toNotify = recruiters.filter((r) => {
    const settings = r.notificationSettings as { notifyOnHire?: boolean } | null;
    return settings?.notifyOnHire === true;
  });
  if (toNotify.length === 0) return;

  const link = `/dashboard/offers/${jobOfferId}`;
  const body = `${candidateName} a été embauché(e) pour le poste « ${jobTitle} ».`;

  if (toNotify.length === 1) {
    await prisma.notification.create({
      data: {
        userId: toNotify[0].userId,
        type: NOTIFICATION_TYPE,
        title: "Nouvelle embauche",
        body,
        link,
        relatedId: applicationId,
      },
    });
    return;
  }

  await prisma.notification.createMany({
    data: toNotify.map((r) => ({
      userId: r.userId,
      type: NOTIFICATION_TYPE,
      title: "Nouvelle embauche",
      body,
      link,
      relatedId: applicationId,
    })),
  });
}
