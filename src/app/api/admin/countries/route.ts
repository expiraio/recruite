import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";
import { z } from "zod";

const createCountrySchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().length(2).toUpperCase(),
});

/** GET /api/admin/countries — list all countries */
export async function GET() {
  try {
    await requireAdmin();
    const list = await prisma.country.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { cities: true } } },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

/** POST /api/admin/countries — create country */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = createCountrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
    }
    const country = await prisma.country.create({
      data: { name: parsed.data.name.trim(), code: parsed.data.code.trim() },
    });
    return NextResponse.json(country);
  } catch (e) {
    if (e instanceof Response) return e;
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return NextResponse.json({ error: "Un pays avec ce nom ou ce code existe déjà." }, { status: 409 });
    }
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
