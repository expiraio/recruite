import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/** GET /api/admin/affiliates — List all affiliates (admin). */
export async function GET() {
  try {
    await requireAdmin();
    const affiliates = await prisma.affiliate.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { referredUsers: true } },
      },
    });
    const list = affiliates.map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      email: a.email,
      status: a.status,
      notes: a.notes,
      commissionRateCents: a.commissionRateCents,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      signupsCount: a._count.referredUsers,
    }));
    return NextResponse.json({ affiliates: list });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Impossible de charger les affiliés." }, { status: 500 });
  }
}

const createSchema = z.object({
  code: z.string().min(1, "Code requis").max(64).regex(/^[a-zA-Z0-9_-]+$/, "Code: lettres, chiffres, _ et - uniquement"),
  name: z.string().min(1, "Nom requis").max(255),
  email: z.string().email().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  notes: z.string().max(2000).optional(),
  commissionRateCents: z.number().int().min(0).optional().nullable(),
});

/** POST /api/admin/affiliates — Create an affiliate (admin). */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse({
      ...body,
      email: body.email?.trim() || undefined,
      notes: body.notes?.trim() || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { code, name, email, status, notes, commissionRateCents } = parsed.data;
    const existing = await prisma.affiliate.findUnique({ where: { code: code.trim() } });
    if (existing) {
      return NextResponse.json({ error: "Un affilié avec ce code existe déjà." }, { status: 409 });
    }
    const affiliate = await prisma.affiliate.create({
      data: {
        code: code.trim(),
        name: name.trim(),
        email: email?.trim() || null,
        status,
        notes: notes || null,
        commissionRateCents: commissionRateCents ?? null,
      },
    });
    return NextResponse.json(affiliate);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création de l'affilié." }, { status: 500 });
  }
}
