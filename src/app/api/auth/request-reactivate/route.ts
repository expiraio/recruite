import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ email: z.string().email() });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    const { email } = parsed.data;
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim() },
    });
    if (!user) {
      return NextResponse.json({ message: "If this email exists and the account is deactivated, you will receive a reactivation link." });
    }
    if (!user.deletedAt) {
      return NextResponse.json({ message: "This account is already active. You can log in." });
    }
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.accountReactivationToken.deleteMany({ where: { userId: user.id } });
    await prisma.accountReactivationToken.create({
      data: { userId: user.id, token, expiresAt },
    });
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const link = `${baseUrl}/reactivate-account?token=${token}`;
    if (process.env.NODE_ENV === "development") {
      console.log("[Reactivate] Link for", email, ":", link);
    }
    return NextResponse.json({ message: "If this account is deactivated, you will receive a reactivation link." });
  } catch (e) {
    console.error("Request reactivate error:", e);
    return NextResponse.json({ error: "Erreur lors de la demande de réactivation. Réessayez." }, { status: 500 });
  }
}
