import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim()?.toLowerCase();
  if (!email) {
    return Response.json({ locked: false });
  }
  const attempt = await prisma.loginAttempt.findUnique({
    where: { email },
  });
  if (!attempt) {
    return Response.json({ locked: false });
  }
  const now = Date.now();
  const elapsed = now - attempt.windowStartAt.getTime();
  if (elapsed >= WINDOW_MS) {
    return Response.json({ locked: false });
  }
  if (attempt.attemptCount < MAX_ATTEMPTS) {
    return Response.json({ locked: false });
  }
  const retryAfterMinutes = Math.ceil((WINDOW_MS - elapsed) / 60000);
  return Response.json({ locked: true, retryAfterMinutes });
}
