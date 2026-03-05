import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  candidateId: z.string().min(1),
  candidateIds: z.array(z.string().min(1)).optional(),
});

/**
 * GET /api/recruiters/talent-pools/[id]/members
 * List members of the pool (candidate id, name, addedAt).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: poolId } = await params;
    const pool = await prisma.talentPool.findFirst({
      where: { id: poolId, recruiterId: profile.id },
    });
    if (!pool) return NextResponse.json({ error: "Vivier introuvable." }, { status: 404 });
    const members = await prisma.talentPoolMember.findMany({
      where: { poolId },
      orderBy: { addedAt: "desc" },
      include: {
        candidate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            currentTitle: true,
          },
        },
      },
    });
    return NextResponse.json(
      members.map((m) => ({
        id: m.id,
        candidateId: m.candidateId,
        addedAt: m.addedAt.toISOString(),
        candidate: {
          id: m.candidate.id,
          firstName: m.candidate.firstName,
          lastName: m.candidate.lastName,
          currentTitle: m.candidate.currentTitle,
        },
      }))
    );
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/talent-pools/[id]/members
 * Add candidate(s) to the pool. Body: { candidateId } or { candidateIds: string[] }.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: poolId } = await params;
    const pool = await prisma.talentPool.findFirst({
      where: { id: poolId, recruiterId: profile.id },
    });
    if (!pool) return NextResponse.json({ error: "Vivier introuvable." }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const ids = parsed.data.candidateIds ?? (parsed.data.candidateId ? [parsed.data.candidateId] : []);
    if (ids.length === 0) {
      return NextResponse.json({ error: "candidateId or candidateIds required" }, { status: 400 });
    }
    const created: { id: string; candidateId: string; addedAt: string }[] = [];
    for (const candidateId of ids) {
      const candidate = await prisma.candidateProfile.findUnique({
        where: { id: candidateId, status: "active" },
      });
      if (!candidate) continue;
      const existing = await prisma.talentPoolMember.findUnique({
        where: { poolId_candidateId: { poolId, candidateId } },
      });
      if (existing) continue;
      const m = await prisma.talentPoolMember.create({
        data: { poolId, candidateId },
      });
      created.push({
        id: m.id,
        candidateId: m.candidateId,
        addedAt: m.addedAt.toISOString(),
      });
    }
    return NextResponse.json({ added: created.length, members: created });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
