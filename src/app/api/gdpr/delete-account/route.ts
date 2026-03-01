import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";
import { checkRateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  confirm: z.literal(true, { message: "You must confirm deletion" }),
});

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const ip = getClientInfo(request).ip ?? "unknown";
  const { allowed, resetAt } = checkRateLimit(`delete-account:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) } }
    );
  }
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Confirmation required" }, { status: 400 });
    }
    const clientInfo = getClientInfo(request);
    await prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
    await logSecurityEvent({ userId, action: "account_delete_request", ip: clientInfo.ip, userAgent: clientInfo.userAgent });
    return NextResponse.json({ message: "Account deleted. Please sign out." });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Delete account error:", e);
    return NextResponse.json({ error: "Deletion failed" }, { status: 500 });
  }
}
