import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/health
 * Used by load balancers and orchestrators for liveness/readiness.
 * Returns 200 when the app is up; optionally checks DB (use ?db=1 for readiness).
 * No cache so probes always get a fresh response.
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const checkDb = searchParams.get("db") === "1";

  const noStore = { "Cache-Control": "no-store, no-cache, must-revalidate" };

  if (!checkDb) {
    return NextResponse.json(
      { status: "ok", timestamp: new Date().toISOString() },
      { status: 200, headers: noStore }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { status: "ok", database: "connected", timestamp: new Date().toISOString() },
      { status: 200, headers: noStore }
    );
  } catch {
    return NextResponse.json(
      { status: "error", database: "disconnected", message: "Database check failed" },
      { status: 503, headers: noStore }
    );
  }
}
