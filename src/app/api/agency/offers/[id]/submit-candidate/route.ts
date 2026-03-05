import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAgency } from "@/lib/auth-utils";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail } from "@/lib/email-templates";

const bodySchema = z.object({
  firstName: z.string().min(1).max(120),
  lastName: z.string().min(1).max(120),
  email: z.string().email().max(255),
  phone: z.string().max(64).optional(),
  message: z.string().max(2000).optional(),
  screeningAnswers: z.record(z.string(), z.string()).optional(),
});

/**
 * POST /api/agency/offers/[id]/submit-candidate
 * Agency submits a candidate for this offer. Creates or links candidate profile and creates JobApplication with agencyId.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { agency } = await requireAgency();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: {
        id: jobOfferId,
        companyId: agency.companyId,
        status: "published",
        openToAgencies: true,
      },
      include: {
        recruiter: { select: { userId: true } },
        company: { select: { companyName: true } },
      },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable ou plus ouverte aux agences." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Vérifiez les champs : prénom, nom et email sont obligatoires.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { firstName, lastName, email, phone, message, screeningAnswers: screeningAnswersRaw } = parsed.data;
    const emailLower = email.toLowerCase().trim();

    const screeningQuestions = Array.isArray((offer as { screeningQuestions?: unknown }).screeningQuestions)
      ? ((offer as unknown as { screeningQuestions: Array<{ id: string; text: string; type: string; options?: string[]; knockoutValues: string[] }> }).screeningQuestions)
      : null;

    let screeningKnockout = false;
    let screeningAnswers: Record<string, string> | null = null;
    if (screeningQuestions && screeningQuestions.length > 0) {
      screeningAnswers = screeningAnswersRaw && typeof screeningAnswersRaw === "object" ? screeningAnswersRaw : null;
      if (!screeningAnswers || Object.keys(screeningAnswers).length < screeningQuestions.length) {
        return NextResponse.json(
          {
            error: "Réponses aux questions de présélection requises",
            code: "SCREENING_REQUIRED",
            screeningQuestions: screeningQuestions.map((q) => ({ id: q.id, text: q.text, type: q.type, options: q.options })),
          },
          { status: 400 }
        );
      }
      for (const q of screeningQuestions) {
        const answer = screeningAnswers[q.id]?.trim();
        const knockout =
          Array.isArray(q.knockoutValues) &&
          answer != null &&
          q.knockoutValues.some((k) => String(k).trim().toLowerCase() === String(answer).trim().toLowerCase());
        if (knockout) {
          screeningKnockout = true;
          break;
        }
      }
    }

    let candidateProfile = await prisma.candidateProfile.findFirst({
      where: { user: { email: emailLower, role: "candidate" } },
      select: { id: true },
    });

    if (!candidateProfile) {
      const existingUser = await prisma.user.findFirst({
        where: { email: emailLower, deletedAt: null },
        select: { id: true, role: true },
      });
      if (existingUser) {
        if (existingUser.role !== "candidate") {
          return NextResponse.json(
            { error: "Un compte existe déjà avec cet email avec un autre type (recruteur ou admin). Utilisez un autre email." },
            { status: 400 }
          );
        }
        const existingProfile = await prisma.candidateProfile.findUnique({
          where: { userId: existingUser.id },
          select: { id: true },
        });
        if (existingProfile) candidateProfile = existingProfile;
      }

      if (!candidateProfile) {
        const newUser = await prisma.user.create({
          data: {
            email: emailLower,
            role: "candidate",
            emailVerified: false,
            passwordHash: await bcrypt.hash(Math.random().toString(36).slice(2) + Date.now(), 10),
          },
          select: { id: true },
        });
        const newProfile = await prisma.candidateProfile.create({
          data: {
            userId: newUser.id,
            firstName,
            lastName,
            phone: phone?.trim() || null,
          },
          select: { id: true },
        });
        candidateProfile = newProfile;
      }
    }

    const candidateId = candidateProfile.id;

    const existingApp = await prisma.jobApplication.findUnique({
      where: { candidateId_jobOfferId: { candidateId, jobOfferId } },
      select: { id: true },
    });
    if (existingApp) {
      return NextResponse.json(
        { error: "Une candidature existe déjà pour ce candidat et cette offre." },
        { status: 409 }
      );
    }

    const app = await prisma.jobApplication.create({
      data: {
        candidateId,
        jobOfferId,
        status: "applied",
        message: message?.trim() || null,
        applicationSource: "agency",
        agencyId: agency.id,
        screeningAnswers: screeningAnswers ?? undefined,
        screeningKnockout,
        pipelineStage: screeningKnockout ? "rejected" : "viewed",
        pipelineStageEnteredAt: new Date(),
      },
    });

    if (!screeningKnockout && offer.recruiter?.userId) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: candidateId },
        select: { firstName: true, lastName: true, currentTitle: true, user: { select: { email: true } } },
      });
      const name = [candidate?.firstName, candidate?.lastName].filter(Boolean).join(" ").trim() || "Un candidat";
      const sub = candidate?.currentTitle ? " — " + candidate.currentTitle : "";
      await prisma.notification.create({
        data: {
          userId: offer.recruiter.userId,
          type: "job_application",
          title: `Nouvelle candidature (agence) : ${offer.title} — ${name}${sub}`,
          body: message ?? undefined,
          link: `/dashboard/offers/${jobOfferId}`,
          relatedId: app.id,
        },
      });
      if (candidate?.user?.email) {
        const { subject, html, text } = renderCandidateEmail("application_received", {
          firstName: name,
          jobTitle: offer.title,
          companyName: offer.company?.companyName ?? undefined,
        });
        await sendEmail({ to: candidate.user.email, subject, html, text });
      }
    }

    return NextResponse.json({ applicationId: app.id, message: "Candidature enregistrée" });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'envoi de la candidature. Réessayez." }, { status: 500 });
  }
}
