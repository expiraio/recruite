import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { generateEmbeddingsBatch } from "@/lib/embedding-service";

/**
 * POST: Batch-generate embeddings (admin only).
 * Body: { limit?: number, onlyMissing?: boolean, forceModel?: string }
 * - limit: max profiles to process (default 50)
 * - onlyMissing: only profiles with no embedding (default true)
 * - forceModel: if set, re-embed profiles whose embedding_model !== forceModel
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const limit = typeof body.limit === "number" && body.limit > 0 ? Math.min(body.limit, 200) : 50;
    const onlyMissing = body.onlyMissing !== false;
    const forceModel = typeof body.forceModel === "string" ? body.forceModel.trim() || undefined : undefined;

    const result = await generateEmbeddingsBatch({ limit, onlyMissing, forceModel });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Admin embeddings batch error:", e);
    return NextResponse.json({ error: "Batch failed" }, { status: 500 });
  }
}
