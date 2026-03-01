import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/notes
 * List notes for this application.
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
    if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const notes = await prisma.applicationNote.findMany({
      where: { applicationId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ notes });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

const postSchema = z.object({
  content: z.string().min(1).max(5000),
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
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid content" }, { status: 400 });

    const note = await prisma.applicationNote.create({
      data: {
        applicationId,
        authorUserId: profile.userId,
        content: parsed.data.content.trim(),
      },
    });
    return NextResponse.json(note);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
