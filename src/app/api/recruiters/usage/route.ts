import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const p = await prisma.recruiterProfile.findUnique({
      where: { id: profile.id },
      select: {
        contactsUsedThisMonth: true,
        monthlyContactLimit: true,
        monthResetDate: true,
      },
    });
    if (!p) return NextResponse.json({ error: "Profil recruteur introuvable." }, { status: 404 });
    return NextResponse.json({
      contactsUsedThisMonth: p.contactsUsedThisMonth,
      monthlyContactLimit: p.monthlyContactLimit,
      monthResetDate: p.monthResetDate?.toISOString() ?? null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement de l'usage. Réessayez." }, { status: 500 });
  }
}
