import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const LOGIN_FAILURE_THRESHOLD = 10;
const WINDOW_HOURS = 1;

/**
 * GET /api/cron/check-anomalies
 * Called by cron; creates Alert if e.g. login failures in last hour exceed threshold.
 * Secure with CRON_SECRET.
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const secret = process.env.CRON_SECRET;
    if (secret && authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const since = new Date();
    since.setHours(since.getHours() - WINDOW_HOURS);

    const loginFailures = await prisma.securityAuditLog.count({
      where: {
        action: "login_failure",
        createdAt: { gte: since },
      },
    });

    const created: string[] = [];

    if (loginFailures >= LOGIN_FAILURE_THRESHOLD) {
      const existing = await prisma.alert.findFirst({
        where: {
          type: "login_failures_spike",
          readAt: null,
          createdAt: { gte: since },
        },
      });
      if (!existing) {
        const a = await prisma.alert.create({
          data: {
            type: "login_failures_spike",
            message: `Pic de connexions échouées : ${loginFailures} dans les ${WINDOW_HOURS}h.`,
            details: { count: loginFailures, windowHours: WINDOW_HOURS },
          },
        });
        created.push(a.id);
      }
    }

    return NextResponse.json({ ok: true, alertsCreated: created });
  } catch (e) {
    console.error("Check anomalies error:", e);
    return NextResponse.json({ error: "Erreur lors de la vérification. Réessayez." }, { status: 500 });
  }
}
