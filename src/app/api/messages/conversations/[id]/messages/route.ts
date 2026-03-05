import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

const bodySchema = z.object({ content: z.string().min(1).max(10000) });

/**
 * POST /api/messages/conversations/[id]/messages
 * Send a message in a conversation.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id: conversationId } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Contenu invalide.", details: parsed.error.flatten() }, { status: 400 });

    const conv = await prisma.directConversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
    });

    if (!conv) return NextResponse.json({ error: "Conversation introuvable." }, { status: 404 });

    const message = await prisma.directMessage.create({
      data: {
        conversationId,
        senderId: userId,
        content: parsed.data.content.trim(),
      },
    });

    await prisma.directConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      message: {
        id: message.id,
        senderId: message.senderId,
        content: message.content,
        readAt: message.readAt,
        createdAt: message.createdAt,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'envoi du message. Réessayez." }, { status: 500 });
  }
}
