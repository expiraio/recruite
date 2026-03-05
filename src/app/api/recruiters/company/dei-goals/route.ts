import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const postSchema = z.object({
  dimension: z.enum(["gender"]),
  dimensionValue: z.string().min(1).max(64),
  targetPercentage: z.number().int().min(0).max(100),
  deadline: z
    .union([
      z.string().datetime({ message: "Date invalide" }),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD"),
    ])
    .nullable()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
});

/**
 * GET /api/recruiters/company/dei-goals
 * List DEI goals for the current recruiter's company.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ goals: [] });
    }
    const goals = await prisma.dEIGoal.findMany({
      where: { companyId: profile.companyId },
      orderBy: [{ dimension: "asc" }, { dimensionValue: "asc" }],
    });
    return NextResponse.json({ goals });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/company/dei-goals
 * Create a DEI goal for the company.
 */
export async function POST(request: NextRequest) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides. Vérifiez les champs.", details: parsed.error.flatten() }, { status: 400 });
    }
    const company = await prisma.recruiterCompany.findFirst({
      where: { id: profile.companyId },
    });
    if (!company) return NextResponse.json({ error: "Entreprise introuvable" }, { status: 404 });

    const goal = await prisma.dEIGoal.create({
      data: {
        companyId: profile.companyId,
        dimension: parsed.data.dimension,
        dimensionValue: parsed.data.dimensionValue,
        targetPercentage: parsed.data.targetPercentage,
        deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : null,
      },
    });
    return NextResponse.json(goal);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'opération. Réessayez." }, { status: 500 });
  }
}
