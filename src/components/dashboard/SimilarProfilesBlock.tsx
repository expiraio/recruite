"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

type SimilarProfile = {
  id: string;
  firstName: string;
  lastName: string;
  currentTitle: string | null;
  location: string | null;
  yearsOfExperience: number | null;
  seniority: string | null;
  similarity: number;
};

export function SimilarProfilesBlock({ candidateId }: { candidateId: string }) {
  const [results, setResults] = useState<SimilarProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/recruiters/candidates/${candidateId}/similar`)
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((data) => setResults(data.results ?? []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [candidateId]);

  if (loading) {
    return (
      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-8" role="status" aria-live="polite">
        <CardContent className="pt-6">
          <span className="sr-only">Chargement des profils similaires…</span>
          <div className="h-6 w-48 rounded bg-[var(--muted)] animate-pulse" />
          <div className="mt-1 h-4 w-72 max-w-full rounded bg-[var(--muted)]/70 animate-pulse" />
          <ul className="mt-4 space-y-2" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <li key={i} className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-3 py-2">
                <div className="h-4 w-32 rounded bg-[var(--muted)]/70 animate-pulse" />
                <div className="h-3 w-24 rounded bg-[var(--muted)]/50 animate-pulse" />
                <div className="ml-auto h-5 w-16 rounded bg-[var(--muted)]/50 animate-pulse" />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    );
  }

  if (results.length === 0) {
    return (
      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-8">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Profils similaires</h2>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
            Aucun profil similaire trouvé pour le moment.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-8">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Profils similaires</h2>
        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
          Candidats dont le profil est proche (similarité sémantique).
        </p>
        <ul className="mt-4 space-y-2">
          {results.map((p) => (
            <li key={p.id}>
              <Link
                href={`/dashboard/candidates/${p.id}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm transition-colors hover:bg-muted/60"
              >
                <span className="font-medium">
                  {p.firstName} {p.lastName}
                </span>
                {p.currentTitle && (
                  <span className="text-[var(--muted-foreground)]">· {p.currentTitle}</span>
                )}
                {p.location && (
                  <span className="text-[var(--muted-foreground)] text-xs">· {p.location}</span>
                )}
                <span className="ml-auto rounded bg-primary/15 px-1.5 py-0.5 text-xs font-medium text-primary">
                  {p.similarity}% similaire
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
