import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const isRecruiter = (session?.user as { role?: string })?.role === "recruiter";

    const profile = await prisma.candidateProfile.findFirst({
      where: { id, status: "active" },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
      },
    });
    if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let maskContact = false;
    let email: string | undefined;
    if (isRecruiter && session?.user?.id) {
      const recruiterProfile = await prisma.recruiterProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (recruiterProfile) {
        const [revealed, user] = await Promise.all([
          prisma.recruiterRevealedContact.findUnique({
            where: {
              recruiterId_candidateId: { recruiterId: recruiterProfile.id, candidateId: id },
            },
          }),
          prisma.user.findUnique({ where: { id: profile.userId }, select: { email: true } }),
        ]);
        maskContact = !revealed;
        email = user?.email;
      } else {
        maskContact = true;
      }
    }
    if (!maskContact && email === undefined && profile.userId) {
      const user = await prisma.user.findUnique({ where: { id: profile.userId }, select: { email: true } });
      email = user?.email;
    }

    const payload = {
      ...profile,
      email: maskContact ? undefined : email,
      phone: maskContact ? undefined : profile.phone,
    };
    return NextResponse.json(payload);
  } catch (e) {
    console.error("Get candidate profile error:", e);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}
