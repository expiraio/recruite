"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Compass } from "lucide-react";

type SuggestedRole = {
  title: string;
  horizon: "now" | "12_18_months" | "3_4_years";
  count: number;
};

const HORIZON_LABELS: Record<SuggestedRole["horizon"], string> = {
  now: "Accessible maintenant",
  "12_18_months": "Dans 12–18 mois",
  "3_4_years": "Dans 3–4 ans",
};

export function CareerGpsBlock({ className = "" }: { className?: string }) {
  const [roles, setRoles] = useState<SuggestedRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/candidates/career-gps")
      .then((r) => (r.ok ? r.json() : { suggestedRoles: [] }))
      .then((data) => setRoles(data.suggestedRoles ?? []))
      .catch(() => setRoles([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading || roles.length === 0) return null;

  const byHorizon = { now: [] as SuggestedRole[], "12_18_months": [] as SuggestedRole[], "3_4_years": [] as SuggestedRole[] };
  for (const r of roles) {
    byHorizon[r.horizon].push(r);
  }

  return (
    <Card className={`card-linkedin overflow-hidden border-[var(--accent-violet)]/20 bg-[var(--accent-violet-bg)]/20 ${className}`}>
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
          <Compass className="h-5 w-5 text-[var(--accent-violet)]" />
          Career GPS — Prochaines étapes possibles
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Rôles suggérés à partir des offres publiées et de votre niveau. Explorez les postes accessibles maintenant ou à moyen terme.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(["now", "12_18_months", "3_4_years"] as const).map((h) =>
            byHorizon[h].length > 0 ? (
              <div key={h} className="rounded-lg border border-[var(--border)] bg-[var(--card)]/80 px-3 py-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">{HORIZON_LABELS[h]}</p>
                <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
                  {byHorizon[h].slice(0, 3).map((r) => r.title).join(" · ")}
                  {byHorizon[h].length > 3 && " …"}
                </p>
              </div>
            ) : null
          )}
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
