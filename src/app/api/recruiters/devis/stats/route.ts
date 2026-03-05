import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

/**
 * GET /api/recruiters/devis/stats
 * Returns aggregate stats for the recruiter's devis.
 */
export async function GET() {
  try {
    const { profile } = await requireRecruiter();
    const [list, acceptedSum, expiringSoon] = await Promise.all([
      prisma.devis.findMany({
        where: { recruiterId: profile.id },
        select: { status: true, createdAt: true, sentAt: true, acceptedAt: true, rejectedAt: true },
      }),
      prisma.devis.aggregate({
        where: { recruiterId: profile.id, status: "accepted" },
        _sum: { totalCents: true },
        _count: true,
      }),
      prisma.devis.count({
        where: {
          recruiterId: profile.id,
          status: { in: ["draft", "sent"] },
          validUntil: {
            gte: new Date(),
            lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    const byStatus: Record<string, number> = {};
    list.forEach((d) => {
      byStatus[d.status] = (byStatus[d.status] || 0) + 1;
    });

    const total = list.length;
    const acceptedCount = byStatus.accepted || 0;
    const withResponse = list.filter((d) => d.sentAt && (d.acceptedAt || d.status === "rejected" || d.status === "expired")).length;
    const acceptanceRate = total > 0 ? Math.round((acceptedCount / total) * 100) : 0;

    // Délai moyen de réponse (jours) : envoyé → accepté ou refusé
    const responseDaysList = list
      .filter((d) => d.sentAt && (d.acceptedAt || d.rejectedAt))
      .map((d) => {
        const sent = d.sentAt!;
        const end = d.acceptedAt || d.rejectedAt!;
        return Math.round((end.getTime() - sent.getTime()) / (24 * 60 * 60 * 1000));
      });
    const averageResponseDays =
      responseDaysList.length > 0
        ? Math.round(responseDaysList.reduce((a, b) => a + b, 0) / responseDaysList.length)
        : null;

    // Évolution mensuelle (12 derniers mois) : nombre de devis créés par mois
    const now = new Date();
    const byMonth: { month: string; count: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const count = list.filter((x) => {
        const c = new Date(x.createdAt);
        return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
      }).length;
      byMonth.push({
        month: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
        count,
      });
    }

    return NextResponse.json({
      byStatus,
      total,
      acceptedCount,
      totalAcceptedCents: acceptedSum._sum.totalCents ?? 0,
      acceptanceRate,
      expiringSoonCount: expiringSoon,
      averageResponseDays,
      byMonth,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: "Erreur lors du calcul des statistiques." },
      { status: 500 }
    );
  }
}
