import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

const STALE_DAYS = 5;
const FUNNEL_STAGES = ["viewed", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
const FUNNEL_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionnés",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauchés",
  rejected: "Refusés",
};

function csvCell(value: string | number): string {
  const s = String(value);
  if (/[;\n"]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function csvRow(cells: (string | number)[]): string {
  return cells.map(csvCell).join(";");
}

/**
 * GET /api/recruiters/recruitment-stats/export
 * Export recruitment stats as CSV (COMEX report). Query: days=30 (default), scope=me|company (default me).
 */
export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireRecruiter();

    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get("days");
    const days = daysParam ? Math.min(365, Math.max(1, parseInt(daysParam, 10) || 30)) : 30;
    const scope = searchParams.get("scope") === "company" ? "company" : "me";

    let recruiterIds: string[] = [profile.id];
    if (scope === "company" && profile.companyId) {
      const companyRecruiters = await prisma.recruiterProfile.findMany({
        where: { companyId: profile.companyId },
        select: { id: true },
      });
      recruiterIds = companyRecruiters.map((r) => r.id);
    }
    const recruiterWhere = { recruiterId: { in: recruiterIds } };

    const since = new Date();
    since.setDate(since.getDate() - days);

    const now = new Date();
    const staleThreshold = new Date();
    staleThreshold.setDate(staleThreshold.getDate() - STALE_DAYS);

    const [offers, applications, staleCount, bySource, byAgency, referredCountResult, npsAgg, hiredForTth, hiredDetails, totalCostResult] = await Promise.all([
      prisma.jobOffer.findMany({
        where: recruiterWhere,
        select: { id: true, status: true, title: true },
      }),
      prisma.jobApplication.findMany({
        where: { jobOffer: recruiterWhere, createdAt: { gte: since } },
        select: { id: true, status: true, pipelineStage: true, applicationSource: true, createdAt: true },
      }),
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          pipelineStage: { notIn: ["hired", "rejected"] },
          createdAt: { lt: staleThreshold },
        },
      }),
      prisma.jobApplication.groupBy({
        by: ["applicationSource"],
        where: { jobOffer: recruiterWhere, createdAt: { gte: since }, status: "applied" },
        _count: { id: true },
      }),
      prisma.jobApplication.groupBy({
        by: ["agencyId"],
        where: {
          jobOffer: recruiterWhere,
          createdAt: { gte: since },
          status: "applied",
          agencyId: { not: null },
        },
        _count: { id: true },
      }),
      prisma.jobApplication.count({
        where: {
          jobOffer: recruiterWhere,
          status: "applied",
          referredByUserId: { not: null },
          createdAt: { gte: since },
        },
      }),
      prisma.candidateNPS.aggregate({
        where: { application: { jobOffer: recruiterWhere } },
        _avg: { score: true },
        _count: { id: true },
      }),
      prisma.jobApplication.findMany({
        where: { jobOffer: recruiterWhere, pipelineStage: "hired" },
        select: { createdAt: true, hiredAt: true },
      }),
      prisma.jobApplication.findMany({
        where: {
          jobOffer: recruiterWhere,
          pipelineStage: "hired",
          hiredAt: { gte: since },
        },
        select: {
          createdAt: true,
          hiredAt: true,
          jobOffer: { select: { title: true } },
          candidate: { select: { firstName: true, lastName: true } },
        },
        orderBy: { hiredAt: "desc" },
        take: 500,
      }),
      prisma.recruitmentCost.aggregate({
        where: { jobOffer: recruiterWhere, createdAt: { gte: since } },
        _sum: { amountCents: true },
      }),
    ]);

    const referredCount = referredCountResult;

    const postesOuverts = offers.filter((o) => o.status === "published").length;
    const postesFermes = offers.filter((o) => o.status === "closed").length;
    const postesBrouillon = offers.filter((o) => o.status === "draft").length;
    const funnel: Record<string, number> = {};
    FUNNEL_STAGES.forEach((s) => (funnel[s] = 0));
    applications.forEach((a) => {
      const stage =
        a.pipelineStage && FUNNEL_STAGES.includes(a.pipelineStage as (typeof FUNNEL_STAGES)[number])
          ? a.pipelineStage
          : "viewed";
      funnel[stage] = (funnel[stage] ?? 0) + 1;
    });
    const volumeBySource = bySource
      .map((x) => ({ source: x.applicationSource ?? "direct", count: x._count.id }))
      .sort((a, b) => b.count - a.count);

    let volumeByAgency: { agencyName: string; count: number }[] = [];
    if (byAgency.length > 0) {
      const agencyIds = byAgency.map((x) => x.agencyId!).filter(Boolean);
      const agencies = await prisma.agency.findMany({
        where: { id: { in: agencyIds } },
        select: { id: true, name: true },
      });
      const nameById = Object.fromEntries(agencies.map((a) => [a.id, a.name]));
      volumeByAgency = byAgency
        .map((x) => ({ agencyName: nameById[x.agencyId!] ?? "Agence", count: x._count.id }))
        .sort((a, b) => b.count - a.count);
    }

    const appliedCount = applications.filter((a) => a.status === "applied").length;
    let timeToHireDaysAvg: number | null = null;
    if (hiredForTth.length > 0) {
      const totalDays = hiredForTth.reduce(
        (sum, a) =>
          sum +
          (a.hiredAt
            ? (a.hiredAt.getTime() - a.createdAt.getTime()) / (24 * 60 * 60 * 1000)
            : 0),
        0
      );
      timeToHireDaysAvg = Math.round((totalDays / hiredForTth.length) * 10) / 10;
    }
    const npsAvg =
      npsAgg._count.id > 0 && npsAgg._avg.score != null
        ? Math.round(npsAgg._avg.score * 10) / 10
        : null;
    const totalCostCents = totalCostResult._sum.amountCents ?? 0;
    const costPerHireCents = hiredForTth.length > 0 && totalCostCents > 0 ? Math.round(totalCostCents / hiredForTth.length) : null;

    const rows: string[] = [];
    rows.push("Rapport recrutement COMEX");
    rows.push(csvRow(["Période (jours)", days]));
    rows.push("");
    rows.push(csvRow(["Indicateur", "Valeur"]));
    rows.push(csvRow(["Postes ouverts", postesOuverts]));
    rows.push(csvRow(["Postes fermés", postesFermes]));
    rows.push(csvRow(["Postes brouillon", postesBrouillon]));
    rows.push(csvRow(["Total candidatures (période)", applications.length]));
    rows.push(csvRow(["Candidatures postulées", appliedCount]));
    rows.push(csvRow(["Candidats en attente (> " + STALE_DAYS + " j)", staleCount]));
    rows.push(csvRow(["Time-to-hire moyen (jours)", timeToHireDaysAvg ?? ""]));
    rows.push(csvRow(["Nombre embauches (total)", hiredForTth.length]));
    rows.push(csvRow(["NPS moyen", npsAvg ?? ""]));
    rows.push(csvRow(["Réponses NPS", npsAgg._count.id]));
    rows.push(csvRow(["Coût total période (€)", (totalCostCents / 100).toFixed(2)]));
    rows.push(csvRow(["Coût par recrutement (€)", costPerHireCents != null ? (costPerHireCents / 100).toFixed(2) : ""]));
    rows.push("");
    rows.push(csvRow(["Funnel", "Count"]));
    FUNNEL_STAGES.forEach((s) => {
      rows.push(csvRow([FUNNEL_LABELS[s] ?? s, funnel[s] ?? 0]));
    });
    rows.push("");
    rows.push(csvRow(["Source", "Candidatures"]));
    rows.push(csvRow(["Cooptation", referredCount]));
    volumeBySource.forEach((v) =>
      rows.push(csvRow([v.source === "direct" ? "Direct / Non renseigné" : v.source, v.count]))
    );
    if (volumeByAgency.length > 0) {
      rows.push("");
      rows.push(csvRow(["Agence", "Candidatures"]));
      volumeByAgency.forEach((v) => rows.push(csvRow([v.agencyName, v.count])));
    }
    rows.push("Embauchés (détail période)");
    rows.push(csvRow(["Poste", "Candidat", "Date candidature", "Date embauche"]));
    hiredDetails.forEach((h) => {
      const hireDate = h.hiredAt ?? h.createdAt;
      rows.push(
        csvRow([
          h.jobOffer.title,
          `${h.candidate.firstName} ${h.candidate.lastName}`.trim(),
          h.createdAt.toISOString().slice(0, 10),
          hireDate.toISOString().slice(0, 10),
        ])
      );
    });

    const csv = "\uFEFF" + rows.join("\r\n"); // BOM for Excel UTF-8
    const filename = `recruitment-comex-${since.toISOString().slice(0, 10)}-${now.toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'export. Réessayez." }, { status: 500 });
  }
}
