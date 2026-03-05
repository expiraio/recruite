import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ token: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    const { token } = parsed.data;
    const record = await prisma.accountReactivationToken.findUnique({
      where: { token },
      include: { user: true },
    });
    if (!record || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { deletedAt: null },
      }),
      prisma.accountReactivationToken.delete({ where: { id: record.id } }),
    ]);
    return NextResponse.json({ message: "Account reactivated. You can log in." });
  } catch (e) {
    console.error("Reactivate account error:", e);
    return NextResponse.json({ error: "Erreur lors de la réactivation. Réessayez." }, { status: 500 });
  }
}
