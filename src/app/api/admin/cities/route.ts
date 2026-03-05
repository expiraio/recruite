import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";
import { z } from "zod";

const createCitySchema = z.object({
  name: z.string().min(1).max(200),
  countryId: z.string().cuid(),
  adminRegion: z.string().max(200).optional(),
});

/** GET /api/admin/cities — list cities, optional ?countryId= */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = request.url ? new URL(request.url) : null;
    const countryId = url?.searchParams.get("countryId") ?? null;
    const list = await prisma.city.findMany({
      where: countryId ? { countryId } : undefined,
      orderBy: [{ country: { name: "asc" } }, { name: "asc" }],
      include: { country: { select: { id: true, name: true, code: true } } },
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

/** POST /api/admin/cities — create city */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = createCitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
    }
    const city = await prisma.city.create({
      data: {
        name: parsed.data.name.trim(),
        countryId: parsed.data.countryId,
        adminRegion: parsed.data.adminRegion?.trim() || null,
      },
      include: { country: { select: { id: true, name: true, code: true } } },
    });
    return NextResponse.json(city);
  } catch (e) {
    if (e instanceof Response) return e;
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return NextResponse.json({ error: "Cette ville existe déjà pour ce pays." }, { status: 409 });
    }
    if (e && typeof e === "object" && "code" in e && e.code === "P2003") {
      return NextResponse.json({ error: "Pays introuvable." }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
