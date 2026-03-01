import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";

const patchSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
});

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
            company: { select: { companyName: true, logoUrl: true } },
          },
        },
      },
    });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { totpSecret: _, ...rest } = user;
    return NextResponse.json({ ...rest, has2fa: !!user.totpSecret });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
    const data = parsed.data;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { candidateProfile: true, recruiterProfile: true },
    });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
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
    const updated = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        preferences: true,
        candidateProfile: { select: { id: true, firstName: true, lastName: true, phone: true } },
        recruiterProfile: { select: { id: true, firstName: true, lastName: true, phone: true } },
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
