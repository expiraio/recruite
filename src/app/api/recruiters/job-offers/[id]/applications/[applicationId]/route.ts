import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { getScoutLevelFromPlacements, computeCommissionFullCents, type ScoutLevel } from "@/lib/talent-broker";
import { getNextInvoiceNumber, createPlatformInvoice } from "@/lib/invoice-utils";

const PIPELINE_STAGES = ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
const patchSchema = z.object({
  pipelineStage: z.enum(PIPELINE_STAGES).nullable().optional(),
  revealIdentity: z.literal(true).optional(),
});

/** Micro-gains in cents (doc: 5€ submitted, 25€ interview, 75€ final). */
const MICRO_SUBMITTED_CENTS = 500;
const MICRO_INTERVIEW_CENTS = 2500;
const MICRO_FINAL_CENTS = 7500;

/** Map application pipeline stage to Talent Referral status (only for job-offer referrals). */
const PIPELINE_TO_REFERRAL_STATUS = {
  interview: "interviewed" as const,
  offer: "offered" as const,
  hired: "hired" as const,
} as const;

/**
 * PATCH /api/recruiters/job-offers/[id]/applications/[applicationId]
 * Update pipeline stage of an application (recruiter's offer only).
 * Also syncs Talent Referral status when pipeline moves to interview / offer / hired.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobOfferId },
    });
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

    const appWithMeta = app as typeof app & { interestExpressedAt?: Date | null; blindMode?: boolean; identityRevealedAt?: Date | null };
    const data: { pipelineStage?: string | null; identityRevealedAt?: Date; interestExpressedAt?: Date } = {};
    if (parsed.data.pipelineStage !== undefined) {
      data.pipelineStage = parsed.data.pipelineStage ?? null;
      if (parsed.data.pipelineStage && ["shortlisted", "interview"].includes(parsed.data.pipelineStage) && !appWithMeta.interestExpressedAt) {
        data.interestExpressedAt = new Date();
      }
    }
    if (parsed.data.revealIdentity === true && appWithMeta.blindMode && !appWithMeta.identityRevealedAt) {
      data.identityRevealedAt = new Date();
    }

    const updated = await prisma.jobApplication.update({
      where: { id: applicationId },
      data,
    });

    // Sync Talent Referral status when pipeline moves to interview / offer / hired
    const newStage = parsed.data.pipelineStage ?? null;
    if (newStage && newStage in PIPELINE_TO_REFERRAL_STATUS) {
      const referralStatus = PIPELINE_TO_REFERRAL_STATUS[newStage as keyof typeof PIPELINE_TO_REFERRAL_STATUS];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      const referral = await db.talentReferral.findFirst({
        where: {
          candidateId: app.candidateId,
          jobOfferId: app.jobOfferId,
          status: { in: ["consented", "submitted", "interviewed", "final_interview", "offered", "hired"] },
        },
        include: { scout: true },
      });
      if (referral) {
        const now = new Date();
        const scoutUserId = referral.scoutId;

        if (referralStatus === "hired") {
          const wasAlreadyHired = referral.status === "hired";
          const scoutProfile = await db.scoutProfile.findUnique({
            where: { userId: scoutUserId },
          });
          const newPlacements = scoutProfile ? scoutProfile.successfulPlacements + 1 : 1;
          const newLevel: ScoutLevel = getScoutLevelFromPlacements(newPlacements);

          const updateData: Record<string, unknown> = { status: "hired", hiredAt: referral.hiredAt ?? now };
          if (!wasAlreadyHired) {
            const salaryK = (offer.salaryMin != null && offer.salaryMax != null)
              ? (offer.salaryMin + offer.salaryMax) / 2
              : offer.salaryMin ?? offer.salaryMax ?? 35;
            const salaryEuros = salaryK * 1000;
            const commissionCents = referral.commissionFullCents === 0
              ? computeCommissionFullCents(salaryEuros, newLevel)
              : referral.commissionFullCents;
            if (referral.commissionFullCents === 0 && commissionCents > 0) {
              updateData.commissionFullCents = commissionCents;
            }
          }

          await db.talentReferral.update({
            where: { id: referral.id },
            data: updateData,
          });
          if (!wasAlreadyHired) {
            if (scoutProfile) {
              await db.scoutProfile.update({
                where: { id: scoutProfile.id },
                data: { successfulPlacements: newPlacements, level: newLevel },
              });
            } else {
              await db.scoutProfile.create({
                data: { userId: scoutUserId, successfulPlacements: 1, level: "debutant" },
              });
            }
            await prisma.notification.create({
              data: {
                userId: scoutUserId,
                type: "talent_referral_hired",
                title: "Candidat embauché",
                body: "Un candidat que vous avez recommandé a été embauché. Votre commission sera versée après la période d'essai (J+90).",
                link: "/dashboard/talent-broker",
              },
            });
          }
        } else {
          // interviewed or offered: set micro-gains and add to scout totalEarnedCents
          const updateData: Record<string, unknown> = { status: referralStatus };
          let addCents = 0;

          if (referralStatus === "interviewed") {
            if (referral.microSubmittedCents === 0) {
              updateData.microSubmittedCents = MICRO_SUBMITTED_CENTS;
              addCents += MICRO_SUBMITTED_CENTS;
            }
            if (referral.microInterviewCents === 0) {
              updateData.microInterviewCents = MICRO_INTERVIEW_CENTS;
              addCents += MICRO_INTERVIEW_CENTS;
            }
          } else if (referralStatus === "offered" && referral.microFinalCents === 0) {
            updateData.microFinalCents = MICRO_FINAL_CENTS;
            addCents += MICRO_FINAL_CENTS;
          }

          await db.talentReferral.update({
            where: { id: referral.id },
            data: updateData,
          });

          if (addCents > 0) {
            const scoutProfile = await db.scoutProfile.findUnique({
              where: { userId: scoutUserId },
            });
            if (scoutProfile) {
              await db.scoutProfile.update({
                where: { id: scoutProfile.id },
                data: { totalEarnedCents: scoutProfile.totalEarnedCents + addCents },
              });
            } else {
              await db.scoutProfile.create({
                data: { userId: scoutUserId, totalEarnedCents: addCents },
              });
            }
            try {
              const number = await getNextInvoiceNumber();
              await createPlatformInvoice({
                number,
                recipientUserId: scoutUserId,
                amountCents: addCents,
                type: "scout_payout",
                status: "paid",
                description: referralStatus === "interviewed"
                  ? "Micro-récompense Talent Broker (profil soumis + entretien)"
                  : "Micro-récompense Talent Broker (offre envoyée)",
                paidAt: now,
              });
            } catch (e) {
              console.error("Failed to create scout payout invoice:", e);
            }
          }

          const notifMessages: Record<string, { title: string; body: string }> = {
            interviewed: {
              title: "Entretien décroché",
              body: "Un candidat que vous avez recommandé a passé un entretien. Vous avez gagné des micro-récompenses.",
            },
            offered: {
              title: "Offre envoyée",
              body: "Un candidat que vous avez recommandé a reçu une offre. Vous avez gagné une micro-récompense.",
            },
          };
          const msg = notifMessages[referralStatus];
          if (msg) {
            await prisma.notification.create({
              data: {
                userId: scoutUserId,
                type: "talent_referral_progress",
                title: msg.title,
                body: msg.body,
                link: "/dashboard/talent-broker",
              },
            });
          }
        }
      }
    }

    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
