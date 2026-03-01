/**
 * Semantic search: cosine similarity over JSONB embeddings (no pgvector).
 * Query embedding generation + vector + SQL filtering + hybrid ranking + threshold + re-rank.
 */

import { prisma } from "@/lib/prisma";
import { getEmbedding, isEmbeddingEnabled } from "@/lib/embeddings";
import { Prisma } from "@prisma/client";

export const DEFAULT_MIN_SIMILARITY = 0.15;
export const DEFAULT_SEMANTIC_LIMIT = 500;

/** Cosine similarity between two vectors (0..1 for normalized vectors). */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/** Normalize to 0..1 range (cosine is typically -1..1; we clamp and scale for display). */
export function similarityToScore(sim: number): number {
  return Math.max(0, Math.min(1, (sim + 1) / 2));
}

function parseEmbedding(json: unknown): number[] | null {
  if (Array.isArray(json) && json.every((x) => typeof x === "number")) return json as number[];
  return null;
}

export type SemanticSearchOptions = {
  /** Prisma where clause (filters) applied before loading embeddings */
  where?: Prisma.CandidateProfileWhereInput;
  limit?: number;
  minSimilarity?: number;
  /** Max candidates to load for similarity computation (then re-rank top by similarity) */
  poolSize?: number;
};

export type SemanticHit = { id: string; similarity: number; score: number };

/**
 * Find candidate profile ids ordered by cosine similarity to query embedding.
 * Uses SQL filters first (Prisma), then loads embeddings via raw SQL, in-memory similarity.
 */
export async function findBySemanticSimilarity(
  queryEmbedding: number[],
  options: SemanticSearchOptions = {}
): Promise<SemanticHit[]> {
  const {
    where = { status: "active" },
    limit = 20,
    minSimilarity = DEFAULT_MIN_SIMILARITY,
    poolSize = DEFAULT_SEMANTIC_LIMIT,
  } = options;

  const candidates = await prisma.candidateProfile.findMany({
    where: where as object,
    select: { id: true },
    take: poolSize,
  });
  const ids = candidates.map((c) => c.id);
  if (ids.length === 0) return [];

  const rows = await prisma.$queryRaw<{ id: string; embedding: unknown }[]>`
    SELECT id, embedding FROM candidate_profiles
    WHERE id IN (${Prisma.join(ids)}) AND embedding IS NOT NULL
  `;

  const hits: SemanticHit[] = [];
  for (const row of rows) {
    const vec = parseEmbedding(row.embedding);
    if (!vec || vec.length !== queryEmbedding.length) continue;
    const sim = cosineSimilarity(queryEmbedding, vec);
    if (sim < minSimilarity) continue;
    hits.push({
      id: row.id,
      similarity: sim,
      score: similarityToScore(sim),
    });
  }
  hits.sort((a, b) => b.similarity - a.similarity);
  return hits.slice(0, limit);
}

/**
 * Generate query embedding from search text. Returns null if embedding disabled or text empty.
 */
export async function getQueryEmbedding(query: string): Promise<number[] | null> {
  const q = query?.trim();
  if (!q || !isEmbeddingEnabled()) return null;
  try {
    return await getEmbedding(q);
  } catch {
    return null;
  }
}
