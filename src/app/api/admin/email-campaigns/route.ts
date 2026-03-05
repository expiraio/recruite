import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";
import { getPromoTemplate, ADMIN_CAMPAIGN_TEMPLATE_IDS, type PromoTemplateId } from "@/lib/promo-email-templates";

const AUDIENCE_VALUES = ["all", "candidates", "recruiters", "agency"] as const;
const TEMPLATE_LABELS: Record<PromoTemplateId, string> = {
  discover: "Découvrez la plateforme",
  news: "Nouveautés de la CVthèque",
  candidates: "Pour les candidats (visibilité)",
  recruiters: "Pour les recruteurs (talents)",
  welcome_candidate: "Bienvenue candidat",
  welcome_recruiter: "Bienvenue recruteur",
};
const MAX_RECIPIENTS = 500;

function buildWhere(audience: string) {
  const base = { deletedAt: null };
  if (audience === "candidates") return { ...base, role: "candidate" as const };
  if (audience === "recruiters") return { ...base, role: "recruiter" as const };
  if (audience === "agency") return { ...base, role: "agency" as const };
  return base;
}

/**
 * GET /api/admin/email-campaigns?audience=all|candidates|recruiters|agency
 *   → Returns recipient count for the given audience.
 * GET /api/admin/email-campaigns?history=1
 *   → Returns list of past campaigns (persisted).
 */
export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const history = searchParams.get("history") === "1";
    const templates = searchParams.get("templates") === "1";

    if (templates) {
      const list = ADMIN_CAMPAIGN_TEMPLATE_IDS.map((id) => {
        const { subject, html } = getPromoTemplate(id);
        return { id, label: TEMPLATE_LABELS[id], subject, html };
      });
      return NextResponse.json({ templates: list });
    }

    if (history) {
      const campaigns = await prisma.emailCampaign.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true,
          subject: true,
          audience: true,
          sentCount: true,
          failedCount: true,
          totalCount: true,
          errors: true,
          createdAt: true,
        },
      });
      return NextResponse.json({ campaigns });
    }

    const audience = searchParams.get("audience")?.toLowerCase() ?? "all";
    if (!AUDIENCE_VALUES.includes(audience as (typeof AUDIENCE_VALUES)[number])) {
      return NextResponse.json({ error: "Invalid audience" }, { status: 400 });
    }

    const count = await prisma.user.count({
      where: buildWhere(audience),
    });

    return NextResponse.json({ count });
  } catch (e) {
    console.error("[Admin email-campaigns] GET error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

/**
 * POST /api/admin/email-campaigns
 * Body: { subject: string, bodyHtml: string, audience: "all" | "candidates" | "recruiters" | "agency", test?: boolean }
 * If test=true, sends only to the current admin's email. Otherwise sends to all matching users (max MAX_RECIPIENTS).
 */
export async function POST(request: Request) {
  let session: Awaited<ReturnType<typeof requireAdmin>>["session"] | null = null;
  try {
    const result = await requireAdmin();
    session = result.session;
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const bodyHtml = typeof body.bodyHtml === "string" ? body.bodyHtml.trim() : "";
    const audience = typeof body.audience === "string" ? body.audience.toLowerCase() : "all";
    const testOnly = body.test === true && session?.user?.email;

    if (!subject || !bodyHtml) {
      return NextResponse.json({ error: "subject et bodyHtml requis" }, { status: 400 });
    }
    if (!testOnly && !AUDIENCE_VALUES.includes(audience as (typeof AUDIENCE_VALUES)[number])) {
      return NextResponse.json({ error: "audience invalide" }, { status: 400 });
    }

    const { sendEmail } = await import("@/lib/email");

    const users = testOnly && session?.user?.email
      ? [{ id: "test", email: session.user.email }]
      : await prisma.user.findMany({
          where: buildWhere(audience),
          select: { id: true, email: true },
          take: MAX_RECIPIENTS,
        });

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const user of users) {
      const result = await sendEmail({
        to: user.email,
        subject,
        html: bodyHtml,
      });
      if (result.ok) {
        sent++;
      } else {
        failed++;
        if (errors.length < 10) errors.push(`${user.email}: ${result.error ?? "unknown"}`);
      }
    }

    let campaign: { id: string; subject: string; audience: string; sentCount: number; failedCount: number; totalCount: number; errors: string[] | null; createdAt: Date } | null = null;
    if (!testOnly) {
      const userId = (session?.user as { id?: string })?.id ?? null;
      const created = await prisma.emailCampaign.create({
        data: {
          subject,
          audience,
          sentCount: sent,
          failedCount: failed,
          totalCount: users.length,
          errors: errors.length > 0 ? errors : null,
          createdById: userId ?? undefined,
        },
        select: {
          id: true,
          subject: true,
          audience: true,
          sentCount: true,
          failedCount: true,
          totalCount: true,
          errors: true,
          createdAt: true,
        },
      });
      campaign = {
        id: created.id,
        subject: created.subject,
        audience: created.audience,
        sentCount: created.sentCount,
        failedCount: created.failedCount,
        totalCount: created.totalCount,
        errors: Array.isArray(created.errors) ? (created.errors as string[]) : null,
        createdAt: created.createdAt,
      };
    }

    return NextResponse.json({
      total: users.length,
      sent,
      failed,
      errors: errors.length > 0 ? errors : undefined,
      campaign,
    });
  } catch (e) {
    console.error("[Admin email-campaigns] POST error:", e);
    return NextResponse.json({ error: "Erreur lors de l'envoi" }, { status: 500 });
  }
}
