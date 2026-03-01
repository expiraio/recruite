import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Resets contactsUsedThisMonth to 0 for all recruiter profiles.
 * Call this from a cron job on the 1st of each month (e.g. Vercel Cron, or external cron).
 * Secured by CRON_SECRET: send header "Authorization: Bearer <CRON_SECRET>" or "x-cron-secret: <CRON_SECRET>".
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "CRON_SECRET not configured" },
        { status: 500 }
      );
    }
    const authHeader = request.headers.get("authorization");
    const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    const headerSecret = request.headers.get("x-cron-secret");
    const provided = bearer ?? headerSecret;
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await prisma.recruiterProfile.updateMany({
      data: { contactsUsedThisMonth: 0 },
    });

    return NextResponse.json({
      ok: true,
      reset: result.count,
      message: `Reset contacts for ${result.count} recruiter(s).`,
    });
  } catch (e) {
    console.error("Reset monthly contacts error:", e);
    return NextResponse.json(
      { error: "Failed to reset monthly contacts" },
      { status: 500 }
    );
  }
}
