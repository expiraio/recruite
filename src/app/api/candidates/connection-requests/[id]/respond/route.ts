import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

export const bodySchema = z.object({ action: z.enum(["accept", "decline"]) });

/**
 * POST /api/candidates/connection-requests/[id]/respond
 * Accept or decline a connection request.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    const conn = await prisma.recruiterConnection.findFirst({
      where: { id, candidateId: profile.id, status: "pending" },
      include: { recruiter: { select: { userId: true, firstName: true, lastName: true } } },
    });
    if (!conn) return NextResponse.json({ error: "Request not found or already responded" }, { status: 404 });

    await prisma.recruiterConnection.update({
      where: { id },
      data: {
        status: parsed.data.action === "accept" ? "accepted" : "declined",
        respondedAt: new Date(),
      },
    });

    if (parsed.data.action === "accept") {
      const candidateName = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Un candidat";
      await prisma.notification.create({
        data: {
          userId: conn.recruiter.userId,
          type: "connection_accepted",
          title: `${candidateName} a accepté votre demande de connexion`,
          link: `/dashboard/candidates/${profile.id}`,
          relatedId: profile.id,
        },
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      status: parsed.data.action === "accept" ? "accepted" : "declined",
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Respond to connection error:", e);
    return NextResponse.json({ error: "Erreur lors de la réponse. Réessayez." }, { status: 500 });
  }
}
