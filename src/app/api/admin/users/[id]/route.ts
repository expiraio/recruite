import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH: admin moderation - set deletedAt (deactivate) or clear (reactivate).
 * Body: { action: "deactivate" | "reactivate" }
 */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const { session } = await requireAdmin();
    const { id: targetId } = await params;
    const body = await request.json().catch(() => ({}));
    const action = body.action === "reactivate" ? "reactivate" : "deactivate";

    const adminId = (session.user as { id?: string }).id;
    if (targetId === adminId && action === "deactivate") {
      return NextResponse.json({ error: "Cannot deactivate your own account" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: targetId } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    await prisma.user.update({
      where: { id: targetId },
      data: { deletedAt: action === "deactivate" ? new Date() : null },
    });

    return NextResponse.json({
      message: action === "deactivate" ? "Account deactivated" : "Account reactivated",
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
