import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPasswordStrength } from "@/lib/password-strength";
import { logSecurityEvent, getClientInfo } from "@/lib/security-audit";
import { UserRole } from "@prisma/client";
import { SubscriptionStatus } from "@prisma/client";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Min 8 characters").max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  companyName: z.string().min(1).max(255),
  companyWebsite: z.string().max(500).optional(),
  affiliateCode: z.string().min(1).max(64).optional(),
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
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const {
      email,
      password,
      firstName,
      lastName,
      companyName,
      companyWebsite,
      affiliateCode,
    } = parsed.data;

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
        { error: "Un compte avec cet email existe déjà." },
        { status: 409 }
      );
    }

    let affiliateId: string | null = null;
    if (affiliateCode?.trim()) {
      const affiliate = await prisma.affiliate.findFirst({
        where: { code: affiliateCode.trim(), status: "active" },
      });
      if (affiliate) affiliateId = affiliate.id;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const company = await prisma.recruiterCompany.create({
      data: {
        companyName,
        companyWebsite:
          companyWebsite?.trim() && companyWebsite.trim().length > 0
            ? companyWebsite.trim()
            : null,
      },
    });

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        role: UserRole.recruiter,
        ...(affiliateId && { affiliateId }),
      },
    });

    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 14);

    await prisma.recruiterProfile.create({
      data: {
        userId: user.id,
        companyId: company.id,
        firstName,
        lastName,
        subscriptionStatus: SubscriptionStatus.trial,
        subscriptionStartDate: new Date(),
        subscriptionEndDate: trialEnd,
      },
    });

    const verifyToken = randomBytes(32).toString("hex");
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.emailVerificationToken.create({
      data: { userId: user.id, token: verifyToken, expiresAt: verifyExpires },
    });

    const clientInfo = getClientInfo(request);
    await logSecurityEvent({ userId: user.id, action: "register_recruiter", ip: clientInfo.ip, userAgent: clientInfo.userAgent });

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const verifyLink = `${baseUrl}/verify-email?token=${verifyToken}`;
    if (process.env.NODE_ENV === "development") {
      console.log("[Register recruiter] Verification link for", email, ":", verifyLink);
    }
    await sendEmail({
      to: user.email,
      subject: "Vérifiez votre adresse email — CVthèque",
      html: `
        <p>Bonjour ${firstName},</p>
        <p>Bienvenue sur CVthèque. Pour activer votre compte recruteur et profiter de votre essai 14 jours, cliquez sur le lien ci-dessous :</p>
        <p><a href="${verifyLink}">Vérifier mon adresse email</a> (lien valable 24 h).</p>
        <p>— L'équipe CVthèque</p>
      `,
      text: `Vérifiez votre email CVthèque (valable 24 h) : ${verifyLink}`,
    });
    return NextResponse.json(
      {
        message: "Account created. Check your email to verify, or sign in. Trial: 14 days.",
        userId: user.id,
        verificationLink: process.env.NODE_ENV === "development" ? verifyLink : undefined,
      },
      { status: 201 }
    );
  } catch (e) {
    console.error("Register recruiter error:", e);
    return NextResponse.json(
      { error: "Erreur lors de l'inscription. Réessayez." },
      { status: 500 }
    );
  }
}
