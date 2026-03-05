import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET: list all languages (id, name) for filters e.g. recruiter search.
 */
export async function GET() {
  try {
    const languages = await prisma.language.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(languages);
  } catch (e) {
    console.error("Languages list error:", e);
    return NextResponse.json({ error: "Erreur lors du chargement des langues. Réessayez." }, { status: 500 });
  }
}
