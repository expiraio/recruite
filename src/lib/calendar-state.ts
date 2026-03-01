import { createHmac, timingSafeEqual } from "crypto";
import type { CalendarProvider } from "@prisma/client";

const STATE_TTL_MS = 10 * 60 * 1000; // 10 min

export function signCalendarState(userId: string, provider: CalendarProvider): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET required");
  const payload = JSON.stringify({ userId, provider, t: Date.now() });
  const b64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(b64).digest("hex");
  return `${b64}.${sig}`;
}

export function verifyCalendarState(state: string): { userId: string; provider: CalendarProvider } | null {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  const i = state.lastIndexOf(".");
  if (i <= 0) return null;
  const b64 = state.slice(0, i);
  const sig = state.slice(i + 1);
  const expected = createHmac("sha256", secret).update(b64).digest("hex");
  const sigBuf = Buffer.from(sig, "hex");
  const expBuf = Buffer.from(expected, "hex");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf))
    return null;
  let payload: { userId?: string; provider?: string; t?: number };
  try {
    payload = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload.userId || (payload.provider !== "google" && payload.provider !== "outlook") || typeof payload.t !== "number") return null;
  if (Date.now() - payload.t > STATE_TTL_MS) return null;
  return { userId: payload.userId, provider: payload.provider as CalendarProvider };
}
