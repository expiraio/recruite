import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  parseSearchIntent,
  executeRecruiterSearch,
  buildHistoryContext,
  generateReply,
  type ChatRole,
} from "@/lib/chatbot";

async function getRecruiterUserId(): Promise<string | null> {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  let role = (session?.user as { role?: string } | undefined)?.role;
  if (!role) {
    const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    role = user?.role ?? undefined;
  }
  if (role !== "recruiter") return null;
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId: id },
    select: { userId: true },
  });
  return profile?.userId ?? null;
}

/** GET: list conversations or get messages for conversationId (query.conversationId). */
export async function GET(request: Request) {
  try {
    const userId = await getRecruiterUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");

    if (conversationId) {
      const conv = await prisma.conversation.findFirst({
        where: { id: conversationId, userId, role: "recruiter" },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (!conv) return NextResponse.json({ error: "Conversation introuvable." }, { status: 404 });
      return NextResponse.json({
        conversationId: conv.id,
        messages: conv.messages.map((m: { id: string; role: string; content: string; toolCall: string | null; createdAt: Date }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          toolCall: m.toolCall,
          createdAt: m.createdAt,
        })),
      });
    }

    const list = await prisma.conversation.findMany({
      where: { userId, role: "recruiter" },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ conversations: list });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[GET /api/recruiters/chat]", e);
    return NextResponse.json(
      { error: "Erreur serveur. Réessayez.", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const userId = await getRecruiterUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
    }
    const { message, conversationId: rawConvId } = parsed.data;
    const role: ChatRole = "recruiter";

    let conversation = rawConvId
      ? await prisma.conversation.findFirst({
          where: { id: rawConvId, userId, role },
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

    let toolResult: string | undefined;
    const searchCriteria = await parseSearchIntent(message);
    if (searchCriteria) {
      toolResult = await executeRecruiterSearch(searchCriteria);
    }

    const history = conversation.messages.map((m: { role: string; content: string }) => ({ role: m.role, content: m.content }));
    const context = buildHistoryContext(history);
    const reply = await generateReply(role, context, message, toolResult);

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: reply,
        ...(toolResult && { toolCall: "search_candidates", toolResult }),
      },
    });

    return NextResponse.json({
      reply: assistantMsg.content,
      conversationId: conversation.id,
      messageId: assistantMsg.id,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[POST /api/recruiters/chat]", e);
    return NextResponse.json(
      { error: "Chat failed", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}
