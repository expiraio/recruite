import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { geocode } from "@/lib/geocoding";

const BATCH_SIZE = 20;
const DELAY_MS = 1100;

/**
 * POST /api/admin/geocode-backfill
 * Admin only. Geocode up to BATCH_SIZE candidates that have location but no latitude/longitude.
 * Respects Nominatim 1 req/sec. Returns { processed, updated, failed }.
 */
export async function POST() {
  try {
    await requireAdmin();
    const candidates = await prisma.candidateProfile.findMany({
      where: {
        location: { not: null },
        latitude: null,
        longitude: null,
      },
      select: { id: true, location: true },
      take: BATCH_SIZE,
    });
    let updated = 0;
    let failed = 0;
    for (const c of candidates) {
      const loc = c.location?.trim();
      if (!loc) continue;
      await new Promise((r) => setTimeout(r, DELAY_MS));
      const result = await geocode(loc);
      if (result) {
        await prisma.candidateProfile.update({
          where: { id: c.id },
          data: { latitude: result.lat, longitude: result.lon },
        });
        updated++;
      } else {
        failed++;
      }
    }
    return NextResponse.json({
      processed: candidates.length,
      updated,
      failed,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Geocode backfill error:", e);
    return NextResponse.json({ error: "Backfill failed" }, { status: 500 });
  }
}
