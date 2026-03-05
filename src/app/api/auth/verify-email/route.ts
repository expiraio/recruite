import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";

/**
 * GET /api/auth/verify-email?token=...
 * POST /api/auth/verify-email { "token": "..." }
 * Validates the token, sets user.emailVerified = true, deletes the token.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token?.trim()) {
    return NextResponse.json({ error: "Token required" }, { status: 400 });
  }
  return verifyToken(token, request);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token.trim() : null;
    if (!token) {
      return NextResponse.json({ error: "Token required" }, { status: 400 });
    }
    return verifyToken(token, request);
  } catch (e) {
    console.error("Verify email error:", e);
    return NextResponse.json({ error: "Erreur lors de la demande. Réessayez." }, { status: 500 });
  }
}

async function verifyToken(token: string, request: NextRequest) {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { token },
    include: {
      user: {
        include: {
          candidateProfile: { select: { firstName: true } },
          recruiterProfile: { select: { firstName: true } },
        },
      },
    },
  });
  if (!record || record.expiresAt < new Date()) {
    return NextResponse.json(
      { error: "Invalid or expired verification link" },
      { status: 400 }
    );
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true },
    }),
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
  ]);
  const { ip, userAgent } = getClientInfo(request);
  await logSecurityEvent({
    userId: record.userId,
    action: "email_verified",
    ip,
    userAgent,
  }).catch(() => {});

  // Send welcome/promo email (non-blocking)
  const role = record.user.role;
  const firstName =
    role === "candidate"
      ? record.user.candidateProfile?.firstName
      : role === "recruiter"
        ? record.user.recruiterProfile?.firstName
        : undefined;
  const { getPromoTemplate } = await import("@/lib/promo-email-templates");
  const templateId = role === "recruiter" ? "welcome_recruiter" : "welcome_candidate";
  const { subject, html } = getPromoTemplate(templateId, { firstName: firstName ?? undefined });
  const { sendEmail } = await import("@/lib/email");
  sendEmail({ to: record.user.email, subject, html }).catch((err) =>
    console.error("[Verify email] Welcome email failed:", err)
  );

  return NextResponse.json({
    message: "Email verified. You can sign in.",
    email: record.user.email,
  });
}
