import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCandidateIdsForFilters } from "@/lib/recruiter-search";
import { sendEmail } from "@/lib/email";

const CRON_SECRET = process.env.CRON_SECRET;
const ALERT_LIMIT = 200;
const BASE_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const now = new Date();
    const dailyCutoff = new Date(now);
    dailyCutoff.setDate(dailyCutoff.getDate() - 1);
    dailyCutoff.setHours(0, 0, 0, 0);
    const weeklyCutoff = new Date(now);
    weeklyCutoff.setDate(weeklyCutoff.getDate() - 7);
    weeklyCutoff.setHours(0, 0, 0, 0);

    const savedSearches = await prisma.savedSearch.findMany({
      where: {
        alertEnabled: true,
        alertFrequency: { in: ["daily", "weekly"] },
        OR: [
          { lastAlertAt: null },
          { lastAlertAt: { lt: dailyCutoff }, alertFrequency: "daily" },
          { lastAlertAt: { lt: weeklyCutoff }, alertFrequency: "weekly" },
        ],
      },
      include: {
        recruiter: { include: { user: { select: { email: true } } } },
      },
    });

    let sent = 0;
    for (const saved of savedSearches) {
      const filters = (saved.filters ?? {}) as Record<string, unknown>;
      const candidateIds = await getCandidateIdsForFilters(filters, ALERT_LIMIT);
      const raw = saved.lastAlertCandidateIds;
      const previousIds = Array.isArray(raw) ? (raw as string[]) : [];
      const previousSet = new Set(previousIds);
      const newIds = candidateIds.filter((id) => !previousSet.has(id));

      const email = saved.recruiter?.user?.email;
      if (email && newIds.length > 0) {
        const searchUrl = `${BASE_URL}/dashboard/search?${new URLSearchParams(
          Object.entries(filters).filter(([, v]) => v != null && v !== "") as [string, string][]
        ).toString()}`;
        await sendEmail({
          to: email,
          subject: `CVthèque : ${newIds.length} nouveau(x) profil(s) pour « ${saved.name } »`,
          html: `
            <p>Votre alerte de recherche « ${saved.name } » a trouvé <strong>${newIds.length}</strong> nouveau(x) candidat(s).</p>
            <p><a href="${searchUrl}">Voir les résultats</a></p>
          `,
          text: `Votre alerte « ${saved.name } » : ${newIds.length} nouveau(x) profil(s). Voir : ${searchUrl}`,
        });
        sent++;
      }

      await prisma.savedSearch.update({
        where: { id: saved.id },
        data: {
          lastAlertAt: now,
          lastAlertCandidateIds: candidateIds,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      processed: savedSearches.length,
      emailsSent: sent,
    });
  } catch (e) {
    console.error("Search alerts cron error:", e);
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
