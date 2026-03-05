import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const postSchema = z.object({
  name: z.string().min(1).max(255),
  role: z.string().max(120).nullable().optional(),
  company: z.string().max(255).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  relationship: z.string().max(80).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

export async function GET() {
  try {
    const { profile } = await requireCandidate();
    const list = await prisma.candidateReference.findMany({
      where: { candidateId: profile.id },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des références. Réessayez." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs." }, { status: 400 });
    const ref = await prisma.candidateReference.create({
      data: {
        candidateId: profile.id,
        name: parsed.data.name.trim(),
        role: parsed.data.role?.trim() || null,
        company: parsed.data.company?.trim() || null,
        email: parsed.data.email?.trim() || null,
        phone: parsed.data.phone?.trim() || null,
        relationship: parsed.data.relationship?.trim() || null,
        displayOrder: parsed.data.displayOrder ?? 0,
      },
    });
    return NextResponse.json(ref);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
