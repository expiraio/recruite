import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPasswordStrength } from "@/lib/password-strength";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";
import { CONSENT_VERSION } from "@/lib/gdpr-constants";
import { UserRole } from "@prisma/client";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Min 8 characters").max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  gdprConsent: z.literal(true),
});

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = getClientInfo(request).ip ?? "unknown";
    const key = `auth-register:${ip}`;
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

    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { email, password, firstName, lastName } = parsed.data;

    const { meetsMinimum } = getPasswordStrength(password);
    if (!meetsMinimum) {
      return NextResponse.json(
        { error: "Le mot de passe doit contenir au moins 8 caractères, avec majuscule, chiffre ou caractère spécial." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        role: UserRole.candidate,
      },
    });
    await prisma.candidateProfile.create({
      data: {
        userId: user.id,
        firstName,
        lastName,
        gdprConsent: true,
        gdprConsentDate: new Date(),
        consentVersion: CONSENT_VERSION,
      },
    });

    const verifyToken = crypto.randomBytes(32).toString("hex");
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.emailVerificationToken.create({
      data: { userId: user.id, token: verifyToken, expiresAt: verifyExpires },
    });

    const clientInfo = getClientInfo(request);
    await logSecurityEvent({ userId: user.id, action: "register_candidate", ip: clientInfo.ip, userAgent: clientInfo.userAgent });

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const verifyLink = `${baseUrl}/verify-email?token=${verifyToken}`;
    if (process.env.NODE_ENV === "development") {
      console.log("[Register] Verification link for", email, ":", verifyLink);
    }
    await sendEmail({
      to: user.email,
      subject: "Vérifiez votre adresse email — CVthèque",
      html: `
        <p>Bonjour ${firstName},</p>
        <p>Bienvenue sur CVthèque. Pour activer votre compte candidat, cliquez sur le lien ci-dessous :</p>
        <p><a href="${verifyLink}">Vérifier mon adresse email</a> (lien valable 24 h).</p>
        <p>— L'équipe CVthèque</p>
      `,
      text: `Vérifiez votre email CVthèque (valable 24 h) : ${verifyLink}`,
    });
    return NextResponse.json(
      { message: "Account created. Check your email to verify, or sign in.", userId: user.id, verificationLink: process.env.NODE_ENV === "development" ? verifyLink : undefined },
      { status: 201 }
    );
  } catch (e) {
    console.error("Register candidate error:", e);
    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    );
  }
}
