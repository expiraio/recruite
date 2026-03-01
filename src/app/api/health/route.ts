import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/health
 * Used by load balancers and orchestrators for liveness/readiness.
 * Returns 200 when the app is up; optionally checks DB (use ?db=1 for readiness).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const checkDb = searchParams.get("db") === "1";

  if (!checkDb) {
    return NextResponse.json(
      { status: "ok", timestamp: new Date().toISOString() },
      { status: 200 }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { status: "ok", database: "connected", timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (e) {
    return NextResponse.json(
      { status: "error", database: "disconnected", message: "Database check failed" },
      { status: 503 }
    );
  }
}
