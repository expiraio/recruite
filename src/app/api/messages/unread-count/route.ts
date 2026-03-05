import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/messages/unread-count
 * Returns total count of unread direct messages for the current user (messages from others, not yet read).
 */
export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const convs = await prisma.directConversation.findMany({
      where: { OR: [{ user1Id: userId }, { user2Id: userId }] },
      select: { id: true },
    });
    const conversationIds = convs.map((c) => c.id);

    if (conversationIds.length === 0) {
      return NextResponse.json({ unreadCount: 0 });
    }

    const unreadCount = await prisma.directMessage.count({
      where: {
        conversationId: { in: conversationIds },
        senderId: { not: userId },
        readAt: null,
      },
    });

    return NextResponse.json({ unreadCount });
  } catch (e) {
    console.error("[GET /api/messages/unread-count]", e);
    return NextResponse.json(
      { error: "Erreur lors du chargement du nombre de messages non lus. Réessayez.", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}
