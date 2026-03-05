"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Compass, Briefcase, GraduationCap, ArrowRight, Route } from "lucide-react";

type SuggestedRole = {
  title: string;
  horizon: "now" | "12_18_months" | "3_4_years";
  count: number;
};

type TypicalPath = {
  toTitle: string;
  medianMonths: number;
  count: number;
};

type ReconversionPath = {
  fromTitle: string;
  toTitle: string;
  medianMonths: number;
  count: number;
};

const HORIZON_LABELS: Record<SuggestedRole["horizon"], string> = {
  now: "Accessible maintenant",
  "12_18_months": "Dans 12–18 mois",
  "3_4_years": "Dans 3–4 ans",
};

const FORMATION_LINKS = [
  { label: "OpenClassrooms", href: "https://openclassrooms.com/fr/", description: "Formations certifiantes tech & data" },
  { label: "Coursera", href: "https://www.coursera.org/", description: "Cours en ligne (universités, Google, etc.)" },
  { label: "France Travail", href: "https://candidat.francetravail.fr/formation/", description: "Formations pro et reconversion" },
];

export function CareerGpsBlock({ className = "" }: { className?: string }) {
  const [roles, setRoles] = useState<SuggestedRole[]>([]);
  const [typicalPaths, setTypicalPaths] = useState<TypicalPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [reconversionFrom, setReconversionFrom] = useState("");
  const [reconversionTo, setReconversionTo] = useState("");
  const [reconversionPath, setReconversionPath] = useState<ReconversionPath | null | "none">(null);
  const [reconversionLoading, setReconversionLoading] = useState(false);

  useEffect(() => {
    fetch("/api/candidates/career-gps")
      .then((r) => (r.ok ? r.json() : { suggestedRoles: [], typicalPaths: [] }))
      .then((data) => {
        setRoles(data.suggestedRoles ?? []);
        setTypicalPaths(data.typicalPaths ?? []);
      })
      .catch(() => { setRoles([]); setTypicalPaths([]); })
      .finally(() => setLoading(false));
  }, []);

  async function fetchReconversionPath() {
    const from = reconversionFrom.trim();
    const to = reconversionTo.trim();
    if (!from || !to) return;
    setReconversionLoading(true);
    setReconversionPath(null);
    try {
      const res = await fetch(
        `/api/candidates/career-gps?fromTitle=${encodeURIComponent(from)}&toTitle=${encodeURIComponent(to)}`
      );
      const data = res.ok ? await res.json() : {};
      setReconversionPath(data.reconversionPath ?? "none");
    } catch {
      setReconversionPath("none");
    } finally {
      setReconversionLoading(false);
    }
  }

  if (loading) {
    return (
      <Card className={`rounded-2xl overflow-hidden border border-[var(--accent-violet)]/20 bg-[var(--accent-violet-bg)]/20 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`} role="status" aria-live="polite">
        <CardContent className="pt-6">
          <span className="sr-only">Chargement du Career GPS…</span>
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-[var(--muted)] animate-pulse" />
            <div className="h-5 flex-1 max-w-[240px] rounded bg-[var(--muted)] animate-pulse" />
          </div>
          <div className="mt-2 h-4 w-full max-w-[360px] rounded bg-[var(--muted)]/70 animate-pulse" />
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-2">
              <div className="h-3.5 w-48 rounded bg-[var(--muted)]/70 animate-pulse" />
              <ul className="mt-2 space-y-2">
                {[1, 2, 3].map((i) => (
                  <li key={i} className="flex items-center gap-2">
                    <div className="h-3.5 w-3.5 rounded bg-[var(--muted)]/70 animate-pulse" />
                    <div className="h-4 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
                    <div className="h-3 w-20 rounded bg-[var(--muted)]/50 animate-pulse" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-2">
              <div className="h-3.5 w-36 rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-5 w-24 rounded bg-[var(--muted)]/50 animate-pulse" />
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 rounded-lg border border-[var(--border)]/70 bg-[var(--card)]/50 px-3 py-2">
            <div className="h-3.5 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
            <div className="mt-2 flex gap-2">
              <div className="h-8 w-36 rounded bg-[var(--muted)]/50 animate-pulse" />
              <div className="h-8 w-36 rounded bg-[var(--muted)]/50 animate-pulse" />
              <div className="h-8 w-40 rounded bg-[var(--muted)]/50 animate-pulse" />
            </div>
          </div>
          <div className="mt-4 h-4 w-48 rounded bg-[var(--muted)]/50 animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  const byHorizon = { now: [] as SuggestedRole[], "12_18_months": [] as SuggestedRole[], "3_4_years": [] as SuggestedRole[] };
  for (const r of roles) {
    byHorizon[r.horizon].push(r);
  }

  const hasNoData = roles.length === 0 && typicalPaths.length === 0;

  return (
    <Card className={`rounded-2xl overflow-hidden border border-[var(--accent-violet)]/20 bg-[var(--accent-violet-bg)]/20 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
          <Compass className="h-5 w-5 text-[var(--accent-violet)]" />
          Career GPS — Prochaines étapes possibles
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Rôles suggérés à partir des offres publiées et de votre niveau. Explorez les postes accessibles maintenant ou à moyen terme.
        </p>
        <div className="mt-4 space-y-3">
          {hasNoData ? (
            <p className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-4 text-sm text-[var(--muted-foreground)]">
              Aucune donnée pour le moment. Complétez votre profil et consultez des offres pour voir des rôles suggérés.
            <Link href="/dashboard/jobs" className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline">
              Parcourir les offres →
            </Link>
            </p>
          ) : (
            <>
          {typicalPaths.length > 0 && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-2">
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Transitions typiques (d&apos;après les parcours des profils)
              </p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {typicalPaths.map((p) => (
                  <li key={p.toTitle} className="flex items-center gap-2">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                    <Link
                      href={`/dashboard/jobs?title=${encodeURIComponent(p.toTitle)}`}
                      className="font-medium text-[var(--primary)] hover:underline"
                    >
                      {p.toTitle}
                    </Link>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      ~{p.medianMonths} mois ({p.count} profils)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(["now", "12_18_months", "3_4_years"] as const).map((h) =>
            byHorizon[h].length > 0 ? (
              <div key={h} className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">{HORIZON_LABELS[h]}</p>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                  {byHorizon[h].slice(0, 4).map((r) => (
                    <Link
                      key={r.title}
                      href={`/dashboard/jobs?title=${encodeURIComponent(r.title)}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline"
                    >
                      <Briefcase className="h-3.5 w-3.5 shrink-0" />
                      {r.title}
                      {r.count > 0 && (
                        <span className="text-xs font-normal text-[var(--muted-foreground)]">({r.count})</span>
                      )}
                    </Link>
                  ))}
                  {byHorizon[h].length > 4 && (
                    <span className="text-sm text-[var(--muted-foreground)]">…</span>
                  )}
                </div>
              </div>
            ) : null
          )}
            </>
          )}
        </div>
        <div className="mt-4 rounded-lg border border-[var(--border)]/70 bg-[var(--card)]/50 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
            <Route className="h-3.5 w-3.5" />
            Mode Reconversion
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
            De quel rôle vers quel rôle ? Parcours typique basé sur les trajectoires des profils.
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-0.5">
              <label htmlFor="reconversion-from" className="text-[10px] text-[var(--muted-foreground)]">De</label>
              <input
                id="reconversion-from"
                type="text"
                value={reconversionFrom}
                onChange={(e) => setReconversionFrom(e.target.value)}
                placeholder="Ex. Développeur"
                className="rounded border border-[var(--input)] bg-background px-2 py-1 text-sm w-36"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label htmlFor="reconversion-to" className="text-[10px] text-[var(--muted-foreground)]">Vers</label>
              <input
                id="reconversion-to"
                type="text"
                value={reconversionTo}
                onChange={(e) => setReconversionTo(e.target.value)}
                placeholder="Ex. Product Manager"
                className="rounded border border-[var(--input)] bg-background px-2 py-1 text-sm w-36"
              />
            </div>
            <button
              type="button"
              onClick={fetchReconversionPath}
              disabled={reconversionLoading || !reconversionFrom.trim() || !reconversionTo.trim()}
              className="rounded bg-[var(--primary)] px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {reconversionLoading ? "…" : "Voir le parcours typique"}
            </button>
          </div>
          {reconversionPath !== null && (
            <div className="mt-2 text-sm">
              {reconversionPath === "none" ? (
                <p className="text-[var(--muted-foreground)]">Pas encore de données pour ce parcours.</p>
              ) : (
                <p className="text-[var(--foreground)]">
                  <span className="font-medium">{reconversionPath.count} profils</span> ont fait la transition{" "}
                  <span className="font-medium">{reconversionPath.fromTitle}</span> →{" "}
                  <span className="font-medium">{reconversionPath.toTitle}</span> en{" "}
                  <strong>~{reconversionPath.medianMonths} mois</strong> en médiane.{" "}
                  <Link
                    href={`/dashboard/jobs?title=${encodeURIComponent(reconversionPath.toTitle)}`}
                    className="text-[var(--primary)] hover:underline"
                  >
                    Voir les offres
                  </Link>
                </p>
              )}
            </div>
          )}
        </div>
        <div className="mt-4 rounded-lg border border-[var(--border)]/70 bg-[var(--card)]/50 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
            <GraduationCap className="h-3.5 w-3.5" />
            Formations & ressources
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
            {FORMATION_LINKS.map((f) => (
              <li key={f.label}>
                <a
                  href={f.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary)] hover:underline"
                  title={f.description}
                >
                  {f.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Link
          href="/fonctionnalites#roadmap"
          className="mt-3 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
        >
          En savoir plus sur le Career GPS →
        </Link>
      </CardContent>
    </Card>
  );
}
