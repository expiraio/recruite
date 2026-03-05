import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getPasswordStrength } from "@/lib/password-strength";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";

const bodySchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8, "Minimum 8 characters"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }
    const { token, newPassword } = parsed.data;

    const { meetsMinimum } = getPasswordStrength(newPassword);
    if (!meetsMinimum) {
      return NextResponse.json(
        { error: "Le mot de passe doit contenir au moins 8 caractères, avec majuscule, chiffre ou caractère spécial." },
        { status: 400 }
      );
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });
    if (!record || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.delete({ where: { id: record.id } }),
    ]);
    const { ip, userAgent } = getClientInfo(request);
    await logSecurityEvent({ userId: record.userId, action: "password_reset_confirm", ip, userAgent });
    return NextResponse.json({ message: "Password updated. You can log in." });
  } catch (e) {
    console.error("Reset password error:", e);
    return NextResponse.json({ error: "Erreur lors de la réinitialisation du mot de passe. Réessayez." }, { status: 500 });
  }
}
