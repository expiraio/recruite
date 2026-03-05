import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

/**
 * GET /api/notifications
 * List notifications for the current user (inbox).
 */
export async function GET(request: Request) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const url = request.url ? new URL(request.url) : null;
    const unreadOnly = url?.searchParams.get("unread") === "true";
    const limit = Math.min(50, parseInt(url?.searchParams.get("limit") ?? "30", 10) || 30);

    const where: { userId: string; readAt?: null } = { userId };
    if (unreadOnly) where.readAt = null;

    const list = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, readAt: null },
    });

    return NextResponse.json({ notifications: list, unreadCount });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des notifications. Réessayez." }, { status: 500 });
  }
}
