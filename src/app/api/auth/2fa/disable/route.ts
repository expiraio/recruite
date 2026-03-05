import { NextResponse } from "next/server";
import speakeasy from "speakeasy";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ code: z.string().length(6, "Code à 6 chiffres") });

/**
 * POST /api/auth/2fa/disable
 * Verify the current TOTP code and remove 2FA.
 */
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Code invalide" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, totpSecret: true },
    });
    if (!user?.totpSecret) {
      return NextResponse.json({ error: "2FA is not enabled" }, { status: 400 });
    }

    const valid = speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: "base32",
      token: parsed.data.code.replace(/\s/g, ""),
      window: 1,
    });

    if (!valid) {
      return NextResponse.json({ error: "Code invalide ou expiré" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { totpSecret: null },
    });

    return NextResponse.json({ message: "2FA has been disabled." });
  } catch (e) {
    console.error("2FA disable error:", e);
    return NextResponse.json({ error: "Erreur lors de la désactivation de l'authentification à deux facteurs. Réessayez." }, { status: 500 });
  }
}
