import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const bodySchema = z.object({
  order: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const ids = parsed.data.order;
    const existing = await prisma.experience.findMany({
      where: { id: { in: ids }, candidateId: profile.id },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((e) => e.id));
    if (existingIds.size !== ids.length || ids.some((id) => !existingIds.has(id))) {
      return NextResponse.json({ error: "Invalid order or unknown id" }, { status: 400 });
    }
    await Promise.all(
      ids.map((id, index) =>
        prisma.experience.updateMany({
          where: { id, candidateId: profile.id },
          data: { displayOrder: index },
        })
      )
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Reorder failed" }, { status: 500 });
  }
}
