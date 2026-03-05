/**
 * Generate and store candidate profile embeddings (Ollama).
 * Embeddings stored as JSONB array in PostgreSQL (no pgvector extension).
 * Call after profile changes; supports single and batch.
 */

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { getEmbedding, getEmbeddingModelName, isEmbeddingEnabled } from "@/lib/embeddings";
import { profileToEmbeddingText, type ProfileForEmbedding } from "@/lib/profile-to-embedding-text";

const profileInclude = {
  skills: { include: { skill: true } },
  experiences: true,
  education: true,
  certifications: true,
  projects: true,
  languages: { include: { language: true } },
} as const;

function toProfileForEmbedding(p: {
  professionalSummary: string | null;
  bio: string | null;
  currentTitle: string | null;
  aiSummary: string | null;
  location: string | null;
  skills?: Array<{ skill: { name: string } }>;
  experiences?: Array<{
    companyName: string;
    position: string;
    description: string | null;
    achievements: string[];
    technologiesUsed: string[];
  }>;
  education?: Array<{
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    description: string | null;
  }>;
  certifications?: Array<{ name: string; issuingOrganization: string | null }>;
  projects?: Array<{
    name: string;
    description: string | null;
    technologiesUsed: string[];
    role: string | null;
  }>;
  languages?: Array<{ language: { name: string }; proficiencyLevel: string | null }>;
}): ProfileForEmbedding {
  return {
    professionalSummary: p.professionalSummary,
    bio: p.bio,
    currentTitle: p.currentTitle,
    aiSummary: p.aiSummary,
    location: p.location,
    skills: p.skills,
    experiences: p.experiences,
    education: p.education,
    certifications: p.certifications,
    projects: p.projects,
    languages: p.languages,
  };
}

/** Generate embedding for one profile and persist. No-op if embedding disabled. */
export async function generateAndStoreEmbedding(profileId: string): Promise<{ ok: boolean; error?: string }> {
  if (!isEmbeddingEnabled()) {
    return { ok: false, error: "Embedding not enabled (OLLAMA_BASE_URL)" };
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { id: profileId },
      include: profileInclude,
    });
    if (!profile) return { ok: false, error: "Profile not found" };

    const { profileText } = profileToEmbeddingText(toProfileForEmbedding(profile));
    const embedding = await getEmbedding(profileText);
    const modelName = getEmbeddingModelName();

    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { embedding: embedding as unknown as object, embeddingModel: modelName },
    });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}

/** Batch: generate embeddings for profiles that lack one or have a different model. Returns count updated. */
export async function generateEmbeddingsBatch(options: {
  limit?: number;
  onlyMissing?: boolean;
  forceModel?: string;
}): Promise<{ processed: number; updated: number; errors: string[] }> {
  const { limit = 50, onlyMissing = true, forceModel } = options;
  if (!isEmbeddingEnabled()) {
    return { processed: 0, updated: 0, errors: ["Embedding not enabled"] };
  }

  const currentModel = getEmbeddingModelName();
  const where: Prisma.CandidateProfileWhereInput = { status: "active" };
  if (onlyMissing) {
    where.embeddingModel = null;
  } else if (forceModel) {
    where.embeddingModel = { not: forceModel };
  }

  const profiles = await prisma.candidateProfile.findMany({
    where,
    select: { id: true },
    take: limit,
  });

  let updated = 0;
  const errors: string[] = [];
  for (const { id } of profiles) {
    const result = await generateAndStoreEmbedding(id);
    if (result.ok) updated++;
    else errors.push(`${id}: ${result.error}`);
  }
  return { processed: profiles.length, updated, errors };
}
