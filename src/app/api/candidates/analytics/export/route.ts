import { NextRequest, NextResponse } from "next/server";
import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

function parseRange(from?: string, to?: string): { start: Date; end: Date } | null {
  if (!from || !to) return null;
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  if (start > end) return null;
  const days = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  if (days > MAX_DAYS) return null;
  return { start, end };
}

function escapeCsvCell(value: string): string {
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * GET /api/candidates/analytics/export?format=csv&from=...&to=...
 * Returns CSV: views over time + companies interested.
 */
export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireCandidate();

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") ?? "csv";
    const from = searchParams.get("from") ?? undefined;
    const to = searchParams.get("to") ?? undefined;

    const range = parseRange(from, to);
    const defaultEnd = new Date();
    const defaultStart = new Date();
    defaultStart.setDate(defaultEnd.getDate() - DEFAULT_DAYS);
    defaultStart.setHours(0, 0, 0, 0);
    defaultEnd.setHours(23, 59, 59, 999);
    const { start, end } = range ?? { start: defaultStart, end: defaultEnd };

    const [views, companiesViews] = await Promise.all([
      prisma.profileView.findMany({
        where: {
          candidateProfileId: profile.id,
          viewedAt: { gte: start, lte: end },
        },
        select: { viewedAt: true },
        orderBy: { viewedAt: "asc" },
      }),
      prisma.profileView.findMany({
        where: {
          candidateProfileId: profile.id,
          companyId: { not: null },
        },
        select: {
          companyId: true,
          viewedAt: true,
          company: { select: { companyName: true } },
        },
      }),
    ]);

    const viewsByDate: Record<string, number> = {};
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      viewsByDate[d.toISOString().slice(0, 10)] = 0;
    }
    for (const v of views) {
      const key = v.viewedAt.toISOString().slice(0, 10);
      if (viewsByDate[key] !== undefined) viewsByDate[key]++;
    }
    const viewsRows = Object.entries(viewsByDate)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, vues: count }));

    const companyMap = new Map<
      string,
      { companyName: string; viewCount: number; lastViewedAt: Date }
    >();
    for (const v of companiesViews) {
      if (!v.companyId || !v.company) continue;
      const existing = companyMap.get(v.companyId);
      if (!existing) {
        companyMap.set(v.companyId, {
          companyName: v.company.companyName,
          viewCount: 1,
          lastViewedAt: v.viewedAt,
        });
      } else {
        existing.viewCount++;
        if (v.viewedAt > existing.lastViewedAt) existing.lastViewedAt = v.viewedAt;
      }
    }
    const companiesRows = Array.from(companyMap.entries()).map(([id, data]) => ({
      companyId: id,
      companyName: data.companyName,
      viewCount: data.viewCount,
      lastViewedAt: data.lastViewedAt.toISOString().slice(0, 10),
    }));

    if (format !== "csv") {
      return NextResponse.json(
        { error: "Unsupported format. Use format=csv" },
        { status: 400 }
      );
    }

    const lines: string[] = [];
    lines.push("Statistiques de profil - CVthèque");
    lines.push(`Période,${start.toISOString().slice(0, 10)},${end.toISOString().slice(0, 10)}`);
    lines.push("");
    lines.push("Vues par jour");
    lines.push("Date,Vues");
    for (const row of viewsRows) {
      lines.push(`${escapeCsvCell(row.date)},${row.vues}`);
    }
    lines.push("");
    lines.push("Entreprises intéressées");
    lines.push("Entreprise,Nombre de vues,Dernière vue");
    for (const row of companiesRows) {
      lines.push(
        `${escapeCsvCell(row.companyName)},${row.viewCount},${escapeCsvCell(row.lastViewedAt)}`
      );
    }

    const csv = lines.join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="analytics-${start.toISOString().slice(0, 10)}-${end.toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (e) {
    if (e && typeof (e as { digest?: string }).digest === "string") throw e;
    console.error("Analytics export error:", e);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
