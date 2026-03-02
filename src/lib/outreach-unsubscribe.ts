import { createHmac } from "crypto";

const SECRET = process.env.OUTREACH_UNSUBSCRIBE_SECRET ?? process.env.CRON_SECRET ?? "outreach-unsubscribe-fallback";

function base64UrlEncode(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Buffer | null {
  try {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
    return Buffer.from(b64 + pad, "base64");
  } catch {
    return null;
  }
}

/**
 * Create a signed token for outreach unsubscribe link.
 * Payload is recipientId; verifier can ensure it wasn't tampered.
 */
export function createUnsubscribeToken(recipientId: string): string {
  const payload = base64UrlEncode(Buffer.from(recipientId, "utf8"));
  const sig = createHmac("sha256", SECRET).update(recipientId).digest();
  const signature = base64UrlEncode(sig);
  return `${payload}.${signature}`;
}

/**
 * Verify token and return recipientId if valid.
 */
export function verifyUnsubscribeToken(token: string): string | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const signatureB64 = token.slice(dot + 1);
  const payloadBuf = base64UrlDecode(payloadB64);
  const signatureBuf = base64UrlDecode(signatureB64);
  if (!payloadBuf || !signatureBuf) return null;
  const recipientId = payloadBuf.toString("utf8");
  const expected = createHmac("sha256", SECRET).update(recipientId).digest();
  const expectedB64 = base64UrlEncode(expected);
  if (signatureB64 !== expectedB64) return null;
  return recipientId;
}
