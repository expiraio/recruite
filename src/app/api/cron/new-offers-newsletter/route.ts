/**
 * Cron: send "new offers" newsletter to candidates who opted in.
 * Run daily (e.g. 8h). For each candidate with newOffersNewsletter "daily" or "weekly",
 * if last send was long enough ago, fetch new offers (published since cutoff) and send one email.
 * Uses CRON_SECRET for auth.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

const CRON_SECRET = process.env.CRON_SECRET;
const BASE_URL = process.env.NEXTAUTH_URL ?? "https://cvtheque.viridial.com";
const MAX_OFFERS_PER_EMAIL = 20;

function isAuthorized(req: NextRequest): boolean {
  const auth = req.headers.get("authorization");
  const secret = req.headers.get("x-cron-secret");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : secret;
  return !!CRON_SECRET && token === CRON_SECRET;
}

type Prefs = { newOffersNewsletter?: string; newOffersLastSentAt?: string };

function shouldSend(prefs: Prefs | null, frequency: "daily" | "weekly"): boolean {
  if (!prefs?.newOffersNewsletter || prefs.newOffersNewsletter !== frequency) return false;
  const last = prefs.newOffersLastSentAt ? new Date(prefs.newOffersLastSentAt).getTime() : 0;
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  if (frequency === "daily") return last === 0 || now - last >= day;
  if (frequency === "weekly") return last === 0 || now - last >= 7 * day;
  return false;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const now = new Date();
    const dailySince = new Date(now);
    dailySince.setDate(dailySince.getDate() - 1);
    const weeklySince = new Date(now);
    weeklySince.setDate(weeklySince.getDate() - 7);

    const candidates = await prisma.user.findMany({
      where: {
        role: "candidate",
        deletedAt: null,
        candidateProfile: { isNot: null },
      },
      select: {
        id: true,
        email: true,
        preferences: true,
        candidateProfile: { select: { firstName: true } },
      },
    });

    const dailyOffers = await prisma.jobOffer.findMany({
      where: { status: "published", publishedAt: { gte: dailySince } },
      orderBy: { publishedAt: "desc" },
      take: MAX_OFFERS_PER_EMAIL,
      select: {
        id: true,
        title: true,
        location: true,
        city: true,
        employmentType: true,
        publishedAt: true,
        company: { select: { companyName: true } },
      },
    });

    const weeklyOffers = await prisma.jobOffer.findMany({
      where: { status: "published", publishedAt: { gte: weeklySince } },
      orderBy: { publishedAt: "desc" },
      take: MAX_OFFERS_PER_EMAIL,
      select: {
        id: true,
        title: true,
        location: true,
        city: true,
        employmentType: true,
        publishedAt: true,
        company: { select: { companyName: true } },
      },
    });

    let sent = 0;
    for (const user of candidates) {
      const email = user.email;
      if (!email) continue;
      const prefs = (user.preferences ?? {}) as Prefs;
      const firstName = user.candidateProfile?.firstName ?? "";

      let frequency: "daily" | "weekly" | null = null;
      if (shouldSend(prefs, "daily")) frequency = "daily";
      else if (shouldSend(prefs, "weekly")) frequency = "weekly";
      if (!frequency) continue;

      const offers = frequency === "daily" ? dailyOffers : weeklyOffers;
      if (offers.length === 0) continue;

      const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
      const periodLabel = frequency === "daily" ? "24 dernières heures" : "7 derniers jours";
      const offerCountLabel = offers.length === 1 ? "1 nouvelle offre" : `${offers.length} nouvelles offres`;
      const employmentLabel = (et: string | null) => {
        if (!et) return "";
        const m: Record<string, string> = { contract: "Mission", full_time: "CDI", part_time: "CDD", internship: "Stage" };
        return m[et] ?? et;
      };
      const offersList = offers
        .map(
          (o) =>
            `<li style="margin-bottom:0.5rem;"><a href="${BASE_URL}/offres/${o.id}" style="color:#0f766e;text-decoration:underline;">${escapeHtml(o.title)}</a> — ${escapeHtml(o.company?.companyName ?? "")}${o.employmentType ? ` <span style="font-size:0.85em;color:#666;">(${employmentLabel(o.employmentType)})</span>` : ""}${o.city || o.location ? ` · ${escapeHtml(o.city ?? o.location ?? "")}` : ""}</li>`
        )
        .join("");

      const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.25rem;">Nouvelles offres sur la CVthèque</h1>
  <p>${greeting}</p>
  <p>Voici les offres publiées au cours des <strong>${periodLabel}</strong> :</p>
  <ul style="list-style:none;padding-left:0;">${offersList}</ul>
  <p style="margin-top:1.5rem;">
    <a href="${BASE_URL}/offres" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Voir toutes les offres</a>
  </p>
  <p style="margin-top:1rem;font-size:12px;color:#666;">Vous recevez ce message car vous avez activé la newsletter « Nouvelles offres » dans vos préférences. <a href="${BASE_URL}/dashboard/account#preferences">Gérer vos préférences</a>.</p>
</body>
</html>`;

      const text = `${greeting}\n\nNouvelles offres (${periodLabel}) :\n${offers.map((o) => `- ${o.title} — ${o.company?.companyName ?? ""} : ${BASE_URL}/offres/${o.id}`).join("\n")}\n\nVoir toutes les offres : ${BASE_URL}/offres`;

      const result = await sendEmail({
        to: email,
        subject: `CVthèque : ${offerCountLabel} — ${periodLabel}`,
        html,
        text,
      });
      if (!result.ok) continue;

      const nextPrefs = { ...prefs, newOffersLastSentAt: now.toISOString() };
      await prisma.user.update({
        where: { id: user.id },
        data: { preferences: nextPrefs as object },
      });
      sent++;
    }

    return NextResponse.json({
      ok: true,
      candidatesProcessed: candidates.length,
      emailsSent: sent,
    });
  } catch (e) {
    console.error("[Cron new-offers-newsletter] error:", e);
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}

function escapeHtml(s: string | null | undefined): string {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
