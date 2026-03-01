/**
 * Send email. Uses Resend API if RESEND_API_KEY is set; otherwise logs to console.
 * Optional env: RESEND_FROM (e.g. "CVthèque <alerts@yourdomain.com>")
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "CVthèque <onboarding@resend.dev>";

  if (!apiKey?.trim()) {
    console.log("[Email] No RESEND_API_KEY; skipping send. Would send to:", params.to, "subject:", params.subject);
    return { ok: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("[Email] Resend error:", res.status, err);
      return { ok: false, error: err };
    }
    return { ok: true };
  } catch (e) {
    console.error("[Email] Send failed:", e);
    return { ok: false, error: String(e) };
  }
}
