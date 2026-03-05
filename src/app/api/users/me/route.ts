import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

const patchSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
  notificationSettings: z.object({ notifyOnHire: z.boolean().optional() }).optional(),
});

function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  for (let i = 0; i < 8; i++) code += chars[bytes[i]! % chars.length];
  return code;
}

export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        totpSecret: true,
        preferences: true,
        referralCode: true,
        createdAt: true,
        lastLoginAt: true,
        candidateProfile: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            location: true,
            currentTitle: true,
            profilePhotoUrl: true,
            profileCompleteness: true,
          },
        },
        recruiterProfile: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            position: true,
            companyId: true,
            notificationSettings: true,
            company: { select: { companyName: true, logoUrl: true } },
          },
        },
      },
    });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    let referralCode = user.referralCode;
    if (referralCode == null) {
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateReferralCode();
        const existing = await prisma.user.findFirst({ where: { referralCode: candidate }, select: { id: true } });
        if (!existing) {
          await prisma.user.update({ where: { id: userId }, data: { referralCode: candidate } });
          referralCode = candidate;
          break;
        }
      }
      if (referralCode == null) {
        const fallback = "U" + userId.slice(-6) + generateReferralCode().slice(0, 2);
        await prisma.user.update({ where: { id: userId }, data: { referralCode: fallback } });
        referralCode = fallback;
      }
    }
    const { totpSecret: _, ...rest } = user;
    return NextResponse.json({ ...rest, referralCode, has2fa: !!user.totpSecret });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement du profil. Réessayez." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data = parsed.data;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { candidateProfile: true, recruiterProfile: true },
    });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    if (user.candidateProfile && (data.firstName != null || data.lastName != null || data.phone !== undefined)) {
      await prisma.candidateProfile.update({
        where: { id: user.candidateProfile.id },
        data: {
          ...(data.firstName != null && { firstName: data.firstName }),
          ...(data.lastName != null && { lastName: data.lastName }),
          ...(data.phone !== undefined && { phone: data.phone }),
        },
      });
    }
    if (user.recruiterProfile && (data.firstName != null || data.lastName != null || data.phone !== undefined)) {
      await prisma.recruiterProfile.update({
        where: { id: user.recruiterProfile.id },
        data: {
          ...(data.firstName != null && { firstName: data.firstName }),
          ...(data.lastName != null && { lastName: data.lastName }),
          ...(data.phone !== undefined && { phone: data.phone }),
        },
      });
    }
    if (user.recruiterProfile && data.notificationSettings !== undefined) {
      const current = (user.recruiterProfile.notificationSettings as { notifyOnHire?: boolean } | null) ?? {};
      const next = { ...current, ...data.notificationSettings };
      await prisma.recruiterProfile.update({
        where: { id: user.recruiterProfile.id },
        data: { notificationSettings: next },
      });
    }
    const updated = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        preferences: true,
        candidateProfile: { select: { id: true, firstName: true, lastName: true, phone: true } },
        recruiterProfile: { select: { id: true, firstName: true, lastName: true, phone: true, notificationSettings: true } },
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour du profil. Réessayez." }, { status: 500 });
  }
}
