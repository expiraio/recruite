/**
 * Send WhatsApp message via Twilio REST API (Messages resource).
 * Requires env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM (e.g. whatsapp:+14155238886 or +14155238886).
 * If any is missing, the function no-ops (does not throw).
 * Returns { ok, error? } so callers can log failures without exposing credentials.
 */

function normalizePhoneForE164(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (digits.startsWith("0") && digits.length === 10) return "+33" + digits.slice(1);
  if (digits.startsWith("33") && digits.length === 11) return "+" + digits;
  if (/^\d{10,15}$/.test(digits)) return "+" + digits;
  return "";
}

function ensureWhatsAppPrefix(value: string): string {
  const v = value.trim();
  if (v.toLowerCase().startsWith("whatsapp:")) return v;
  return "whatsapp:" + v;
}

export async function sendWhatsApp(
  to: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromRaw = process.env.TWILIO_WHATSAPP_FROM?.trim();
  if (!accountSid || !authToken || !fromRaw) {
    return { ok: false, error: "WhatsApp non configuré (Twilio)" };
  }

  const normalizedTo = normalizePhoneForE164(to.trim());
  if (!normalizedTo || normalizedTo.length < 11 || !normalizedTo.startsWith("+")) {
    return { ok: false, error: "Numéro invalide" };
  }

  const from = ensureWhatsAppPrefix(fromRaw);
  const toWhatsApp = "whatsapp:" + normalizedTo;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const form = new URLSearchParams({
    To: toWhatsApp,
    From: from,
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
      const msg = typeof data.message === "string" ? data.message : "Échec envoi WhatsApp";
      return { ok: false, error: msg };
    }
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur réseau";
    return { ok: false, error: msg };
  }
}
