import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/auth/requires-2fa?email=...
 * Returns { requires2fa: true } if the account exists and has 2FA enabled.
 * Used by the login form to show the TOTP code field.
 */
export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email");
  if (!email?.trim()) {
    return NextResponse.json({ requires2fa: false });
  }
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase().trim(), deletedAt: null },
    select: { totpSecret: true },
  });
  return NextResponse.json({
    requires2fa: !!user?.totpSecret,
  });
}
