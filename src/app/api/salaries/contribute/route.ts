import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const contributeSchema = z.object({
  jobTitle: z.string().min(1, "Métier requis").max(120),
  location: z.string().min(1, "Ville requise").max(100),
  seniority: z.enum(["junior", "entry", "associate", "mid_senior", "director", "executive"]),
  salaryMin: z.number().int().min(20).max(500),
  salaryMax: z.number().int().min(20).max(500),
});

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000;

/**
 * POST /api/salaries/contribute
 * Public, anonymous. Add a salary contribution (Salary Truth). Rate limited by IP.
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const { allowed, resetAt } = checkRateLimit(ip, RATE_LIMIT, RATE_WINDOW_MS);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de contributions. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = contributeSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { jobTitle, location, seniority, salaryMin, salaryMax } = parsed.data;
    if (salaryMin > salaryMax) {
      return NextResponse.json({ error: "Le min ne peut pas dépasser le max" }, { status: 400 });
    }

    await prisma.salaryContribution.create({
      data: {
        jobTitle: jobTitle.trim(),
        location: location.trim(),
        seniority,
        salaryMin,
        salaryMax,
      },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Salary contribute error:", e);
    return NextResponse.json({ error: "Envoi impossible" }, { status: 500 });
  }
}
