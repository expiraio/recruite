import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

/** GET - Consent history for current user (audit log entries gdpr_consent / gdpr_consent_withdraw). */
export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const logs = await prisma.securityAuditLog.findMany({
      where: {
        userId,
        action: { in: ["gdpr_consent", "gdpr_consent_withdraw"] },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({
      history: logs.map((l) => ({
        action: l.action,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
