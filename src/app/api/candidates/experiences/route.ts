import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { calculateProfileCompleteness } from "@/lib/profile-completeness";

const postSchema = z.object({
  companyName: z.string().min(1).max(255),
  position: z.string().min(1).max(255),
  location: z.string().max(255).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  isCurrent: z.boolean().optional(),
  description: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.experience.findMany({
      where: { candidateId: profile.id },
      orderBy: [{ displayOrder: "asc" }, { isCurrent: "desc" }, { startDate: "desc" }],
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const { startDate, endDate, ...rest } = parsed.data;
    const maxOrder = await prisma.experience.aggregate({
      where: { candidateId: profile.id },
      _max: { displayOrder: true },
    });
    const nextOrder = (maxOrder._max.displayOrder ?? -1) + 1;
    const exp = await prisma.experience.create({
      data: {
        candidateId: profile.id,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        displayOrder: nextOrder,
        ...rest,
      },
    });
    const full = await prisma.candidateProfile.findUnique({
      where: { id: profile.id },
      include: { experiences: true, education: true, skills: true, certifications: true, projects: true, languages: true },
    });
    if (full) {
      const completeness = calculateProfileCompleteness(full);
      await prisma.candidateProfile.update({ where: { id: profile.id }, data: { profileCompleteness: completeness } });
    }
    return NextResponse.json(exp);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
