import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Check if two users are connected (recruiter-candidate, status accepted).
 */
async function areConnected(userId1: string, userId2: string): Promise<boolean> {
  const conn = await prisma.recruiterConnection.findFirst({
    where: {
      status: "accepted",
      OR: [
        {
          recruiter: { userId: userId1 },
          candidate: { userId: userId2 },
        },
        {
          recruiter: { userId: userId2 },
          candidate: { userId: userId1 },
        },
      ],
    },
  });
  return !!conn;
}

/** Returns a 503 Response if Prisma client lacks direct messaging models (run `npx prisma generate` and restart). */
function checkDirectMessagingModels(): Response | null {
  if (typeof (prisma as { directConversation?: { findMany: unknown } }).directConversation?.findMany !== "function") {
    return NextResponse.json(
      { error: "Prisma client missing directConversation. Run: npx prisma generate, then restart the dev server." },
      { status: 503 }
    );
  }
  return null;
}

/**
 * GET /api/messages/conversations
 * List current user's direct conversations with last message and unread count.
 */
export async function GET() {
  try {
    const bad = checkDirectMessagingModels();
    if (bad) return bad;
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!session?.user?.email || !userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const list = await prisma.directConversation.findMany({
      where: { OR: [{ user1Id: userId }, { user2Id: userId }] },
      include: {
        user1: {
          select: {
            id: true,
            candidateProfile: { select: { firstName: true, lastName: true } },
            recruiterProfile: { select: { firstName: true, lastName: true } },
          },
        },
        user2: {
          select: {
            id: true,
            candidateProfile: { select: { firstName: true, lastName: true } },
            recruiterProfile: { select: { firstName: true, lastName: true } },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, content: true, senderId: true, createdAt: true, readAt: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const convIds = list.map((c) => c.id);
    const unreadRows =
      convIds.length > 0
        ? await prisma.directMessage.groupBy({
            by: ["conversationId"],
            where: {
              conversationId: { in: convIds },
              senderId: { not: userId },
              readAt: null,
            },
            _count: { id: true },
          })
        : [];
    const unreadByConv = Object.fromEntries(unreadRows.map((r) => [r.conversationId, r._count.id]));

    const conversations = list.map((c) => {
      const other = c.user1Id === userId ? c.user2 : c.user1;
      const profile = other?.candidateProfile ?? other?.recruiterProfile;
      const name =
        profile && typeof profile === "object" && "firstName" in profile && "lastName" in profile
          ? [String(profile.firstName), String(profile.lastName)].filter(Boolean).join(" ") || "Utilisateur"
          : "Utilisateur";
      const last = c.messages[0];
      return {
        id: c.id,
        otherUserId: other?.id ?? "",
        otherName: name,
        lastMessage: last
          ? {
              content: last.content,
              senderId: last.senderId,
              createdAt: last.createdAt,
              readAt: last.readAt,
            }
          : null,
        unreadCount: unreadByConv[c.id] ?? 0,
        updatedAt: c.updatedAt,
      };
    });

    return NextResponse.json({ conversations });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[GET /api/messages/conversations]", e);
    return NextResponse.json(
      { error: "Erreur lors du chargement des conversations. Réessayez.", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

const createBodySchema = z.object({ otherUserId: z.string().min(1) });

/**
 * POST /api/messages/conversations
 * Create or get existing conversation with another user (must be connected).
 */
export async function POST(request: Request) {
  try {
    const bad = checkDirectMessagingModels();
    if (bad) return bad;
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!session?.user?.email || !userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = createBodySchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: "Identifiant du destinataire requis." }, { status: 400 });

    const otherUserId = parsed.data.otherUserId;
    if (otherUserId === userId)
      return NextResponse.json({ error: "Cannot message yourself" }, { status: 400 });

    const connected = await areConnected(userId, otherUserId);
    if (!connected)
      return NextResponse.json({ error: "Vous ne pouvez contacter que les utilisateurs avec qui vous êtes connecté." }, { status: 403 });

    const [u1, u2] = [userId, otherUserId].sort();
    let conv = await prisma.directConversation.findUnique({
      where: { user1Id_user2Id: { user1Id: u1, user2Id: u2 } },
      include: {
        user1: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
        user2: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
      },
    });

    if (!conv) {
      conv = await prisma.directConversation.create({
        data: { user1Id: u1, user2Id: u2 },
        include: {
          user1: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
          user2: { select: { id: true, candidateProfile: { select: { firstName: true, lastName: true } }, recruiterProfile: { select: { firstName: true, lastName: true } } } },
        },
      });
    }

    const other = conv.user1Id === userId ? conv.user2 : conv.user1;
    const profile = other?.candidateProfile ?? other?.recruiterProfile;
    const name =
      profile && "firstName" in profile && "lastName" in profile
        ? [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Utilisateur"
        : "Utilisateur";

    return NextResponse.json({
      conversation: {
        id: conv.id,
        otherUserId: other?.id ?? "",
        otherName: name,
        lastMessage: null,
        unreadCount: 0,
        updatedAt: conv.updatedAt,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[POST /api/messages/conversations]", e);
    return NextResponse.json(
      { error: "Erreur lors du chargement des conversations. Réessayez.", details: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}
