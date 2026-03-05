import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  filters: z.record(z.string(), z.unknown()),
});

export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const list = await prisma.savedSearch.findMany({
      where: { recruiterId: profile.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const saved = await prisma.savedSearch.create({
      data: {
        recruiterId: profile.id,
        name: parsed.data.name.trim(),
        filters: parsed.data.filters as object,
      },
    });
    return NextResponse.json(saved);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
