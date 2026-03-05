import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  role: z.string().min(1).max(80),
  label: z.string().min(1).max(500),
  displayOrder: z.number().int().optional(),
});

/**
 * GET /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/checklist
 * List onboarding checklist items for the offer letter (letter must exist).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
      include: { onboardingChecklistItems: { orderBy: { displayOrder: "asc" } } },
    });
    if (!letter) return NextResponse.json({ error: "No offer letter" }, { status: 404 });

    return NextResponse.json({
      items: letter.onboardingChecklistItems.map((i) => ({
        id: i.id,
        role: i.role,
        label: i.label,
        done: i.done,
        displayOrder: i.displayOrder,
      })),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/applications/[applicationId]/offer-letter/checklist
 * Add an onboarding checklist item.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; applicationId: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: jobOfferId, applicationId } = await params;

    const offer = await prisma.jobOffer.findFirst({
      where: { id: jobOfferId, recruiterId: profile.id },
    });
    if (!offer) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const letter = await prisma.offerLetter.findFirst({
      where: { applicationId },
    });
    if (!letter) return NextResponse.json({ error: "No offer letter" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });

    const maxOrder = await prisma.onboardingChecklistItem
      .aggregate({
        where: { offerLetterId: letter.id },
        _max: { displayOrder: true },
      })
      .then((r) => r._max.displayOrder ?? -1);

    const item = await prisma.onboardingChecklistItem.create({
      data: {
        offerLetterId: letter.id,
        role: parsed.data.role.trim(),
        label: parsed.data.label.trim(),
        displayOrder: parsed.data.displayOrder ?? maxOrder + 1,
      },
    });

    return NextResponse.json({
      item: {
        id: item.id,
        role: item.role,
        label: item.label,
        done: item.done,
        displayOrder: item.displayOrder,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
