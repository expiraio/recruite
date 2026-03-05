import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";
import { buildProfileSnapshot } from "@/lib/profile-version";
import { generateAndStoreEmbedding } from "@/lib/embedding-service";
import { Availability, WorkMode, WorkStyle, WorkEnvironment, AutonomyNeed, WorkPace } from "@prisma/client";
import { geocode } from "@/lib/geocoding";

const SENIORITY_VALUES = ["internship", "entry", "associate", "mid_senior", "director", "executive"] as const;

const patchSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
  location: z.string().max(255).nullable().optional(),
  linkedinUrl: z.string().url().max(500).nullable().optional(),
  githubUrl: z.string().url().max(500).nullable().optional(),
  portfolioUrl: z.string().url().max(500).nullable().optional(),
  currentTitle: z.string().max(255).nullable().optional(),
  yearsOfExperience: z.number().int().min(0).nullable().optional(),
  seniority: z.enum(SENIORITY_VALUES).nullable().optional(),
  availability: z.nativeEnum(Availability).nullable().optional(),
  workMode: z.nativeEnum(WorkMode).nullable().optional(),
  expectedSalaryMin: z.number().int().min(0).nullable().optional(),
  expectedSalaryMax: z.number().int().min(0).nullable().optional(),
  dailyRateMin: z.number().int().min(0).nullable().optional(),
  dailyRateMax: z.number().int().min(0).nullable().optional(),
  openToMissions: z.boolean().optional(),
  openToMissionsNote: z.string().max(255).nullable().optional(),
  preferredCurrency: z.string().max(10).nullable().optional(),
  bio: z.string().nullable().optional(),
  professionalSummary: z.string().nullable().optional(),
  interests: z.array(z.string().trim().max(150)).max(50).optional(),
  status: z.enum(["active", "hidden"]).optional(),
  // Match Réel — Contexte de travail préféré
  workStyle: z.nativeEnum(WorkStyle).nullable().optional(),
  workEnvironment: z.nativeEnum(WorkEnvironment).nullable().optional(),
  autonomyNeed: z.nativeEnum(AutonomyNeed).nullable().optional(),
  workPace: z.nativeEnum(WorkPace).nullable().optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        education: true,
        certifications: true,
        projects: true,
        languages: { include: { language: true } },
      },
    });
    if (!full) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });
    return NextResponse.json(full);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Get profile error:", e);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data = parsed.data as Record<string, unknown>;
    if (parsed.data.location !== undefined) {
      const loc = parsed.data.location?.trim();
      if (loc) {
        geocode(loc).then((res) => {
          if (res) {
            prisma.candidateProfile.update({
              where: { id: profile.id },
              data: { latitude: res.lat, longitude: res.lon },
            }).catch(() => {});
          }
        }).catch(() => {});
      } else {
        data.latitude = null;
        data.longitude = null;
      }
    }
    const workContextFields = ["workStyle", "workEnvironment", "autonomyNeed", "workPace"] as const;
    const allWorkContextSet = workContextFields.every(
      (f) => parsed.data[f] != null && String(parsed.data[f]).length > 0
    );
    if (allWorkContextSet) {
      (data as Record<string, unknown>).workContextCompletedAt = new Date();
    }
    const updated = await prisma.candidateProfile.update({
      where: { id: profile.id },
      data,
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      const snapshotProfile = { ...full, profileCompleteness: completeness };
      await Promise.all([
        prisma.candidateProfile.update({
          where: { id: profile.id },
          data: { profileCompleteness: completeness },
        }),
        prisma.candidateProfileVersion.create({
          data: {
            candidateId: profile.id,
            snapshot: buildProfileSnapshot(snapshotProfile) as object,
          },
        }).catch(() => {}),
      ]);
      generateAndStoreEmbedding(profile.id).catch(() => {});
      return NextResponse.json(snapshotProfile);
    }
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Update profile error:", e);
    return NextResponse.json({ error: "Erreur lors de la mise à jour du profil. Réessayez." }, { status: 500 });
  }
}
