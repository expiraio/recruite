/**
 * Ollama API client for local LLM (chat, CV parsing, content generation).
 * Set OLLAMA_BASE_URL (default http://localhost:11434) and OLLAMA_MODEL (e.g. tinyllama — use a model from `ollama list`).
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "tinyllama";
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS) || 120_000;
const OLLAMA_RETRIES = 3;

export function isOllamaEnabled(): boolean {
  const url = (process.env.OLLAMA_BASE_URL ?? "").trim();
  return url.length > 0;
}

/** Check if Ollama is reachable and model is available (optional). */
export async function checkOllamaConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, { signal: controller.signal });
    clearTimeout(t);
    if (!res.ok) return { ok: false, error: `Ollama returned ${res.status}` };
    const data = (await res.json()) as { models?: { name: string }[] };
    const models = data.models ?? [];
    const modelName = OLLAMA_MODEL.split(":")[0];
    const hasModel = models.some((m) => m.name === OLLAMA_MODEL || m.name.startsWith(modelName + ":"));
    if (!hasModel && models.length > 0) {
      return { ok: true, error: `Model ${OLLAMA_MODEL} not in list; using anyway.` };
    }
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}

export type OllamaGenerateOptions = {
  prompt: string;
  system?: string;
  format?: "json" | string;
  stream?: boolean;
  temperature?: number;
};

/**
 * Call Ollama /api/generate with retries and timeout.
 * Returns the full response string (or concatenated stream chunks if stream was true).
 */
export async function ollamaGenerate(options: OllamaGenerateOptions): Promise<string> {
  const { prompt, system, format, stream = false, temperature = 0.2 } = options;
  const url = `${OLLAMA_BASE_URL}/api/generate`;
  const body = {
    model: OLLAMA_MODEL,
    prompt,
    stream,
    format: format ?? undefined,
    system: system ?? undefined,
    options: { temperature },
  };

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < OLLAMA_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(t);

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Ollama ${res.status}: ${text.slice(0, 200)}`);
      }

      if (stream) {
        const body = res.body;
        if (!body) throw new Error("No body");
        const reader = body.getReader();
        const chunks: string[] = [];
        const decoder = new TextDecoder();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter(Boolean);
          for (const line of lines) {
            try {
              const obj = JSON.parse(line) as { response?: string };
              if (obj.response) chunks.push(obj.response);
            } catch {
              // ignore parse errors on partial lines
            }
          }
        }
        return chunks.join("");
      }

      const data = (await res.json()) as { response?: string };
      return data.response ?? "";
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < OLLAMA_RETRIES - 1) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError ?? new Error("Ollama generate failed");
}
