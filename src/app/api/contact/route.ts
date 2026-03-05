import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ContactSubject } from "@prisma/client";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

const ContactSchema = z.object({
  email: z.string().email("Email invalide"),
  name: z.string().min(1, "Nom requis").max(200),
  company: z.string().max(200).optional(),
  subject: z.enum(["enterprise", "support", "partenaire", "other", "candidate_devis"]),
  message: z.string().min(10, "Message trop court").max(5000),
});

const SUBJECT_LABELS: Record<string, string> = {
  enterprise: "Plan Enterprise",
  support: "Support",
  partenaire: "Partenaire",
  other: "Autre",
  candidate_devis: "Devis candidat",
};

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const { allowed, resetAt } = checkRateLimit(ip, RATE_LIMIT, RATE_WINDOW_MS);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez dans quelques minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((issue) => issue.message).join(", ");
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { email, name, company, subject, message } = parsed.data;

    await prisma.contactLead.create({
      data: {
        email,
        name,
        company: company || null,
        subject: subject as ContactSubject,
        message,
      },
    });

    const subjectLabel = SUBJECT_LABELS[subject] ?? subject;
    const dashboardUrl = process.env.NEXTAUTH_URL
      ? `${process.env.NEXTAUTH_URL}/dashboard/admin/enterprise-contacts`
      : "";
    const html = `
      <p>Nouvelle demande de contact sur CVthèque.</p>
      <ul>
        <li><strong>Nom :</strong> ${escapeHtml(name)}</li>
        <li><strong>Email :</strong> ${escapeHtml(email)}</li>
        ${company ? `<li><strong>Entreprise :</strong> ${escapeHtml(company)}</li>` : ""}
        <li><strong>Sujet :</strong> ${escapeHtml(subjectLabel)}</li>
      </ul>
      <p><strong>Message :</strong></p>
      <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
      ${dashboardUrl ? `<p><a href="${dashboardUrl}">Voir les demandes de contact</a></p>` : ""}
    `;
    const text = `Nouvelle demande de contact - ${name} (${email}) - ${subjectLabel}\n\n${message}`;

    const admins = await prisma.user.findMany({
      where: { role: "admin" },
      select: { email: true },
    });
    const notifyEmails = admins.map((a) => a.email).filter(Boolean) as string[];
    const notifyAddress = process.env.CONTACT_NOTIFY_EMAIL;
    if (notifyAddress) {
      notifyEmails.push(...notifyAddress.split(",").map((e) => e.trim()).filter(Boolean));
    }
    const uniqueEmails = [...new Set(notifyEmails)];
    for (const to of uniqueEmails) {
      await sendEmail({
        to,
        subject: `[CVthèque] Nouvelle demande : ${subjectLabel} – ${name}`,
        html,
        text,
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Contact form error:", e);
    return NextResponse.json({ error: "Envoi impossible" }, { status: 500 });
  }
}
