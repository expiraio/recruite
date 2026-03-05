import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({ message: z.string().max(500).optional() });

/**
 * POST /api/recruiters/candidates/[id]/connection-request
 * Send a connection request to the candidate.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: candidateId } = await params;

    const candidate = await prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
      select: { id: true, userId: true },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    const message = parsed.success ? parsed.data.message : undefined;

    const existing = await prisma.recruiterConnection.findUnique({
      where: {
        recruiterId_candidateId: { recruiterId: profile.id, candidateId },
      },
    });

    if (existing) {
      if (existing.status === "accepted")
        return NextResponse.json({ error: "Already connected", status: "accepted" }, { status: 400 });
      if (existing.status === "pending")
        return NextResponse.json({ error: "Request already pending", status: "pending" }, { status: 400 });
      // declined: allow re-request by updating to pending
      await prisma.recruiterConnection.update({
        where: { id: existing.id },
        data: { status: "pending", message: message ?? null, requestedAt: new Date(), respondedAt: null },
      });
    } else {
      await prisma.recruiterConnection.create({
        data: {
          recruiterId: profile.id,
          candidateId,
          status: "pending",
          message: message ?? null,
        },
      });
    }
    const recruiterName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Un recruteur";
    await prisma.notification.create({
      data: {
        userId: candidate.userId,
        type: "connection_request",
        title: `${recruiterName} vous a demandé de vous connecter`,
        body: message ?? undefined,
        link: "/dashboard/connection-requests",
        relatedId: profile.id,
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, status: "pending" });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Connection request error:", e);
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
