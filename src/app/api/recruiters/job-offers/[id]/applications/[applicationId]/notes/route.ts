import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/notes
 * List notes for this application. Filters by visibility: author sees all; team = all with access; manager = only offer owner.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const isOfferOwner = offer.recruiterId === profile.id;

    const allNotes = await prisma.applicationNote.findMany({
      where: { applicationId },
      orderBy: { createdAt: "desc" },
    });

    const notes = allNotes.filter((n) => {
      if (n.authorUserId === profile.userId) return true;
      if (n.visibility === "private") return false;
      if (n.visibility === "team") return true;
      if (n.visibility === "manager") return isOfferOwner;
      return true;
    });

    return NextResponse.json({ notes });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

const postSchema = z.object({
  content: z.string().min(1).max(5000),
  visibility: z.enum(["private", "team", "manager"]).optional().default("team"),
});

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/notes
 * Add a note to this application.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobOfferId },
      include: { jobOffer: { select: { recruiterId: true } } },
    });
    if (!app || app.jobOffer.recruiterId !== profile.id) {
      return NextResponse.json({ error: "Note introuvable." }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid content" }, { status: 400 });

    const note = await prisma.applicationNote.create({
      data: {
        applicationId,
        authorUserId: profile.userId,
        content: parsed.data.content.trim(),
        visibility: parsed.data.visibility,
      },
    });

    // @mention: notify colleagues (recruiters in same company) when content contains @userId
    const cuidRegex = /@(c[a-z0-9]{24})\b/gi;
    const matches = [...parsed.data.content.trim().matchAll(cuidRegex)].map((m) => m[1].toLowerCase());
    const uniqueIds = [...new Set(matches)];
    if (uniqueIds.length > 0) {
      const companyId = profile.companyId ?? undefined;
      const allowedRecruiters = companyId
        ? await prisma.recruiterProfile.findMany({
            where: { companyId },
            select: { userId: true, firstName: true, lastName: true },
          })
        : [profile];
      const allowedUserIds = new Set(allowedRecruiters.map((r) => r.userId));
      const authorName = [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() || "Un recruteur";
      for (const mentionedUserId of uniqueIds) {
        if (mentionedUserId === profile.userId) continue;
        if (!allowedUserIds.has(mentionedUserId)) continue;
        await prisma.notification.create({
          data: {
            userId: mentionedUserId,
            type: "application_note_mention",
            title: "Mention dans une note",
            body: `${authorName} vous a mentionné sur une candidature.`,
            link: `/dashboard/offers/${jobOfferId}`,
            relatedId: applicationId,
          },
        });
      }
    }

    return NextResponse.json(note);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
