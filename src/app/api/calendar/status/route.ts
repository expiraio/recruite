import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

/** GET /api/calendar/status - list connected calendar providers for current user */
export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const accounts = await prisma.calendarAccount.findMany({
      where: { userId },
      select: { provider: true },
    });
    return NextResponse.json({
      connected: accounts.length > 0,
      providers: accounts.map((a) => a.provider),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
