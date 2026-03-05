import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";
import { isValidTimezone } from "@/lib/timezones";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1),
  city: z.string().max(120).optional(),
  location: z.string().max(255).optional(),
  employmentType: z.string().max(50).optional(),
  seniority: z.string().max(50).optional(),
  workMode: z.enum(["remote", "hybrid", "onsite", "flexible"]).optional(),
  skillsKeywords: z.string().max(2000).optional(),
  salaryMin: z.number().int().min(0).optional(),
  salaryMax: z.number().int().min(0).optional(),
  benefits: z.string().max(2000).optional(),
  workStyle: z.enum(["solo", "team", "balanced"]).nullable().optional(),
  workEnvironment: z.enum(["startup", "structured", "balanced"]).nullable().optional(),
  autonomyNeed: z.enum(["high", "low", "balanced"]).nullable().optional(),
  workPace: z.enum(["deep", "fast", "balanced"]).nullable().optional(),
  scout: z.boolean().optional(),
});

/**
 * GET /api/recruiters/job-offers
 * List job offers for the current recruiter. Query: scope=me|company (default me; company = all offers from recruiters in same company).
 */
export async function GET(request: Request) {
  try {
    const { profile } = await requireRecruiter();

    const url = request.url ? new URL(request.url) : null;
    const scope = url?.searchParams.get("scope") === "company" ? "company" : "me";

    let recruiterIds: string[] = [profile.id];
    if (scope === "company" && profile.companyId) {
      const companyRecruiters = await prisma.recruiterProfile.findMany({
        where: { companyId: profile.companyId },
        select: { id: true },
      });
      recruiterIds = companyRecruiters.map((r) => r.id);
    }

    const list = await prisma.jobOffer.findMany({
      where: { recruiterId: { in: recruiterIds } },
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { companyName: true, logoUrl: true } },
        _count: { select: { applications: true } },
      },
    });

    return NextResponse.json(list);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors du chargement des offres. Réessayez." }, { status: 500 });
  }
}

/**
 * POST /api/recruiters/job-offers
 * Create a job offer (draft by default).
 */
export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    const body = await request.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides. Vérifiez les champs requis.", details: parsed.error.flatten() }, { status: 400 });

    const offer = await prisma.jobOffer.create({
      data: {
        recruiterId: profile.id,
        companyId: profile.companyId ?? undefined,
        title: parsed.data.title,
        description: parsed.data.description,
        city: parsed.data.city?.trim() || null,
        location: parsed.data.location ?? null,
        employmentType: parsed.data.employmentType ?? null,
        seniority: parsed.data.seniority ?? null,
        workMode: parsed.data.workMode ?? null,
        timezone: parsed.data.timezone?.trim() || null,
        skillsKeywords: parsed.data.skillsKeywords?.trim() || null,
        salaryMin: parsed.data.salaryMin ?? null,
        salaryMax: parsed.data.salaryMax ?? null,
        benefits: parsed.data.benefits?.trim() || null,
        status: "draft",
        workStyle: parsed.data.workStyle ?? null,
        workEnvironment: parsed.data.workEnvironment ?? null,
        autonomyNeed: parsed.data.autonomyNeed ?? null,
        workPace: parsed.data.workPace ?? null,
        scout: parsed.data.scout ?? false,
      },
    });

    return NextResponse.json(offer);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la création de l'offre. Réessayez." }, { status: 500 });
  }
}
