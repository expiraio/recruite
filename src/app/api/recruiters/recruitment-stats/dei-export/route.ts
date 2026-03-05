import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

function csvCell(value: string | number): string {
  const s = String(value);
  if (/[;\n"]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function csvRow(cells: (string | number)[]): string {
  return cells.map(csvCell).join(";");
}

const GENDER_LABELS: Record<string, string> = {
  male: "Hommes",
  female: "Femmes",
  non_binary: "Non binaire",
  prefer_not_to_say: "Ne souhaite pas répondre",
  unspecified: "Non renseigné",
};

/**
 * GET /api/recruiters/recruitment-stats/dei-export
 * Export DEI stats as CSV for regulatory reports (BDES, Index égalité professionnelle).
 * Query: days=30 (default), scope=me|company (default me).
 * Returns UTF-8 CSV with semicolon separator and BOM.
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
    const periodEnd = new Date();

    const deiApplications = await prisma.jobApplication.findMany({
      where: {
        jobOffer: recruiterWhere,
        diversityConsentAt: { not: null },
        createdAt: { gte: since },
      },
      select: { gender: true, pipelineStage: true },
    });

    const genders = ["male", "female", "non_binary", "prefer_not_to_say", "unspecified"] as const;
    const byGender: Record<string, { total: number; hired: number }> = {};
    genders.forEach((g) => (byGender[g] = { total: 0, hired: 0 }));
    deiApplications.forEach((a) => {
      const g =
        a.gender && ["male", "female", "non_binary", "prefer_not_to_say"].includes(a.gender)
          ? a.gender
          : "unspecified";
      byGender[g].total += 1;
      if (a.pipelineStage === "hired") byGender[g].hired += 1;
    });

    const header = [
      "Période (jours)",
      "Début",
      "Fin",
      "Candidatures avec consentement diversité",
      ...genders.flatMap((g) => [`${GENDER_LABELS[g]} (candidatures)`, `${GENDER_LABELS[g]} (embauchés)`]),
    ];
    const row = [
      days,
      since.toISOString().slice(0, 10),
      periodEnd.toISOString().slice(0, 10),
      deiApplications.length,
      ...genders.flatMap((g) => [byGender[g].total, byGender[g].hired]),
    ];

    const csv = "\uFEFF" + csvRow(header) + "\n" + csvRow(row) + "\n";

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="export-dei-${since.toISOString().slice(0, 10)}-${periodEnd.toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Erreur lors de l'export DEI. Réessayez." }, { status: 500 });
  }
}
