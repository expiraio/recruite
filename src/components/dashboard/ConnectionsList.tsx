"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";
type ConnectionItem = {
  id: string;
  status: string;
  message: string | null;
  requestedAt: string;
  candidate: {
    id: string;
    userId?: string;
    firstName: string;
    lastName: string;
    currentTitle: string | null;
    location: string | null;
    yearsOfExperience: number | null;
    seniority: string | null;
  };
};

const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

export function ConnectionsList({ className = "" }: { className?: string }) {
  const [accepted, setAccepted] = useState<ConnectionItem[]>([]);
  const [pending, setPending] = useState<ConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recruiters/connections")
      .then((r) => (r.ok ? r.json() : { accepted: [], pending: [] }))
      .then((data) => {
        setAccepted(data.accepted ?? []);
        setPending(data.pending ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={className}>
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  return (
    <div className={`space-y-8 ${className}`}>
      {pending.length > 0 && (
        <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">En attente de réponse</h2>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
              {pending.length} demande{pending.length > 1 ? "s" : ""} en attente.
            </p>
            <ul className="mt-4 space-y-2">
              {pending.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/candidates/${c.candidate.id}`}
                    className="flex flex-wrap items-center gap-x-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm transition-colors hover:bg-muted/50"
                  >
                    <span className="font-medium">
                      {c.candidate.firstName} {c.candidate.lastName}
                    </span>
                    {c.candidate.currentTitle && (
                      <span className="text-[var(--muted-foreground)]">· {c.candidate.currentTitle}</span>
                    )}
                    <span className="text-xs text-[var(--muted-foreground)]">
                      Demandé le {new Date(c.requestedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    <Button variant="ghost" size="sm" asChild className="ml-auto">
                      <span>Voir le profil</span>
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Connexions</h2>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
            Candidats ayant accepté votre demande de connexion.
          </p>
          {accepted.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--muted)]/20 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--muted)]">
                <MessageSquare className="h-6 w-6 text-[var(--muted-foreground)]" />
              </div>
              <p className="mt-3 font-medium text-[var(--foreground)]">Aucune connexion pour le moment</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
                Utilisez « Demander à se connecter » sur une fiche candidat pour élargir votre réseau.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {accepted.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
                  <Link
                    href={`/dashboard/candidates/${c.candidate.id}`}
                    className="min-w-0 flex-1 flex-wrap items-center gap-x-2 text-sm transition-colors hover:opacity-90"
                  >
                    <span className="font-medium">
                      {c.candidate.firstName} {c.candidate.lastName}
                    </span>
                    {c.candidate.currentTitle && (
                      <span className="text-[var(--muted-foreground)]">· {c.candidate.currentTitle}</span>
                    )}
                    {c.candidate.location && (
                      <span className="text-[var(--muted-foreground)] text-xs">· {c.candidate.location}</span>
                    )}
                    {c.candidate.seniority && (
                      <span className="text-xs text-[var(--muted-foreground)]">
                        · {SENIORITY_LABELS[c.candidate.seniority] ?? c.candidate.seniority}
                      </span>
                    )}
                  </Link>
                  <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                    Connecté
                  </span>
                  {c.candidate.userId && (
                    <Button variant="outline" size="sm" asChild className="shrink-0 gap-1">
                      <Link href={`/dashboard/messages?with=${encodeURIComponent(c.candidate.userId)}`}>
                        <MessageSquare className="h-3.5 w-3.5" /> Message
                      </Link>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
