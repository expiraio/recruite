import { NextResponse } from "next/server";
import speakeasy from "speakeasy";
import QRCode from "qrcode";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const secret = speakeasy.generateSecret({
      name: `CVtheque (${user.email})`,
      length: 20,
    });

    const otpauthUrl = speakeasy.otpauthURL({
      secret: secret.base32,
      label: user.email,
      issuer: "CVtheque",
      encoding: "base32",
    });

    let qrDataUrl: string | null = null;
    try {
      qrDataUrl = await QRCode.toDataURL(otpauthUrl);
    } catch {
      // ignore
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { totpSecret: secret.base32 },
    });

    return NextResponse.json({
      secret: secret.base32,
      otpauthUrl,
      qrDataUrl,
      message: "Scan the QR code with your authenticator app, then verify with a code.",
    });
  } catch (e) {
    console.error("2FA setup error:", e);
    return NextResponse.json({ error: "Setup failed" }, { status: 500 });
  }
}
