/**
 * Embeddings via Ollama /api/embed (e.g. nomic-embed-text).
 * Set OLLAMA_BASE_URL and OLLAMA_EMBED_MODEL to enable. Dimension 768 for nomic-embed-text.
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL ?? "nomic-embed-text";
const OLLAMA_EMBED_TIMEOUT_MS = Number(process.env.OLLAMA_EMBED_TIMEOUT_MS) || 60_000;
const OLLAMA_EMBED_RETRIES = 3;

export const EMBEDDING_DIMENSION = 768;

export function isEmbeddingEnabled(): boolean {
  const url = (process.env.OLLAMA_BASE_URL ?? "").trim();
  return url.length > 0;
}

export function getEmbeddingModelName(): string {
  return OLLAMA_EMBED_MODEL;
}

/** Single text → embedding vector. */
export async function getEmbedding(text: string): Promise<number[]> {
  const url = `${OLLAMA_BASE_URL}/api/embed`;
  const body = { model: OLLAMA_EMBED_MODEL, input: text };

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < OLLAMA_EMBED_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), OLLAMA_EMBED_TIMEOUT_MS);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(t);

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Ollama embed ${res.status}: ${errText.slice(0, 200)}`);
      }

      const data = (await res.json()) as { embedding?: number[] };
      const vec = data.embedding;
      if (!Array.isArray(vec) || vec.length !== EMBEDDING_DIMENSION) {
        throw new Error(`Unexpected embedding shape: length ${vec?.length ?? 0}`);
      }
      return vec;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < OLLAMA_EMBED_RETRIES - 1) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError ?? new Error("Ollama embed failed");
}

/** Multiple texts → array of embedding vectors (Ollama accepts array input). */
export async function getEmbeddingBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const url = `${OLLAMA_BASE_URL}/api/embed`;
  const body = { model: OLLAMA_EMBED_MODEL, input: texts };

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < OLLAMA_EMBED_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), OLLAMA_EMBED_TIMEOUT_MS * Math.max(1, Math.ceil(texts.length / 4)));
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(t);

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Ollama embed ${res.status}: ${errText.slice(0, 200)}`);
      }

      const data = (await res.json()) as { embeddings?: number[][] };
      const list = data.embeddings;
      if (!Array.isArray(list) || list.length !== texts.length) {
        throw new Error(`Unexpected embeddings count: got ${list?.length ?? 0}, expected ${texts.length}`);
      }
      for (const vec of list) {
        if (!Array.isArray(vec) || vec.length !== EMBEDDING_DIMENSION) {
          throw new Error(`Unexpected embedding dimension: ${vec?.length ?? 0}`);
        }
      }
      return list;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < OLLAMA_EMBED_RETRIES - 1) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError ?? new Error("Ollama embed batch failed");
}
