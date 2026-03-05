import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/** GET /api/admin/deals — List all member deals (admin). */
export async function GET() {
  try {
    await requireAdmin();
    const deals = await prisma.memberDeal.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: {
        submittedBy: { select: { id: true, email: true } },
      },
    });
    return NextResponse.json({ deals });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Impossible de charger les deals. Réessayez." }, { status: 500 });
  }
}

const createSchema = z.object({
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
  active: z.boolean().optional().default(true),
});

/** POST /api/admin/deals — Create a member deal (admin). */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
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
        active: data.active,
        status: "approved",
      },
    });
    return NextResponse.json(deal);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création du deal. Réessayez." }, { status: 500 });
  }
}
