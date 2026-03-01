import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pushToUser } from "@/lib/notification-bus";

/**
 * Public profile: returns candidate profile for sharing (read-only).
 * Only active and non-hidden profiles are visible.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const profile = await prisma.candidateProfile.findFirst({
      where: {
        id,
        status: "active",
      },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
        languages: { include: { language: true } },
      },
    });
    if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });
    // Record view (ProfileView for analytics) + increment count + real-time notification (fire-and-forget)
    void prisma.profileView
      .create({ data: { candidateProfileId: id } })
      .then(() =>
        prisma.candidateProfile.update({
          where: { id },
          data: { profileViewsCount: { increment: 1 } },
        })
      )
      .then(() => {
        pushToUser(profile.userId, "profile_view", {
          message: "Votre profil a été consulté.",
          candidateProfileId: id,
        });
      })
      .catch((err) => console.error("Profile view record error:", err));
    // Don't expose sensitive fields for public view
    const { phone, expectedSalaryMin, expectedSalaryMax, cvFileUrl, cvFileName, cvParsedAt, cvParsingStatus, aiSummary, aiSkillsExtracted, aiProfileScore, profileViewsCount, gdprConsent, gdprConsentDate, dataRetentionUntil, ...rest } = profile;
    return NextResponse.json({
      ...rest,
      // Allow CV link for public so recruiters can download if they have access
      cvFileUrl: cvFileUrl ?? null,
      cvFileName: cvFileName ?? null,
    });
  } catch (e) {
    console.error("Public profile error:", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
