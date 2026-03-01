import { NextRequest, NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import {
  fetchLinkedInUserinfo,
  fetchLinkedInProfileV2,
  mapLinkedInPositionsToExperiences,
  mapLinkedInEducationsToEducation,
  mapLinkedInSkillsToSkillNames,
  type LinkedInProfileV2,
} from "@/lib/linkedin-api";

type ConflictStrategy = "prefer_linkedin" | "prefer_mine";

/**
 * Sync profile from LinkedIn (OpenID userinfo + optional v2/me for headline/vanity).
 * Experience / Education / Skills: types and mappers are in linkedin-api; actual data
 * requires LinkedIn partner (r_fullprofile) access. When present in profileV2, we import.
 */
export async function POST(request: NextRequest) {
  try {
    const { session } = await requireCandidate();
    const userId = (session.user as { id?: string }).id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const linkedIn = await prisma.linkedInAccount.findUnique({
      where: { userId },
    });
    if (!linkedIn) {
      return NextResponse.json(
        {
          error: "linkedin_not_connected",
          message:
            "Connectez votre compte LinkedIn (connexion LinkedIn ou lien depuis le tableau de bord) puis réessayez.",
          connectUrl: "/api/candidates/sync/linkedin/connect",
        },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const conflictStrategy: ConflictStrategy =
      body.conflictStrategy === "prefer_mine" ? "prefer_mine" : "prefer_linkedin";

    const userInfo = await fetchLinkedInUserinfo(linkedIn.accessToken);
    if (!userInfo) {
      return NextResponse.json(
        {
          error: "linkedin_api_error",
          message:
            "Impossible de récupérer le profil LinkedIn. Reconnectez votre compte.",
          connectUrl: "/api/candidates/sync/linkedin/connect",
        },
        { status: 502 }
      );
    }

    const profileV2: LinkedInProfileV2 | null = await fetchLinkedInProfileV2(
      linkedIn.accessToken
    );

    const profile = await prisma.candidateProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const updates: {
      firstName?: string;
      lastName?: string;
      profilePhotoUrl?: string | null;
      currentTitle?: string | null;
      linkedinUrl?: string | null;
    } = {};

    const firstName = userInfo.given_name?.trim();
    const lastName = userInfo.family_name?.trim();
    const picture = userInfo.picture?.trim() || null;
    const headline =
      profileV2?.localizedHeadline?.trim() ||
      (profileV2?.headline?.localized &&
        Object.values(profileV2.headline.localized)[0]?.trim());
    const vanityName = profileV2?.vanityName?.trim();
    const linkedinUrlFromVanity =
      vanityName ? `https://www.linkedin.com/in/${vanityName}` : null;

    if (conflictStrategy === "prefer_linkedin") {
      if (firstName) updates.firstName = firstName;
      if (lastName) updates.lastName = lastName;
      updates.profilePhotoUrl = picture;
      if (headline) updates.currentTitle = headline;
      if (linkedinUrlFromVanity) updates.linkedinUrl = linkedinUrlFromVanity;
    } else {
      if (firstName && !profile.firstName) updates.firstName = firstName;
      if (lastName && !profile.lastName) updates.lastName = lastName;
      if (picture && !profile.profilePhotoUrl)
        updates.profilePhotoUrl = picture;
      if (headline && !profile.currentTitle) updates.currentTitle = headline;
      if (linkedinUrlFromVanity && !profile.linkedinUrl)
        updates.linkedinUrl = linkedinUrlFromVanity;
    }

    // Experience / Education / Skills: only when partner API returns them (e.g. full profile projection)
    const positions =
      profileV2 && "positions" in profileV2
        ? (profileV2 as LinkedInProfileV2 & { positions?: { values?: unknown[] } })
            .positions?.values
        : undefined;
    const educations =
      profileV2 && "educations" in profileV2
        ? (profileV2 as LinkedInProfileV2 & { educations?: { values?: unknown[] } })
            .educations?.values
        : undefined;
    const skills =
      profileV2 && "skills" in profileV2
        ? (profileV2 as LinkedInProfileV2 & { skills?: { values?: { name?: string }[] } })
            .skills?.values
        : undefined;

    const experiencePayloads = mapLinkedInPositionsToExperiences(
      profile.id,
      positions as Parameters<typeof mapLinkedInPositionsToExperiences>[1]
    );
    const educationPayloads = mapLinkedInEducationsToEducation(
      profile.id,
      educations as Parameters<typeof mapLinkedInEducationsToEducation>[1]
    );
    const skillNames = mapLinkedInSkillsToSkillNames(
      skills as Parameters<typeof mapLinkedInSkillsToSkillNames>[0]
    );

    let experienceImported = false;
    let educationImported = false;
    if (experiencePayloads.length > 0) {
      const existingExp =
        await prisma.experience.count({ where: { candidateId: profile.id } });
      const willReplace =
        conflictStrategy === "prefer_linkedin" || existingExp === 0;
      if (willReplace) {
        if (conflictStrategy === "prefer_linkedin") {
          await prisma.experience.deleteMany({
            where: { candidateId: profile.id },
          });
        }
        const r = await prisma.experience.createMany({
          data: experiencePayloads,
        });
        experienceImported = r.count > 0;
      }
    }
    if (educationPayloads.length > 0) {
      const existingEdu =
        await prisma.education.count({ where: { candidateId: profile.id } });
      const willReplace =
        conflictStrategy === "prefer_linkedin" || existingEdu === 0;
      if (willReplace) {
        if (conflictStrategy === "prefer_linkedin") {
          await prisma.education.deleteMany({
            where: { candidateId: profile.id },
          });
        }
        const r = await prisma.education.createMany({
          data: educationPayloads,
        });
        educationImported = r.count > 0;
      }
    }

    let skillsImported = false;
    if (skillNames.length > 0) {
      for (const name of skillNames) {
        const skill = await prisma.skill.upsert({
          where: { name },
          create: { name },
          update: {},
        });
        const existing = await prisma.candidateSkill.findUnique({
          where: {
            candidateId_skillId: { candidateId: profile.id, skillId: skill.id },
          },
        });
        if (!existing) {
          await prisma.candidateSkill.create({
            data: { candidateId: profile.id, skillId: skill.id },
          });
          skillsImported = true;
        }
      }
    }

    const [updated] = await prisma.$transaction([
      prisma.candidateProfile.update({
        where: { userId },
        data: updates,
        select: {
          firstName: true,
          lastName: true,
          profilePhotoUrl: true,
          currentTitle: true,
          linkedinUrl: true,
        },
      }),
      prisma.linkedInAccount.update({
        where: { userId },
        data: { lastSyncedAt: new Date() },
      }),
    ]);

    const parts: string[] = [
      "Profil (nom, prénom, photo)",
      headline ? "titre" : null,
      linkedinUrlFromVanity ? "lien LinkedIn" : null,
      experienceImported ? "expériences" : null,
      educationImported ? "formations" : null,
      skillsImported ? "compétences" : null,
    ].filter(Boolean) as string[];
    const message =
      parts.length > 0
        ? `Importé depuis LinkedIn : ${parts.join(", ")}.`
        : "Profil de base importé depuis LinkedIn. Expérience, formation et compétences nécessitent un accès API partenaire LinkedIn.";

    return NextResponse.json({
      ok: true,
      profile: updated,
      imported: {
        profile: true,
        photo: !!picture,
        experienceImported,
        educationImported,
        skillsImported,
      },
      message,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
