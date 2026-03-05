import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  filters: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(request: Request, { params }: Params) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const saved = await prisma.savedSearch.findFirst({
      where: { id, recruiterId: profile.id },
    });
    if (!saved) return NextResponse.json({ error: "Recherche sauvegardée introuvable." }, { status: 404 });
    return NextResponse.json(saved);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    }
    const payload = parsed.data as { name?: string; filters?: object; alertEnabled?: boolean; alertFrequency?: string | null };
    const data: { name?: string; filters?: object; alertEnabled?: boolean; alertFrequency?: string | null } = {};
    if (payload.name != null) data.name = payload.name.trim();
    if (payload.filters != null) data.filters = payload.filters as object;
    if (payload.alertEnabled !== undefined) data.alertEnabled = payload.alertEnabled;
    if (payload.alertFrequency !== undefined) data.alertFrequency = payload.alertFrequency;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No updates" }, { status: 400 });
    }
    const updated = await prisma.savedSearch.updateMany({
      where: { id, recruiterId: profile.id },
      data,
    });
    if (updated.count === 0) return NextResponse.json({ error: "Recherche sauvegardée introuvable." }, { status: 404 });
    const saved = await prisma.savedSearch.findFirst({
      where: { id, recruiterId: profile.id },
    });
    return NextResponse.json(saved);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const { profile } = await requireRecruiter();
    const { id } = await params;
    await prisma.savedSearch.deleteMany({
      where: { id, recruiterId: profile.id },
    });
    return NextResponse.json({ message: "Deleted" });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
