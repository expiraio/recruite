import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/feedback-links
 * List all interview feedback links for this application (grouped by interview).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const interviews = await prisma.interview.findMany({
      where: {
        applicationId,
        recruiterProfileId: profile.id,
      },
      orderBy: { scheduledAt: "desc" },
      select: {
        id: true,
        title: true,
        scheduledAt: true,
        feedbackTokens: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            token: true,
            expiresAt: true,
            invitedEmail: true,
            submittedAt: true,
            createdAt: true,
          },
        },
      },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    return NextResponse.json(
      interviews.map((i) => ({
        id: i.id,
        title: i.title,
        scheduledAt: i.scheduledAt.toISOString(),
        tokens: i.feedbackTokens.map((t) => ({
          id: t.id,
          url: `${baseUrl}/interview-feedback/${t.token}`,
          expiresAt: t.expiresAt.toISOString(),
          invitedEmail: t.invitedEmail,
          submittedAt: t.submittedAt?.toISOString() ?? null,
          createdAt: t.createdAt.toISOString(),
        })),
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
