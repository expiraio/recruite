import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CRON_SECRET = process.env.CRON_SECRET;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

/**
 * Find candidates who withdrew consent and whose dataRetentionUntil is in the past;
 * soft-delete the user (set deletedAt) so data is no longer accessible.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const profiles = await prisma.candidateProfile.findMany({
    where: {
      dataRetentionUntil: { lt: now, not: null },
    },
    select: { userId: true },
  });
  let processed = 0;
  for (const p of profiles) {
    await prisma.user.update({
      where: { id: p.userId },
      data: { deletedAt: now },
    });
    processed++;
  }
  return NextResponse.json({ ok: true, processed });
}
