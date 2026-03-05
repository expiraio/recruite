import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const bodySchema = z.object({
  expiresInDays: z.number().int().min(1).max(365).optional(),
  applicationId: z.string().cuid().optional(),
});

const DEFAULT_EXPIRY_DAYS = 14;

/**
 * POST /api/recruiters/candidates/[id]/share-link
 * Create a shareable link for this candidate (read-only view for external people).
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
    });
    if (!candidate) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    const expiresInDays = parsed.success && parsed.data.expiresInDays != null ? parsed.data.expiresInDays : DEFAULT_EXPIRY_DAYS;
    let applicationId: string | null = parsed.success ? (parsed.data.applicationId ?? null) : null;

    if (applicationId) {
      const app = await prisma.jobApplication.findFirst({
        where: { id: applicationId, candidateId },
        select: { id: true },
      });
      if (!app) applicationId = null;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);
    const token = randomBytes(32).toString("hex");

    await prisma.candidateShareLink.create({
      data: {
        candidateId,
        token,
        expiresAt,
        applicationId,
        createdByRecruiterId: profile.id,
      },
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
    const url = baseUrl ? `${baseUrl}/candidate-share/${token}` : `/candidate-share/${token}`;

    return NextResponse.json({ token, url, expiresAt });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du lien de partage. Réessayez." }, { status: 500 });
  }
}
