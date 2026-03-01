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

  if (loading || results.length === 0) return null;

  return (
    <Card className="card-linkedin mt-8">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold text-foreground">Profils similaires</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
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
                  <span className="text-muted-foreground">· {p.currentTitle}</span>
                )}
                {p.location && (
                  <span className="text-muted-foreground text-xs">· {p.location}</span>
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
