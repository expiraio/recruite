import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const PIPELINE_STAGES = ["new", "contacted", "interview", "offer", "hired", "rejected"] as const;
const patchSchema = z.object({
  notes: z.string().max(2000).nullable().optional(),
  pipelineStage: z.enum(PIPELINE_STAGES).nullable().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ candidateId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { candidateId } = await params;
    const fav = await prisma.recruiterFavorite.findUnique({
      where: {
        recruiterId_candidateId: { recruiterId: profile.id, candidateId },
      },
      select: { id: true, candidateId: true, notes: true, pipelineStage: true, createdAt: true },
    });
    if (!fav) return NextResponse.json({ error: "Favori introuvable." }, { status: 404 });
    return NextResponse.json(fav);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ candidateId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { candidateId } = await params;
    const candidate = await prisma.candidateProfile.findFirst({
      where: { id: candidateId, status: "active" },
    });
    if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    const fav = await prisma.recruiterFavorite.upsert({
      where: {
        recruiterId_candidateId: { recruiterId: profile.id, candidateId },
      },
      create: { recruiterId: profile.id, candidateId },
      update: {},
      include: { candidate: { select: { id: true, firstName: true, lastName: true, currentTitle: true } } },
    });
    return NextResponse.json(fav);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ candidateId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { candidateId } = await params;
    await prisma.recruiterFavorite.deleteMany({
      where: { recruiterId: profile.id, candidateId },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ candidateId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { candidateId } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const data: { notes?: string | null; pipelineStage?: string | null } = {};
    if (parsed.data.notes !== undefined) data.notes = parsed.data.notes;
    if (parsed.data.pipelineStage !== undefined) data.pipelineStage = parsed.data.pipelineStage;
    const fav = await prisma.recruiterFavorite.updateMany({
      where: { recruiterId: profile.id, candidateId },
      data,
    });
    if (fav.count === 0) return NextResponse.json({ error: "Favori introuvable." }, { status: 404 });
    const updated = await prisma.recruiterFavorite.findFirst({
      where: { recruiterId: profile.id, candidateId },
      include: { candidate: { select: { id: true, firstName: true, lastName: true } } },
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
