import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ lastLoginAt: null });

    const last = await prisma.securityAuditLog.findFirst({
      where: { userId, action: "login_success" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    return NextResponse.json({
      lastLoginAt: last?.createdAt?.toISOString() ?? null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour. Réessayez." }, { status: 500 });
  }
}
