import { NextRequest, NextResponse } from "next/server";
import { requireRecruiter } from "@/lib/auth-utils";

const FUNNEL_ORDER = ["viewed", "shortlisted", "interview", "offer", "hired"];

/**
 * GET /api/recruiters/recruitment-stats/nl-query?q=...
 * Natural-language-style query over recruitment stats (intent-based, no LLM).
 * Uses same scope and period as dashboard. Query params: q (required), days (default 30), scope (me|company).
 * Returns { answer, data?, chartType? } for display in dashboard.
 */
export async function GET(request: NextRequest) {
  try {
    await requireRecruiter();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const daysParam = searchParams.get("days");
    const days = daysParam ? Math.min(365, Math.max(1, parseInt(daysParam, 10) || 30)) : 30;
    const scope = searchParams.get("scope") === "company" ? "company" : "me";

    if (!q) {
      return NextResponse.json(
        {
          answer:
            "Posez une question sur vos indicateurs (ex. : délai d'embauche, coûts, entonnoir, candidats en attente).",
          data: null,
          chartType: null,
        },
        { status: 200 }
      );
    }

    const base = request.nextUrl.origin;
    const res = await fetch(`${base}/api/recruiters/recruitment-stats?days=${days}&scope=${scope}`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
    });
    if (!res.ok) {
      return NextResponse.json(
        { answer: "Impossible de charger les statistiques.", data: null, chartType: null },
        { status: 200 }
      );
    }
    const stats = await res.json();

    const periodLabel = `sur les ${days} derniers jours`;

    if (/délai|delai|time-to-hire|time to hire|embauche|durée|duree|combien de jours/.test(q)) {
      const avg = stats.timeToHireDaysAvg;
      const count = stats.timeToHireCount ?? 0;
      if (count === 0 || avg == null) {
        return NextResponse.json({
          answer: `Aucun délai d'embauche calculé ${periodLabel} (aucun recrutement finalisé).`,
          data: null,
          chartType: null,
        });
      }
      return NextResponse.json({
        answer: `Le délai moyen d'embauche ${periodLabel} est de **${avg} jours** (calculé sur ${count} recrutement${count > 1 ? "s" : ""}).`,
        data: { timeToHireDaysAvg: avg, timeToHireCount: count },
        chartType: null,
      });
    }

    if (/entonnoir|funnel|pipeline|conversion|étapes|etapes/.test(q)) {
      const funnel = stats.funnel ?? {};
      const labels = stats.funnelLabels ?? {};
      const rows = FUNNEL_ORDER.map((stage: string) => ({
        stage: labels[stage] ?? stage,
        count: funnel[stage] ?? 0,
      }));
      const total = Object.values(funnel).reduce((s: number, n: number) => s + n, 0);
      if (total === 0) {
        return NextResponse.json({
          answer: `Aucune candidature ${periodLabel} pour afficher l'entonnoir.`,
          data: null,
          chartType: null,
        });
      }
      return NextResponse.json({
        answer: `Entonnoir ${periodLabel} : ${rows.map((r: { stage: string; count: number }) => `${r.stage} (${r.count})`).join(" → ")}.`,
        data: { funnel: rows, total },
        chartType: "funnel",
      });
    }

    if (/attente|en attente|stale|bloqués|bloques|sans action/.test(q)) {
      const n = stats.candidatsEnAttente ?? 0;
      const staleDays = stats.staleDays ?? 5;
      return NextResponse.json({
        answer: `**${n}** candidat${n > 1 ? "s" : ""} en attente d'action depuis plus de ${staleDays} jours ${periodLabel}.`,
        data: { candidatsEnAttente: n, staleDays },
        chartType: null,
      });
    }

    if (/coût|cout|coûts|dépense|depense|budget|cost|recrutement/.test(q)) {
      const totalCents = stats.totalCostCents ?? 0;
      const costPerHireCents = stats.costPerHireCents;
      const totalEuros = (totalCents / 100).toLocaleString("fr-FR");
      if (totalCents === 0 && costPerHireCents == null) {
        return NextResponse.json({
          answer: `Aucun coût de recrutement enregistré ${periodLabel}.`,
          data: null,
          chartType: null,
        });
      }
      const costPerHireEuros =
        costPerHireCents != null ? (costPerHireCents / 100).toLocaleString("fr-FR") : null;
      let answer = `Coût total ${periodLabel} : **${totalEuros} €**.`;
      if (costPerHireEuros != null) answer += ` Coût par recrutement : **${costPerHireEuros} €**.`;
      return NextResponse.json({
        answer,
        data: { totalCostCents: totalCents, costPerHireCents, totalEuros, costPerHireEuros },
        chartType: null,
      });
    }

    if (/nps|satisfaction|expérience candidat|experience/.test(q)) {
      const avg = stats.npsAverage;
      const count = stats.npsResponseCount ?? 0;
      if (count === 0) {
        return NextResponse.json({
          answer: `Aucune réponse NPS ${periodLabel}.`,
          data: null,
          chartType: null,
        });
      }
      return NextResponse.json({
        answer: `NPS candidat ${periodLabel} : **${avg ?? 0}** / 10 (${count} réponse${count > 1 ? "s" : ""}).`,
        data: { npsAverage: avg, npsResponseCount: count },
        chartType: null,
      });
    }

    if (/source|provenance|canal|origine/.test(q)) {
      const sources = stats.volumeBySource ?? [];
      if (sources.length === 0) {
        return NextResponse.json({
          answer: `Aucune donnée de source ${periodLabel}.`,
          data: null,
          chartType: null,
        });
      }
      const total = sources.reduce((s: number, x: { count: number }) => s + x.count, 0);
      const text = sources
        .slice(0, 5)
        .map((x: { source: string; count: number }) => `${x.source}: ${x.count}`)
        .join(" ; ");
      return NextResponse.json({
        answer: `Volume par source ${periodLabel} (total ${total} candidatures) : ${text}.`,
        data: { volumeBySource: sources, total },
        chartType: "sources",
      });
    }

    if (/poste|offre|ouvert|fermé|ferme|brouillon/.test(q)) {
      const open = stats.postesOuverts ?? 0;
      const closed = stats.postesFermes ?? 0;
      const draft = stats.postesBrouillon ?? 0;
      return NextResponse.json({
        answer: `${periodLabel} : **${open}** poste${open > 1 ? "s" : ""} ouverts, **${closed}** fermés, **${draft}** brouillons.`,
        data: { postesOuverts: open, postesFermes: closed, postesBrouillon: draft },
        chartType: null,
      });
    }

    if (/diversité|diversite|dei|genre|parité|parite/.test(q)) {
      const dei = stats.dei;
      if (!dei || (dei.totalWithConsent ?? 0) === 0) {
        return NextResponse.json({
          answer: `Aucune donnée diversité (consentement) ${periodLabel}.`,
          data: null,
          chartType: null,
        });
      }
      const byGender = dei.byGender ?? {};
      const parts: string[] = [];
      if (byGender.female)
        parts.push(
          `femmes: ${byGender.female.total} candidatures, ${byGender.female.hired} embauchées`
        );
      if (byGender.male)
        parts.push(
          `hommes: ${byGender.male.total} candidatures, ${byGender.male.hired} embauchés`
        );
      return NextResponse.json({
        answer: `Diversité (anonymisées) ${periodLabel} : ${dei.totalWithConsent} candidatures avec consentement. ${parts.join(" ; ")}.`,
        data: { dei: { totalWithConsent: dei.totalWithConsent, byGender: dei.byGender } },
        chartType: "dei",
      });
    }

    if (/goulot|bottleneck|prévision|prevision|clôture|cloture|estim/.test(q)) {
      const forecast = stats.forecast;
      if (!forecast?.bottleneck && !forecast?.openOffersEstimate?.length) {
        return NextResponse.json({
          answer: `Aucune prévision ou goulot identifié ${periodLabel}.`,
          data: null,
          chartType: null,
        });
      }
      const parts: string[] = [];
      if (forecast.bottleneck) {
        parts.push(
          `Goulot : ${forecast.bottleneck.fromLabel} → ${forecast.bottleneck.toLabel} (taux ${forecast.bottleneck.conversionRate} %).`
        );
      }
      if (forecast.openOffersEstimate?.length) {
        parts.push(
          `Clôture estimée pour ${forecast.openOffersEstimate.length} offre(s) ouverte(s) (à partir du délai moyen d'embauche).`
        );
      }
      return NextResponse.json({
        answer: parts.join(" "),
        data: forecast,
        chartType: "forecast",
      });
    }

    const open = stats.postesOuverts ?? 0;
    const applied = stats.candidaturesPostulees ?? 0;
    const hired = stats.funnel?.hired ?? 0;
    const tth = stats.timeToHireDaysAvg;
    const nps = stats.npsAverage;
    const stale = stats.candidatsEnAttente ?? 0;
    const lines: string[] = [];
    lines.push(
      `${periodLabel} : ${open} poste(s) ouvert(s), ${applied} candidatures, ${hired} embauché(s).`
    );
    if (tth != null) lines.push(`Délai moyen d'embauche : ${tth} jours.`);
    if (nps != null) lines.push(`NPS : ${nps}/10.`);
    if (stale > 0) lines.push(`${stale} candidat(s) en attente d'action.`);
    return NextResponse.json({
      answer: lines.join(" "),
      data: null,
      chartType: null,
    });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
