import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(200),
});

/**
 * GET /api/recruiters/talent-pools
 * List talent pools for the current recruiter.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const pools = await prisma.talentPool.findMany({
      where: { recruiterId: profile.id },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { members: true } } },
    });
    return NextResponse.json(
      pools.map((p) => ({
        id: p.id,
        name: p.name,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        memberCount: p._count.members,
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/talent-pools
 * Create a talent pool. Body: { name }.
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const pool = await prisma.talentPool.create({
      data: { recruiterId: profile.id, name: parsed.data.name.trim() },
    });
    return NextResponse.json({
      id: pool.id,
      name: pool.name,
      createdAt: pool.createdAt.toISOString(),
      updatedAt: pool.updatedAt.toISOString(),
      memberCount: 0,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
