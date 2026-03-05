import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * POST /api/recruiters/job-offers/[id]/duplicate
 * Create a draft copy of the offer (same recruiter). Copies content and config;
 * does not copy applications, job postings, automations, approvals, etc.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireRecruiter();
    const { id: sourceId } = await params;

    const source = await prisma.jobOffer.findFirst({
      where: { id: sourceId, recruiterId: profile.id },
    });
    if (!source) return NextResponse.json({ error: "Offre introuvable." }, { status: 404 });

    const titleSuffix = " (copie)";
    const newTitle =
      (source.title?.trim() ?? "").endsWith(titleSuffix)
        ? source.title
        : (source.title?.trim() ?? "Offre") + titleSuffix;

    const created = await prisma.jobOffer.create({
      data: {
        recruiterId: source.recruiterId,
        companyId: source.companyId,
        title: newTitle,
        description: source.description ?? "",
        city: source.city,
        location: source.location,
        employmentType: source.employmentType,
        seniority: source.seniority,
        workMode: source.workMode,
        skillsKeywords: source.skillsKeywords,
        salaryMin: source.salaryMin,
        salaryMax: source.salaryMax,
        benefits: source.benefits,
        scout: source.scout ?? false,
        workStyle: source.workStyle,
        workEnvironment: source.workEnvironment,
        autonomyNeed: source.autonomyNeed,
        workPace: source.workPace,
        status: "draft",
        screeningQuestions: source.screeningQuestions as object | undefined,
        pipelineStages: source.pipelineStages as object | undefined,
        anonymousUntilStage: source.anonymousUntilStage,
        schedulingLinkUrl: source.schedulingLinkUrl,
      },
      include: {
        company: { select: { companyName: true, logoUrl: true } },
        _count: { select: { applications: true } },
      },
    });

    return NextResponse.json(created);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de la duplication de l'offre. Réessayez." }, { status: 500 });
  }
}
