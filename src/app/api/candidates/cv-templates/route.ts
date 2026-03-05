import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

/** GET /api/candidates/cv-templates — List CV templates (candidate auth for consistency). */
export async function GET() {
  try {
    await requireCandidate();
    const templates = await prisma.cvTemplate.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(templates);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("List CV templates error:", e);
    return NextResponse.json({ error: "Failed to load templates" }, { status: 500 });
  }
}
