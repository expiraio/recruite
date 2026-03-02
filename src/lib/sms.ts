/**
 * Send SMS via Twilio REST API.
 * Requires env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER.
 * If any is missing, the function no-ops (does not throw).
 * Returns { ok, error? } so callers can log failures without exposing credentials.
 */

/** Normalize to E.164 (e.g. +33…). Returns empty string if not usable. */
function normalizePhoneForE164(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (digits.startsWith("0") && digits.length === 10) return "+33" + digits.slice(1);
  if (digits.startsWith("33") && digits.length === 11) return "+" + digits;
  if (/^\d{10,15}$/.test(digits)) return "+" + digits;
  return "";
}

export async function sendSms(to: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!accountSid || !authToken || !fromNumber) {
    return { ok: false, error: "SMS non configuré (Twilio)" };
  }

  const normalizedTo = normalizePhoneForE164(to.trim());
  if (!normalizedTo || normalizedTo.length < 11 || !normalizedTo.startsWith("+")) {
    return { ok: false, error: "Numéro invalide" };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const form = new URLSearchParams({
    To: normalizedTo,
    From: fromNumber,
    Body: body.slice(0, 1600),
  });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = typeof data.message === "string" ? data.message : "Échec envoi SMS";
      return { ok: false, error: msg };
    }
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur réseau";
    return { ok: false, error: msg };
  }
}
