import { NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { generateAndStoreEmbedding } from "@/lib/embedding-service";

/** POST: Generate and store embedding for the current candidate profile. */
export async function POST() {
  try {
    const { profile } = await requireCandidate();
    const result = await generateAndStoreEmbedding(profile.id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error ?? "Embedding generation failed" },
        { status: result.error?.includes("not enabled") ? 503 : 500 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Embedding generate error:", e);
    return NextResponse.json({ error: "Failed to generate embedding" }, { status: 500 });
  }
}
