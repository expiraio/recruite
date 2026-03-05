import { NextResponse } from "next/server";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/languages/suggest?q=...
 * Returns language names matching the query (for autocomplete).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase();
    if (!q || q.length < 1) {
      return NextResponse.json({ names: [] });
    }
    const db = prisma as PrismaClient & { language: { findMany: (args: { where: { name: { contains: string; mode: "insensitive" } }; select: { name: true }; take: number }) => Promise<{ name: string }[]> } };
    const languages = await db.language.findMany({
      where: {
        name: { contains: q, mode: "insensitive" },
      },
      select: { name: true },
      take: 12,
    });
    return NextResponse.json({
      names: languages.map((l: { name: string }) => l.name),
    });
  } catch (e) {
    console.error("Languages suggest error:", e);
    return NextResponse.json({ error: "Erreur lors de la suggestion. Réessayez." }, { status: 500 });
  }
}
