import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const bodySchema = z.object({
  action: z.enum(["save", "apply"]),
  message: z.string().max(2000).optional(),
  blindMode: z.boolean().optional(),
  applicationSource: z.string().max(100).optional(),
  utmSource: z.string().max(200).optional(),
  utmMedium: z.string().max(200).optional(),
  utmCampaign: z.string().max(200).optional(),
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
      include: { recruiter: { select: { userId: true } } },
    });
    if (!jobOffer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    const status = parsed.data.action === "apply" ? "applied" : "saved";
    const message = parsed.data.action === "apply" ? (parsed.data.message ?? null) : null;
    const blindMode = parsed.data.blindMode === true;
    const applicationSource = parsed.data.applicationSource ?? null;
    const utmSource = parsed.data.utmSource ?? null;
    const utmMedium = parsed.data.utmMedium ?? null;
    const utmCampaign = parsed.data.utmCampaign ?? null;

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
      },
      update: { status, message, blindMode },
    });

    if (status === "applied" && jobOffer.recruiter?.userId) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: profile.id },
        select: { firstName: true, lastName: true, currentTitle: true },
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
    }

    return NextResponse.json(app);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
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
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
