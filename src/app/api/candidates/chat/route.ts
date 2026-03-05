import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import {
  buildHistoryContext,
  generateReply,
  getCandidateProfileContext,
  type ChatRole,
} from "@/lib/chatbot";

/** GET: list conversations or get messages for conversationId (query.conversationId). */
export async function GET(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const userId = (profile as { userId: string }).userId;
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");

    if (conversationId) {
      const conv = await prisma.conversation.findFirst({
        where: { id: conversationId, userId, role: "candidate" },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (!conv) return NextResponse.json({ error: "Conversation introuvable." }, { status: 404 });
      return NextResponse.json({
        conversationId: conv.id,
        messages: conv.messages.map((m: { id: string; role: string; content: string; createdAt: Date }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      });
    }

    const list = await prisma.conversation.findMany({
      where: { userId, role: "candidate" },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ conversations: list });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'accès à la conversation. Réessayez." }, { status: 500 });
  }
}

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().nullish(),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const userId = (profile as { userId: string }).userId;
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
    }
    const { message, conversationId: rawConvId } = parsed.data;
    const role: ChatRole = "candidate";
    const convId = rawConvId && rawConvId.trim() ? rawConvId.trim() : null;

    if (!(prisma as unknown as Record<string, unknown>).conversation) {
      return NextResponse.json(
        { error: "Chat non disponible. Exécutez: npx prisma migrate dev puis redémarrez le serveur." },
        { status: 503 }
      );
    }

    let conversation = convId
      ? await prisma.conversation.findFirst({
          where: { id: convId, userId, role },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : null;

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { userId, role },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    }

    await prisma.chatMessage.create({
      data: { conversationId: conversation.id, role: "user", content: message },
    });

    const profileContext = await getCandidateProfileContext(userId);
    const history = conversation.messages.map((m: { role: string; content: string }) => ({ role: m.role, content: m.content }));
    const context = buildHistoryContext(history);
    const reply = await generateReply(role, context, message, undefined, profileContext);

    const assistantMsg = await prisma.chatMessage.create({
      data: { conversationId: conversation.id, role: "assistant", content: reply },
    });

    return NextResponse.json({
      reply: assistantMsg.content,
      conversationId: conversation.id,
      messageId: assistantMsg.id,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Candidates chat error:", e);
    return NextResponse.json({ error: "Chat failed" }, { status: 500 });
  }
}
