import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  jobBoardId: z.string().min(1),
  status: z.enum(["not_published", "published"]).optional(),
  postedAt: z.string().optional(),
  costCents: z.number().int().min(0).optional().nullable(),
  externalId: z.string().max(200).optional().nullable(),
  note: z.string().max(2000).optional().nullable(),
});

/**
 * GET /api/recruiters/job-offers/[id]/job-postings
 * Returns all job boards and for each the posting for this offer (if any).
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

    const [boards, postings] = await Promise.all([
      prisma.jobBoard.findMany({ orderBy: { displayOrder: "asc" } }),
      prisma.jobPosting.findMany({
        where: { jobOfferId },
        include: { jobBoard: { select: { id: true, name: true, slug: true } } },
      }),
    ]);

    const postingByBoard = Object.fromEntries(postings.map((p) => [p.jobBoardId, p]));

    const result = boards.map((board) => ({
      board: { id: board.id, name: board.name, slug: board.slug, urlTemplate: board.urlTemplate },
      posting: postingByBoard[board.id]
        ? {
            id: postingByBoard[board.id].id,
            status: postingByBoard[board.id].status,
            postedAt: postingByBoard[board.id].postedAt?.toISOString() ?? null,
            costCents: postingByBoard[board.id].costCents,
            externalId: postingByBoard[board.id].externalId,
            note: postingByBoard[board.id].note,
          }
        : null,
    }));

    return NextResponse.json({ boardsWithPostings: result });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers/[id]/job-postings
 * Create or update a job posting for this offer and board.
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
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }

    const board = await prisma.jobBoard.findUnique({
      where: { id: parsed.data.jobBoardId },
    });
    if (!board) return NextResponse.json({ error: "Board not found" }, { status: 404 });

    const postedAt =
      parsed.data.postedAt != null
        ? new Date(parsed.data.postedAt)
        : parsed.data.status === "published"
          ? new Date()
          : undefined;

    const posting = await prisma.jobPosting.upsert({
      where: {
        jobOfferId_jobBoardId: { jobOfferId, jobBoardId: parsed.data.jobBoardId },
      },
      create: {
        jobOfferId,
        jobBoardId: parsed.data.jobBoardId,
        status: parsed.data.status ?? "not_published",
        postedAt: postedAt ?? undefined,
        costCents: parsed.data.costCents ?? undefined,
        externalId: parsed.data.externalId ?? undefined,
        note: parsed.data.note ?? undefined,
      },
      update: {
        ...(parsed.data.status != null && { status: parsed.data.status }),
        ...(parsed.data.postedAt != null && { postedAt: new Date(parsed.data.postedAt) }),
        ...(parsed.data.costCents !== undefined && { costCents: parsed.data.costCents }),
        ...(parsed.data.externalId !== undefined && { externalId: parsed.data.externalId }),
        ...(parsed.data.note !== undefined && { note: parsed.data.note }),
        ...(parsed.data.status === "published" && postedAt && { postedAt }),
      },
      include: { jobBoard: { select: { id: true, name: true, slug: true } } },
    });

    return NextResponse.json(posting);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
