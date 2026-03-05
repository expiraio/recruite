import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

/**
 * GET /api/messages/conversations/[id]
 * Get one conversation with messages (newest first; optional cursor pagination).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id: conversationId } = await params;
    const url = request.url ? new URL(request.url) : null;
    const cursor = url?.searchParams.get("cursor") ?? undefined;
    const afterCreatedAt = url?.searchParams.get("afterCreatedAt") ?? undefined;
    const limit = Math.min(50, parseInt(url?.searchParams.get("limit") ?? "30", 10) || 30);

    const conv = await prisma.directConversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
      include: {
        user1: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
        user2: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
      },
    });

    if (!conv) return NextResponse.json({ error: "Conversation introuvable." }, { status: 404 });

    const other = conv.user1Id === userId ? conv.user2 : conv.user1;
    const profile = other?.candidateProfile ?? other?.recruiterProfile;
    const otherName =
      profile && "firstName" in profile && "lastName" in profile
        ? [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Utilisateur"
        : "Utilisateur";

    // Fetch only new messages after a date (for polling); no cursor, ascending order
    if (afterCreatedAt) {
      const after = new Date(afterCreatedAt);
      if (!Number.isNaN(after.getTime())) {
        const newMessages = await prisma.directMessage.findMany({
          where: { conversationId, createdAt: { gt: after } },
          orderBy: { createdAt: "asc" },
          take: 50,
          select: {
            id: true,
            senderId: true,
            content: true,
            readAt: true,
            createdAt: true,
          },
        });
        return NextResponse.json({
          conversation: {
            id: conv.id,
            otherUserId: other?.id,
            otherName,
            updatedAt: conv.updatedAt,
          },
          currentUserId: userId,
          messages: newMessages,
          nextCursor: null,
        });
      }
    }

    const messages = await prisma.directMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        senderId: true,
        content: true,
        readAt: true,
        createdAt: true,
      },
    });

    const hasMore = messages.length > limit;
    const list = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? list[list.length - 1]?.id : null;

    return NextResponse.json({
      conversation: {
        id: conv.id,
        otherUserId: other?.id,
        otherName,
        updatedAt: conv.updatedAt,
      },
      currentUserId: userId,
      messages: list.reverse(),
      nextCursor,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de la conversation. Réessayez." }, { status: 500 });
  }
}
