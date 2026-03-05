"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, Briefcase } from "lucide-react";

type SkillItem = { name: string; count: number };

export function SkillsBarometerBlock({ className = "" }: { className?: string }) {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/skills-barometer?limit=50")
      .then((r) => r.json())
      .then((data) => setSkills(data.skills ?? []))
      .catch(() => setSkills([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
        <CardContent className="pt-6">
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="mt-4 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (skills.length === 0) {
    return (
      <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
        <CardContent className="py-8 text-center text-[var(--muted-foreground)]">
          <TrendingUp className="mx-auto h-10 w-10 opacity-50" />
          <p className="mt-2 font-medium">Aucune donnée pour le moment.</p>
          <p className="mt-1 text-sm">Les compétences apparaîtront lorsque des offres seront publiées.</p>
        </CardContent>
      </Card>
    );
  }

  const maxCount = Math.max(...skills.map((s) => s.count), 1);

  return (
    <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
      <CardContent className="pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[var(--foreground)] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[var(--primary)]" />
            Compétences les plus recherchées
          </h2>
          <Link
            href="/dashboard/jobs"
            className="text-sm font-medium text-[var(--primary)] hover:underline flex items-center gap-1"
          >
            Voir les offres
            <Briefcase className="h-3.5 w-3.5" />
          </Link>
        </div>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Classement basé sur les offres d&apos;emploi actuellement publiées.
        </p>
        <ul className="mt-4 space-y-2">
          {skills.map((skill, index) => (
            <li key={skill.name} className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-xs font-bold text-[var(--primary)]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--foreground)] capitalize">{skill.name}</span>
                  <span className="text-sm text-[var(--muted-foreground)]">{skill.count} offre{skill.count > 1 ? "s" : ""}</span>
                </div>
                <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[var(--primary)]/70 transition-all"
                    style={{ width: `${(skill.count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
