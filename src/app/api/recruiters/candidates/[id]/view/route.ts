import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { pushToUser } from "@/lib/notification-bus";

/**
 * Record a profile view when a recruiter opens a candidate profile.
 * Creates ProfileView (recruiter + company) and increments profileViewsCount.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const role = (session.user as { role?: string }).role;
    if (role !== "recruiter") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const userId = session.user.id;

    const { id: candidateProfileId } = await params;
    const profile = await prisma.candidateProfile.findFirst({
      where: { id: candidateProfileId, status: "active" },
      select: { id: true, userId: true },
    });
    if (!profile) return NextResponse.json({ error: "Profil candidat introuvable." }, { status: 404 });

    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { userId },
      select: { id: true, companyId: true },
    });
    if (!recruiter) return NextResponse.json({ error: "Recruiter profile not found" }, { status: 404 });

    await prisma.$transaction([
      prisma.profileView.create({
        data: {
          candidateProfileId,
          recruiterProfileId: recruiter.id,
          companyId: recruiter.companyId ?? undefined,
        },
      }),
      prisma.candidateProfile.update({
        where: { id: candidateProfileId },
        data: { profileViewsCount: { increment: 1 } },
      }),
    ]);

    pushToUser(profile.userId, "profile_view", {
      message: "Votre profil a été consulté par un recruteur.",
      candidateProfileId,
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Record profile view error:", e);
    return NextResponse.json({ error: "Erreur lors de l'enregistrement de la consultation. Réessayez." }, { status: 500 });
  }
}
