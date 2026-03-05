import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-utils";
import { isValidTimezone } from "@/lib/timezones";

const preferencesSchema = z.object({
  locale: z.string().max(10).optional(),
  timezone: z
    .string()
    .max(50)
    .optional()
    .refine((v) => v === undefined || v === "" || isValidTimezone(v), {
      message: "Fuseau horaire invalide",
    }),
  emailNotifications: z.boolean().optional(),
  newOffersNewsletter: z.enum(["off", "daily", "weekly"]).optional(),
  goals: z
    .object({
      profile_views_month: z.number().int().min(0).optional(),
      profile_views_week: z.number().int().min(0).optional(),
    })
    .optional(),
});

export async function GET() {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    return NextResponse.json(user.preferences ?? {});
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des préférences. Réessayez." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });
    if (!user) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    const current = (user.preferences as Record<string, unknown>) ?? {};
    const next = { ...current, ...parsed.data };
    await prisma.user.update({
      where: { id: userId },
      data: { preferences: next },
    });
    return NextResponse.json(next);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la mise à jour des préférences. Réessayez." }, { status: 500 });
  }
}
