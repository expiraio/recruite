import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail } from "@/lib/email-templates";

const bodySchema = z.object({
  action: z.enum(["save", "apply"]),
  message: z.string().max(2000).optional(),
  blindMode: z.boolean().optional(),
  applicationSource: z.string().max(100).optional(),
  utmSource: z.string().max(200).optional(),
  utmMedium: z.string().max(200).optional(),
  utmCampaign: z.string().max(200).optional(),
  screeningAnswers: z.record(z.string(), z.string()).optional(), // questionId -> value
  diversityConsent: z.boolean().optional(),
  gender: z.enum(["male", "female", "non_binary", "prefer_not_to_say"]).optional(),
  referralCode: z.string().max(32).optional(),
});

/**
 * POST /api/candidates/job-offers/[id]/apply
 * Save or apply to a job offer.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    const jobOffer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, status: "published" },
      include: {
        recruiter: { select: { userId: true } },
        company: { select: { companyName: true } },
      },
    });
    if (!jobOffer) return NextResponse.json({ error: "Offre introuvable ou plus publiée." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Choisissez « Enregistrer » ou « Postuler ».", code: "VALIDATION_ERROR" }, { status: 400 });

    const status = parsed.data.action === "apply" ? "applied" : "saved";
    const message = parsed.data.action === "apply" ? (parsed.data.message ?? null) : null;
    const blindMode = parsed.data.blindMode === true;
    const applicationSource = parsed.data.applicationSource ?? null;
    const utmSource = parsed.data.utmSource ?? null;
    const utmMedium = parsed.data.utmMedium ?? null;
    const utmCampaign = parsed.data.utmCampaign ?? null;
    const screeningAnswersRaw = parsed.data.screeningAnswers ?? null;
    const referralCode = parsed.data.referralCode?.trim() || null;
    const diversityConsent = parsed.data.diversityConsent === true;
    const gender = parsed.data.gender ?? null;

    let referredByUserId: string | null = null;
    if (referralCode) {
      const referrer = await prisma.user.findFirst({
        where: { referralCode },
        select: { id: true },
      });
      if (referrer) referredByUserId = referrer.id;
    }

    const screeningQuestions = Array.isArray((jobOffer as { screeningQuestions?: unknown }).screeningQuestions)
      ? ((jobOffer as unknown as { screeningQuestions: Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> }).screeningQuestions)
      : null;

    let screeningKnockout = false;
    let screeningAnswers: Record<string, string> | null = null;
    if (status === "applied" && screeningQuestions && screeningQuestions.length > 0) {
      screeningAnswers = screeningAnswersRaw && typeof screeningAnswersRaw === "object" ? (screeningAnswersRaw as Record<string, string>) : null;
      if (!screeningAnswers || Object.keys(screeningAnswers).length < screeningQuestions.length) {
        return NextResponse.json(
          { error: "Veuillez répondre à toutes les questions de présélection pour pouvoir postuler.", code: "SCREENING_REQUIRED", screeningQuestions },
          { status: 400 }
        );
      }
      for (const q of screeningQuestions) {
        const answer = screeningAnswers[q.id]?.trim();
        const knockout = Array.isArray(q.knockoutValues) && answer != null && q.knockoutValues.some((k) => String(k).trim().toLowerCase() === String(answer).trim().toLowerCase());
        if (knockout) {
          screeningKnockout = true;
          break;
        }
      }
    }

    const existingApp = await prisma.jobApplication.findUnique({
      where: { candidateId_jobOfferId: { candidateId: profile.id, jobOfferId } },
      select: { id: true },
    });
    if (!existingApp) {
      const applicationsCount = await prisma.jobApplication.count({ where: { jobOfferId } });
      if (applicationsCount >= 500) {
        return NextResponse.json(
          { error: "Cette offre a atteint le nombre maximum de candidatures (500). Vous ne pouvez pas déposer de nouvelle candidature." },
          { status: 429 }
        );
      }
    }

    const app = await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: profile.id, jobOfferId },
      },
      create: {
        candidateId: profile.id,
        jobOfferId,
        status,
        message,
        blindMode,
        applicationSource,
        utmSource,
        utmMedium,
        utmCampaign,
        screeningAnswers: screeningAnswers ?? undefined,
        screeningKnockout,
        pipelineStage: screeningKnockout ? "rejected" : undefined,
        pipelineStageEnteredAt: screeningKnockout ? new Date() : undefined,
        diversityConsentAt: diversityConsent ? new Date() : undefined,
        gender: gender ?? undefined,
        referredByUserId: referredByUserId ?? undefined,
      } as Parameters<typeof prisma.jobApplication.upsert>[0]["create"],
      update: {
        status,
        message,
        blindMode,
        ...(diversityConsent && { diversityConsentAt: new Date(), gender: gender ?? undefined }),
        ...(referredByUserId && { referredByUserId }),
      },
    });

    if (screeningKnockout && jobOffer.recruiter?.userId) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: profile.id },
        select: { userId: true, firstName: true, lastName: true, user: { select: { email: true } } },
      });
      if (candidate?.userId) {
        await prisma.notification.create({
          data: {
            userId: candidate.userId,
            type: "application_rejected",
            title: "Candidature non retenue",
            body: `Votre candidature pour l'offre « ${jobOffer.title} » ne correspond pas aux critères de présélection. Nous vous remercions pour votre intérêt.`,
            link: `/dashboard/jobs`,
            relatedId: app.id,
          },
        });
        if (candidate.user?.email) {
          const { subject, html, text } = renderCandidateEmail("rejection", {
            firstName: [candidate.firstName, candidate.lastName].filter(Boolean).join(" ").trim() || "Candidat",
            jobTitle: jobOffer.title,
          });
          await sendEmail({ to: candidate.user.email, subject, html, text });
        }
      }
    }

    if (status === "applied" && !screeningKnockout && jobOffer.recruiter?.userId) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: profile.id },
        select: { firstName: true, lastName: true, currentTitle: true, user: { select: { email: true } } },
      });
      const name =
        [candidate?.firstName, candidate?.lastName].filter(Boolean).join(" ").trim() || "Un candidat";
      const sub = candidate?.currentTitle ? " — " + candidate.currentTitle : "";
      const title = "Nouvelle candidature : " + jobOffer.title + " — " + name + sub;
      await prisma.notification.create({
        data: {
          userId: jobOffer.recruiter.userId,
          type: "job_application",
          title,
          body: message ?? undefined,
          link: `/dashboard/offers/${jobOfferId}`,
          relatedId: app.id,
        },
      });
      if (candidate?.user?.email) {
        const companyName = jobOffer.company?.companyName;
        const { subject, html, text } = renderCandidateEmail("application_received", {
          firstName: [candidate.firstName, candidate.lastName].filter(Boolean).join(" ").trim() || "Candidat",
          jobTitle: jobOffer.title,
          companyName: companyName ?? undefined,
        });
        await sendEmail({ to: candidate.user.email, subject, html, text });
      }
    }

    return NextResponse.json(app);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du dépôt de candidature. Réessayez." }, { status: 500 });
  }
}

/**
 * DELETE /api/candidates/job-offers/[id]/apply
 * Unsave or withdraw: remove the application for this candidate and offer.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id: jobOfferId } = await params;

    await prisma.jobApplication.deleteMany({
      where: {
        candidateId: profile.id,
        jobOfferId,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'annulation de la candidature. Réessayez." }, { status: 500 });
  }
}
