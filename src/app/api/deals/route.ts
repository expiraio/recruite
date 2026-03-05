import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";
import { z } from "zod";
import { MemberDealAudience, MemberDealStatus } from "@prisma/client";

/**
 * GET /api/deals
 * - audience=candidate|recruiter: active approved deals for that audience.
 * - mine=1: deals submitted by the current user (all statuses); requires auth.
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const audienceParam = url?.searchParams.get("audience");
    const mine = url?.searchParams.get("mine") === "1";

    if (mine) {
      const session = await requireUser();
      const userId = (session.user as { id?: string }).id;
      if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const deals = await prisma.memberDeal.findMany({
      where: { submittedByUserId: userId } as object,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      });
      return NextResponse.json({
        deals: deals.map((d) => ({
          id: d.id,
          title: d.title,
          partnerName: d.partnerName,
          description: d.description,
          category: d.category,
          audience: d.audience,
          discountLabel: d.discountLabel,
          ctaLabel: d.ctaLabel,
          url: d.url,
          validUntil: d.validUntil?.toISOString() ?? null,
          displayOrder: d.displayOrder,
          active: d.active,
          status: (d as { status?: string }).status,
          createdAt: d.createdAt.toISOString(),
        })),
      });
    }

    const deals = await prisma.memberDeal.findMany({
      where: {
        active: true,
        status: MemberDealStatus.approved,
        ...(audienceParam === "candidate"
          ? { OR: [{ audience: MemberDealAudience.candidate }, { audience: MemberDealAudience.both }] }
          : audienceParam === "recruiter"
            ? { OR: [{ audience: MemberDealAudience.recruiter }, { audience: MemberDealAudience.both }] }
            : {}),
      },
      orderBy: { displayOrder: "asc" },
    });

    return NextResponse.json({ deals });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des deals. Réessayez." }, { status: 500 });
  }
}

const submitSchema = z.object({
  title: z.string().min(1),
  partnerName: z.string().min(1),
  description: z.string(),
  category: z.enum(["formation", "outils", "coaching", "autre"]),
  audience: z.enum(["candidate", "recruiter", "both"]),
  discountLabel: z.string().nullable().optional(),
  ctaLabel: z.string().min(1),
  url: z.string().url(),
  validUntil: z.string().nullable().optional(),
  displayOrder: z.number().int().min(0).optional().default(0),
});

/**
 * POST /api/deals — Submit a deal (any logged-in user). Status = pending until admin approves.
 */
export async function POST(request: Request) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const deal = await prisma.memberDeal.create({
      data: {
        title: data.title,
        partnerName: data.partnerName,
        description: data.description,
        category: data.category,
        audience: data.audience,
        discountLabel: data.discountLabel ?? null,
        ctaLabel: data.ctaLabel,
        url: data.url,
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
        displayOrder: data.displayOrder,
        active: false,
        status: "pending",
        submittedByUserId: userId,
      } as Parameters<typeof prisma.memberDeal.create>[0]["data"],
    });
    return NextResponse.json(deal);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[POST /api/deals]", e);
    return NextResponse.json({ error: "Erreur lors de l'envoi du deal. Réessayez." }, { status: 500 });
  }
}
