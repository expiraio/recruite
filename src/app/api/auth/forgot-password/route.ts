import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

const bodySchema = z.object({ email: z.string().email() });

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = getClientInfo(request).ip ?? "unknown";
    const key = `auth-forgot:${ip}`;
    const { allowed, resetAt } = checkRateLimit(key, RATE_LIMIT, RATE_WINDOW_MS);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez dans quelques minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    const { email } = parsed.data;
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim(), deletedAt: null },
    });
    if (!user) {
      return NextResponse.json({ message: "If this email exists, you will receive a reset link." });
    }
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });
    const clientInfo = getClientInfo(request);
    await logSecurityEvent({ userId: user.id, action: "password_reset_request", ip: clientInfo.ip, userAgent: clientInfo.userAgent });
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const resetLink = `${baseUrl}/reset-password?token=${token}`;
    if (process.env.NODE_ENV === "development") {
      console.log("[Forgot password] Reset link for", email, ":", resetLink);
    }
    await sendEmail({
      to: user.email,
      subject: "Réinitialisation de votre mot de passe — CVthèque",
      html: `
        <p>Bonjour,</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe sur CVthèque.</p>
        <p><a href="${resetLink}">Cliquez ici pour définir un nouveau mot de passe</a> (lien valable 1 heure).</p>
        <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
        <p>— L'équipe CVthèque</p>
      `,
      text: `Réinitialisation mot de passe CVthèque. Lien (valable 1 h) : ${resetLink}. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.`,
    });
    return NextResponse.json({ message: "If this email exists, you will receive a reset link." });
  } catch (e) {
    console.error("Forgot password error:", e);
    return NextResponse.json({ error: "Erreur lors de la demande de réinitialisation. Réessayez." }, { status: 500 });
  }
}
