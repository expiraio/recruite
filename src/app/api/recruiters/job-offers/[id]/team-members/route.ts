import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1, "Nom requis").max(120),
  role: z.string().min(1, "Rôle requis").max(120),
  bio: z.string().max(1000).optional(),
  photoUrl: z.string().url().optional().or(z.literal("")),
  isManager: z.boolean().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/team-members
 * List team members for an offer (recruiter's offer only).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const members = await prisma.teamMember.findMany({
      where: { jobOfferId },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json({ teamMembers: members });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/team-members
 * Add a team member (recruiter's offer only).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const count = await prisma.teamMember.count({ where: { jobOfferId } });
    const member = await prisma.teamMember.create({
      data: {
        jobOfferId,
        name: parsed.data.name.trim(),
        role: parsed.data.role.trim(),
        bio: parsed.data.bio?.trim() || null,
        photoUrl: parsed.data.photoUrl?.trim() || null,
        isManager: parsed.data.isManager ?? false,
        displayOrder: count,
      },
    });
    return NextResponse.json(member);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
