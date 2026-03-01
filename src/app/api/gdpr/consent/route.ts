import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";
import { CONSENT_VERSION } from "@/lib/gdpr-constants";

/**
 * GET - Returns current consent version and user's consent state (for modal display).
 * POST - Record consent (opt-in) for current version. Body: { accept: true }
 * PATCH - Withdraw consent (opt-out). Sets dataRetentionUntil and logs.
 */
export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId },
      select: {
        gdprConsent: true,
        gdprConsentDate: true,
        consentVersion: true,
        dataRetentionUntil: true,
      },
    });
    return NextResponse.json({
      version: CONSENT_VERSION,
      consented: profile?.gdprConsent ?? false,
      consentedAt: profile?.gdprConsentDate?.toISOString() ?? null,
      consentedVersion: profile?.consentVersion ?? null,
      retentionUntil: profile?.dataRetentionUntil?.toISOString() ?? null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    if (body.accept !== true) {
      return NextResponse.json({ error: "accept required" }, { status: 400 });
    }
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId },
    });
    if (!profile) return NextResponse.json({ error: "Candidate profile required" }, { status: 403 });
    const { ip, userAgent } = getClientInfo(request);
    await prisma.candidateProfile.update({
      where: { userId },
      data: {
        gdprConsent: true,
        gdprConsentDate: new Date(),
        consentVersion: CONSENT_VERSION,
        dataRetentionUntil: null,
      },
    });
    await logSecurityEvent({
      userId,
      action: "gdpr_consent",
      details: { version: CONSENT_VERSION },
      ip,
      userAgent,
    });
    return NextResponse.json({ ok: true, version: CONSENT_VERSION });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId },
    });
    if (!profile) return NextResponse.json({ error: "Candidate profile required" }, { status: 403 });
    const { ip, userAgent } = getClientInfo(request);
    const retentionUntil = new Date();
    retentionUntil.setFullYear(retentionUntil.getFullYear() + 2);
    await prisma.candidateProfile.update({
      where: { userId },
      data: {
        gdprConsent: false,
        gdprConsentDate: null,
        consentVersion: null,
        dataRetentionUntil: retentionUntil,
      },
    });
    await logSecurityEvent({
      userId,
      action: "gdpr_consent_withdraw",
      details: { dataRetentionUntil: retentionUntil.toISOString() },
      ip,
      userAgent,
    });
    return NextResponse.json({ ok: true, dataRetentionUntil: retentionUntil.toISOString() });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
