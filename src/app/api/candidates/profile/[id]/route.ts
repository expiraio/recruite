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
        user: { select: { email: true, preferences: true } },
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
      },
    });
    if (!profile) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });

    const userPrefs = profile.user?.preferences as { timezone?: string } | null;
    const timezone = userPrefs?.timezone ?? null;

    let maskContact = false;
    let email: string | undefined;
    if (isRecruiter && session?.user?.id) {
      const recruiterProfile = await prisma.recruiterProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (recruiterProfile) {
        const [revealed, userWithEmail] = await Promise.all([
          prisma.recruiterRevealedContact.findUnique({
            where: {
              recruiterId_candidateId: { recruiterId: recruiterProfile.id, candidateId: id },
            },
          }),
          prisma.user.findUnique({ where: { id: profile.userId }, select: { email: true } }),
        ]);
        maskContact = !revealed;
        email = userWithEmail?.email;
      } else {
        maskContact = true;
      }
    }
    if (!maskContact && email === undefined && profile.user) {
      email = profile.user.email;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- omit user from payload
    const { user, ...profileRest } = profile;
    const payload = {
      ...profileRest,
      email: maskContact ? undefined : email,
      phone: maskContact ? undefined : profile.phone,
      timezone,
    };
    return NextResponse.json(payload);
  } catch (e) {
    console.error("Get candidate profile error:", e);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}
